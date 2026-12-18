import { app, type HttpRequest, type HttpResponseInit } from "@azure/functions";
import {
  SESSION_COOKIE_NAMES,
  STATE_COOKIE_NAMES,
  resolveRequestOrigin,
  type OAuthProvider,
} from "../lib/oauthCrypto";

const VALID_PROVIDERS = new Set<OAuthProvider>(["quickbooks", "onedrive", "microsoft"]);

export async function oauthDisconnectHandler(request: HttpRequest): Promise<HttpResponseInit> {
  let body: { provider?: string };
  try {
    body = (await request.json()) as { provider?: string };
  } catch {
    return {
      status: 400,
      headers: { "Cache-Control": "no-store" },
      jsonBody: { ok: false, error: "Invalid JSON body" },
    };
  }

  const provider = String(body?.provider ?? "").trim() as OAuthProvider;
  if (!VALID_PROVIDERS.has(provider)) {
    return {
      status: 400,
      headers: { "Cache-Control": "no-store" },
      jsonBody: { ok: false, error: "provider must be one of quickbooks, onedrive, microsoft" },
    };
  }

  const { secure } = resolveRequestOrigin(request);
  return {
    status: 200,
    headers: { "Cache-Control": "no-store" },
    cookies: [
      {
        name: SESSION_COOKIE_NAMES[provider],
        value: "",
        path: "/",
        maxAge: 0,
        httpOnly: true,
        secure,
        sameSite: "Lax",
      },
      {
        name: STATE_COOKIE_NAMES[provider],
        value: "",
        path: "/",
        maxAge: 0,
        httpOnly: true,
        secure,
        sameSite: "Lax",
      },
    ],
    jsonBody: { ok: true, disconnected: provider },
  };
}

app.http("oauthDisconnect", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "oauth/disconnect",
  handler: oauthDisconnectHandler,
});
