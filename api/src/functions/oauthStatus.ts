import { app, type HttpRequest, type HttpResponseInit } from "@azure/functions";
import {
  getMissingEnvVars,
  readProviderSession,
  type OAuthProvider,
  type ProviderReadiness,
  type StatusProviderId,
} from "../lib/oauthCrypto";

function buildOAuthStatus(request: HttpRequest, provider: OAuthProvider, startUrl: string): ProviderReadiness {
  const missingEnvVars = getMissingEnvVars(provider);
  const configured = missingEnvVars.length === 0;
  const session = readProviderSession(request, provider);
  return {
    configured,
    connected: Boolean(session),
    accountLabel: session?.accountLabel,
    connectedAt: session?.connectedAt,
    realmId: session?.realmId,
    scopes: session?.scopes,
    startUrl,
    missingEnvVars,
  };
}

export async function oauthStatusHandler(request: HttpRequest): Promise<HttpResponseInit> {
  const ghlMissing = getMissingEnvVars("ghl-contex");
  const ghlConfigured = ghlMissing.length === 0;

  const providers: Record<StatusProviderId, ProviderReadiness> = {
    quickbooks: buildOAuthStatus(request, "quickbooks", "/api/oauth/quickbooks/start"),
    onedrive: buildOAuthStatus(request, "onedrive", "/api/oauth/onedrive/start"),
    microsoft: buildOAuthStatus(request, "microsoft", "/api/oauth/microsoft/start"),
    "ghl-contex": {
      configured: ghlConfigured,
      connected: ghlConfigured,
      accountLabel: ghlConfigured ? "GoHighLevel xclusiv · Live webhook" : undefined,
      startUrl: "/api/intake",
      missingEnvVars: ghlMissing,
    },
  };

  return {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
    jsonBody: {
      ok: true,
      hostMode: "azure-swa-api",
      checkedAt: new Date().toISOString(),
      providers,
    },
  };
}

app.http("oauthStatus", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "oauth/status",
  handler: oauthStatusHandler,
});
