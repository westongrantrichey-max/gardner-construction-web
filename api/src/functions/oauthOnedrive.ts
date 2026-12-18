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

const ONEDRIVE_SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "User.Read",
  "Files.ReadWrite.All",
];
const CALLBACK_PATH = "/api/oauth/onedrive/callback";

function getTenant(): string {
  return process.env.MS_TENANT_ID?.trim() || "common";
}

export async function onedriveStartHandler(request: HttpRequest): Promise<HttpResponseInit> {
  const clientId = process.env.MS_CLIENT_ID?.trim();
  const clientSecret = process.env.MS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return redirectResponse("/#xvos-connect?oauth_error=onedrive_not_configured");
  }

  const { origin, secure } = resolveRequestOrigin(request);
  const redirectUri = origin + CALLBACK_PATH;
  const state = generateRandomToken(24);
  const pkce = createPkcePair();

  const stateCookie = buildStateCookie(
    "onedrive",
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
  authUrl.searchParams.set("scope", ONEDRIVE_SCOPES.join(" "));
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", pkce.codeChallenge);
  authUrl.searchParams.set("code_challenge_method", pkce.codeChallengeMethod);

  return redirectResponse(authUrl.toString(), [stateCookie]);
}

export async function onedriveCallbackHandler(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  const { secure } = resolveRequestOrigin(request);
  const clearState = clearCookie(STATE_COOKIE_NAMES.onedrive, secure);

  const clientId = process.env.MS_CLIENT_ID?.trim();
  const clientSecret = process.env.MS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return redirectResponse("/#xvos-connect?oauth_error=onedrive_not_configured", [clearState]);
  }

  const errorParam = request.query.get("error");
  if (errorParam) {
    return redirectResponse("/#xvos-connect?oauth_error=onedrive_denied", [clearState]);
  }

  const code = request.query.get("code")?.trim();
  const state = request.query.get("state")?.trim();
  const cookies = parseCookies(request.headers.get("cookie"));
  const savedState = decryptCookiePayload<OAuthStateCookie>(cookies[STATE_COOKIE_NAMES.onedrive]);

  if (
    !code ||
    !state ||
    !savedState ||
    !savedState.codeVerifier ||
    !isStateFresh(savedState) ||
    !timingSafeEqualStr(state, savedState.state)
  ) {
    return redirectResponse("/#xvos-connect?oauth_error=onedrive_invalid_state", [clearState]);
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
        scope: ONEDRIVE_SCOPES.join(" "),
      }),
    });

    if (!tokenRes.ok) {
      context.warn(`OneDrive token exchange failed with HTTP ${tokenRes.status}`);
      return redirectResponse("/#xvos-connect?oauth_error=onedrive_token_failed", [clearState]);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    let accountLabel = "OneDrive Business";

    if (tokenJson.access_token) {
      try {
        const meRes = await fetch("https://graph.microsoft.com/v1.0/me?$select=displayName,userPrincipalName,mail", {
          headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        });
        if (meRes.ok) {
          const me = (await meRes.json()) as { displayName?: string; userPrincipalName?: string; mail?: string };
          const emailOrUpn = me.mail || me.userPrincipalName;
          if (me.displayName && emailOrUpn) accountLabel = `OneDrive · ${me.displayName} (${emailOrUpn})`;
          else if (emailOrUpn || me.displayName) accountLabel = `OneDrive · ${emailOrUpn || me.displayName}`;
        }
      } catch {
        // Non-fatal
      }
    }

    const sessionCookie = buildSessionCookie(
      "onedrive",
      {
        provider: "onedrive",
        connectedAt: new Date().toISOString(),
        accountLabel,
        tenantId: tenant,
        scopes: ONEDRIVE_SCOPES,
      },
      secure
    );

    return redirectResponse("/#xvos-connect?connected=onedrive", [clearState, sessionCookie]);
  } catch (err) {
    context.error("OneDrive OAuth callback error", err);
    return redirectResponse("/#xvos-connect?oauth_error=onedrive_exchange_error", [clearState]);
  }
}

app.http("oauthOnedriveStart", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "oauth/onedrive/start",
  handler: onedriveStartHandler,
});

app.http("oauthOnedriveCallback", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "oauth/onedrive/callback",
  handler: onedriveCallbackHandler,
});
