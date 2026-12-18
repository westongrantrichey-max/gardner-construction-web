import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from "@azure/functions";
import {
  STATE_COOKIE_NAMES,
  buildSessionCookie,
  buildStateCookie,
  clearCookie,
  decryptCookiePayload,
  generateRandomToken,
  isStateFresh,
  parseCookies,
  redirectResponse,
  resolveRequestOrigin,
  timingSafeEqualStr,
  type OAuthStateCookie,
} from "../lib/oauthCrypto";

const QBO_AUTHORIZE_URL = "https://appcenter.intuit.com/connect/oauth2";
const QBO_TOKEN_URL = "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer";
const QBO_SCOPES = ["com.intuit.quickbooks.accounting"];
const CALLBACK_PATH = "/api/oauth/quickbooks/callback";

export async function quickbooksStartHandler(request: HttpRequest): Promise<HttpResponseInit> {
  const clientId = process.env.QBO_CLIENT_ID?.trim();
  const clientSecret = process.env.QBO_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return redirectResponse("/#xvos-connect?oauth_error=quickbooks_not_configured");
  }

  const { origin, secure } = resolveRequestOrigin(request);
  const redirectUri = origin + CALLBACK_PATH;
  const state = generateRandomToken(24);

  const stateCookie = buildStateCookie(
    "quickbooks",
    { state, redirectUri, createdAt: Date.now() },
    secure
  );

  const authUrl = new URL(QBO_AUTHORIZE_URL);
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", QBO_SCOPES.join(" "));
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", state);

  return redirectResponse(authUrl.toString(), [stateCookie]);
}

export async function quickbooksCallbackHandler(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  const { secure } = resolveRequestOrigin(request);
  const clearState = clearCookie(STATE_COOKIE_NAMES.quickbooks, secure);

  const clientId = process.env.QBO_CLIENT_ID?.trim();
  const clientSecret = process.env.QBO_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return redirectResponse("/#xvos-connect?oauth_error=quickbooks_not_configured", [clearState]);
  }

  const errorParam = request.query.get("error");
  if (errorParam) {
    return redirectResponse("/#xvos-connect?oauth_error=quickbooks_denied", [clearState]);
  }

  const code = request.query.get("code")?.trim();
  const state = request.query.get("state")?.trim();
  const realmId = request.query.get("realmId")?.trim() ?? "";

  const cookies = parseCookies(request.headers.get("cookie"));
  const savedState = decryptCookiePayload<OAuthStateCookie>(cookies[STATE_COOKIE_NAMES.quickbooks]);

  if (!code || !state || !savedState || !isStateFresh(savedState) || !timingSafeEqualStr(state, savedState.state)) {
    return redirectResponse("/#xvos-connect?oauth_error=quickbooks_invalid_state", [clearState]);
  }

  try {
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`, "utf8").toString("base64");
    const tokenRes = await fetch(QBO_TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: savedState.redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      context.warn(`QuickBooks token exchange failed with HTTP ${tokenRes.status}`);
      return redirectResponse("/#xvos-connect?oauth_error=quickbooks_token_failed", [clearState]);
    }

    const environment = process.env.QBO_ENVIRONMENT?.trim() === "production" ? "production" : "sandbox";
    const accountLabel = realmId
      ? `QuickBooks (${environment}) · Realm ${realmId}`
      : `QuickBooks Online (${environment})`;

    const sessionCookie = buildSessionCookie(
      "quickbooks",
      {
        provider: "quickbooks",
        connectedAt: new Date().toISOString(),
        accountLabel,
        realmId: realmId || undefined,
        environment,
        scopes: QBO_SCOPES,
      },
      secure
    );

    return redirectResponse("/#xvos-connect?connected=quickbooks", [clearState, sessionCookie]);
  } catch (err) {
    context.error("QuickBooks OAuth callback error", err);
    return redirectResponse("/#xvos-connect?oauth_error=quickbooks_exchange_error", [clearState]);
  }
}

app.http("oauthQuickbooksStart", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "oauth/quickbooks/start",
  handler: quickbooksStartHandler,
});

app.http("oauthQuickbooksCallback", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "oauth/quickbooks/callback",
  handler: quickbooksCallbackHandler,
});
