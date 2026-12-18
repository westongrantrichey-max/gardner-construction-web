import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from "@azure/functions";
import {
  STATE_COOKIE_NAMES,
  buildSessionCookie,
  buildStateCookie,
  clearCookie,
  createPkcePair,
  decryptCookiePayload,
  generateRandomToken,
  isStateFresh,
  parseCookies,
  redirectResponse,
  resolveRequestOrigin,
  timingSafeEqualStr,
  type OAuthStateCookie,
} from "../lib/oauthCrypto";

const MS_SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "User.Read",
  "Sites.Read.All",
  "Calendars.ReadWrite",
];
const CALLBACK_PATH = "/api/oauth/microsoft/callback";

function getTenant(): string {
  return process.env.MS_TENANT_ID?.trim() || "common";
}

export async function microsoftStartHandler(request: HttpRequest): Promise<HttpResponseInit> {
  const clientId = process.env.MS_CLIENT_ID?.trim();
  const clientSecret = process.env.MS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return redirectResponse("/#xvos-connect?oauth_error=microsoft_not_configured");
  }

  const { origin, secure } = resolveRequestOrigin(request);
  const redirectUri = origin + CALLBACK_PATH;
  const state = generateRandomToken(24);
  const pkce = createPkcePair();

  const stateCookie = buildStateCookie(
    "microsoft",
    {
      state,
      codeVerifier: pkce.codeVerifier,
      redirectUri,
      createdAt: Date.now(),
    },
    secure
  );

  const tenant = encodeURIComponent(getTenant());
  const authUrl = new URL(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`);
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_mode", "query");
  authUrl.searchParams.set("scope", MS_SCOPES.join(" "));
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", pkce.codeChallenge);
  authUrl.searchParams.set("code_challenge_method", pkce.codeChallengeMethod);

  return redirectResponse(authUrl.toString(), [stateCookie]);
}

export async function microsoftCallbackHandler(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  const { secure } = resolveRequestOrigin(request);
  const clearState = clearCookie(STATE_COOKIE_NAMES.microsoft, secure);

  const clientId = process.env.MS_CLIENT_ID?.trim();
  const clientSecret = process.env.MS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return redirectResponse("/#xvos-connect?oauth_error=microsoft_not_configured", [clearState]);
  }

  const errorParam = request.query.get("error");
  if (errorParam) {
    return redirectResponse("/#xvos-connect?oauth_error=microsoft_denied", [clearState]);
  }

  const code = request.query.get("code")?.trim();
  const state = request.query.get("state")?.trim();
  const cookies = parseCookies(request.headers.get("cookie"));
  const savedState = decryptCookiePayload<OAuthStateCookie>(cookies[STATE_COOKIE_NAMES.microsoft]);

  if (
    !code ||
    !state ||
    !savedState ||
    !savedState.codeVerifier ||
    !isStateFresh(savedState) ||
    !timingSafeEqualStr(state, savedState.state)
  ) {
    return redirectResponse("/#xvos-connect?oauth_error=microsoft_invalid_state", [clearState]);
  }

  const tenant = getTenant();
  const tokenUrl = `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`;

  try {
    const tokenRes = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: savedState.redirectUri,
        code_verifier: savedState.codeVerifier,
        scope: MS_SCOPES.join(" "),
      }),
    });

    if (!tokenRes.ok) {
      context.warn(`Microsoft token exchange failed with HTTP ${tokenRes.status}`);
      return redirectResponse("/#xvos-connect?oauth_error=microsoft_token_failed", [clearState]);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    let accountLabel = "Microsoft 365 Account";

    if (tokenJson.access_token) {
      try {
        const meRes = await fetch("https://graph.microsoft.com/v1.0/me?$select=displayName,userPrincipalName,mail", {
          headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        });
        if (meRes.ok) {
          const me = (await meRes.json()) as { displayName?: string; userPrincipalName?: string; mail?: string };
          const emailOrUpn = me.mail || me.userPrincipalName;
          if (me.displayName && emailOrUpn) accountLabel = `${me.displayName} (${emailOrUpn})`;
          else if (emailOrUpn || me.displayName) accountLabel = emailOrUpn || me.displayName || accountLabel;
        }
      } catch {
        // Non-fatal: still mark Microsoft connected
      }
    }

    const sessionCookie = buildSessionCookie(
      "microsoft",
      {
        provider: "microsoft",
        connectedAt: new Date().toISOString(),
        accountLabel,
        tenantId: tenant,
        scopes: MS_SCOPES,
      },
      secure
    );

    return redirectResponse("/#xvos-connect?connected=microsoft", [clearState, sessionCookie]);
  } catch (err) {
    context.error("Microsoft OAuth callback error", err);
    return redirectResponse("/#xvos-connect?oauth_error=microsoft_exchange_error", [clearState]);
  }
}

app.http("oauthMicrosoftStart", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "oauth/microsoft/start",
  handler: microsoftStartHandler,
});

app.http("oauthMicrosoftCallback", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "oauth/microsoft/callback",
  handler: microsoftCallbackHandler,
});
