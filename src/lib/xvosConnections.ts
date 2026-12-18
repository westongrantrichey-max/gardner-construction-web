/**
 * XCLUSIV Construction XVOS — System Connections contract (Gardner Construction client).
 *
 * OAuth launch / callback / server-relay contract for:
 *   - QuickBooks Online (Intuit OAuth 2.0)
 *   - OneDrive (Microsoft Graph, delegated, PKCE S256)
 *   - Microsoft 365 (Microsoft Entra ID: SSO, SharePoint, Outlook, PKCE S256)
 *   - GoHighLevel + ConTex pipeline (live /api/intake relay when GHL_WEBHOOK_URL is set, dry-run otherwise)
 *
 * Security rules:
 *   - Client secrets and OAuth tokens live server-side only (Azure SWA Application Settings + HttpOnly cookies).
 *   - On Azure Static Web Apps (or localhost with API), the UI auto-detects live status via GET /api/oauth/status.
 *   - On static github.io hosts, no /api/* calls are made so there are zero 404 console errors.
 *   - OAuth is an app registration + consent flow. It does not change DNS, MX, SPF, DKIM or
 *     any Microsoft 365 mail routing.
 */

export type ConnectionId = "quickbooks" | "onedrive" | "microsoft" | "ghl-contex";
export type OAuthProviderId = "quickbooks" | "onedrive" | "microsoft";

export type ConnectionState =
  | "connected"
  | "ready_to_launch"
  | "live_webhook"
  | "staging_unconfigured"
  | "invalid_launch_url"
  | "dry_run_local";

export interface LiveProviderStatus {
  configured: boolean;
  connected: boolean;
  accountLabel?: string;
  connectedAt?: string;
  realmId?: string;
  scopes?: string[];
  startUrl: string;
  missingEnvVars: string[];
}

export interface LiveOAuthStatusResponse {
  ok: boolean;
  hostMode: string;
  checkedAt: string;
  providers: Record<ConnectionId, LiveProviderStatus>;
}

export interface OAuthCallbackBanner {
  kind: "success" | "error";
  provider?: string;
  code?: string;
  message: string;
}

export interface OAuthContract {
  launchEnvVar: string;
  serverSecrets: string[];
  relayStartPath: string;
  callbackPath: string;
  authorizeEndpoint: string;
  tokenEndpoint: string;
  scopes: string[];
  pkce: boolean;
  providerDocs: string;
  registrationSteps: string[];
}

export interface ConnectionDefinition {
  id: ConnectionId;
  name: string;
  buttonLabel: string;
  vendor: string;
  summary: string;
  scopeItems: string[];
  guardrail: string;
  oauth: OAuthContract | null;
}

export const XVOS_SYSTEM = {
  name: "XCLUSIV Construction XVOS",
  shortName: "XVOS",
  clientSlug: "gardner-construction",
  clientName: "Gardner Construction",
  zone: "Public showcase + system setup",
  masterTemplateVersion: "1.0.0-master",
  hostingTarget: "Azure Static Web Apps + Microsoft Entra ID (client-owned, per Bart Gardner's security rule)",
} as const;

/** Setup-group modules from the Universal XVOS Construction master template. */
export const XVOS_SETUP_MODULES = [
  "Settings & connections",
  "Integrations, Health & Launch Readiness",
  "Bid Tracker & Lead Intake (GHL Bridge)",
  "Finances & Bank-Deposit Green-Light",
  "Inbox, Knowledge & Filing Rules",
] as const;

export const CONNECTIONS: ConnectionDefinition[] = [
  {
    id: "quickbooks",
    name: "QuickBooks Online",
    buttonLabel: "Connect QuickBooks",
    vendor: "Intuit",
    summary: "Job costing, invoicing and draw tracking synced from Gardner's QuickBooks Online company file.",
    scopeItems: [
      "Job costing by project (customer:job)",
      "Invoices and payment status",
      "Draw requests reconciled against draw records",
      "Read-only ingestion; bank-deposit green-light stays human-confirmed",
    ],
    guardrail:
      "Read-only accounting scope. No bank, ACH, wire or payment scopes. Nothing is marked confirmed without a person's yes.",
    oauth: {
      launchEnvVar: "VITE_QB_OAUTH_URL",
      serverSecrets: ["QBO_CLIENT_ID", "QBO_CLIENT_SECRET", "QBO_ENVIRONMENT (sandbox | production)", "XVOS_SESSION_SECRET"],
      relayStartPath: "/api/oauth/quickbooks/start",
      callbackPath: "/api/oauth/quickbooks/callback",
      authorizeEndpoint: "https://appcenter.intuit.com/connect/oauth2",
      tokenEndpoint: "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer",
      scopes: ["com.intuit.quickbooks.accounting"],
      pkce: false,
      providerDocs:
        "https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0",
      registrationSteps: [
        "Create (or open) the Gardner app in the Intuit Developer portal.",
        "Add the redirect URI below under Keys & OAuth (Development for staging, Production for go-live).",
        "Add QBO_CLIENT_ID, QBO_CLIENT_SECRET, QBO_ENVIRONMENT and XVOS_SESSION_SECRET in Azure SWA Application Settings.",
        "Reload this page on Azure Static Web Apps — Connect QuickBooks automatically launches real 1-click Intuit sign-in.",
      ],
    },
  },
  {
    id: "onedrive",
    name: "OneDrive",
    buttonLabel: "Connect OneDrive",
    vendor: "Microsoft",
    summary: "Job folders and PDF / DWG / RVT plan sets synced from Gardner's OneDrive for Business.",
    scopeItems: [
      "Per-job folder mapping (plans, contracts, permits, photos)",
      "PDF / DWG / RVT plan-set sync into the plan viewer and takeoff",
      "Revision detection on plan sets",
      "Delegated access limited to folders the signed-in account can open",
    ],
    guardrail:
      "Delegated Microsoft Graph permissions only. Files are scoped to folders the signed-in account can already access.",
    oauth: {
      launchEnvVar: "VITE_ONEDRIVE_OAUTH_URL",
      serverSecrets: ["MS_TENANT_ID", "MS_CLIENT_ID", "MS_CLIENT_SECRET", "XVOS_SESSION_SECRET"],
      relayStartPath: "/api/oauth/onedrive/start",
      callbackPath: "/api/oauth/onedrive/callback",
      authorizeEndpoint: "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize",
      tokenEndpoint: "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token",
      scopes: ["openid", "profile", "email", "offline_access", "User.Read", "Files.ReadWrite.All"],
      pkce: true,
      providerDocs: "https://learn.microsoft.com/en-us/graph/auth-v2-user",
      registrationSteps: [
        "In Microsoft Entra ID, open the Gardner XVOS app registration (same app as Microsoft 365).",
        "Add the redirect URI below as a Web platform redirect.",
        "Add delegated Microsoft Graph permissions: User.Read, Files.ReadWrite.All, offline_access.",
        "Add MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET and XVOS_SESSION_SECRET in Azure SWA Application Settings.",
        "Reload on Azure Static Web Apps — Connect OneDrive launches real 1-click Microsoft sign-in with PKCE.",
      ],
    },
  },
  {
    id: "microsoft",
    name: "Microsoft 365",
    buttonLabel: "Connect with Microsoft",
    vendor: "Microsoft Entra ID",
    summary: "Microsoft 365 sign-in (SSO) plus SharePoint document libraries and Outlook calendar integration.",
    scopeItems: [
      "Microsoft 365 single sign-on for the private XVOS workspace",
      "SharePoint project document libraries",
      "Outlook calendar for site walks and bid due dates",
      "App-level OAuth only; DNS and mail routing stay untouched",
    ],
    guardrail:
      "App-level OAuth / Entra ID sign-in only. It does not touch DNS, MX records or Microsoft 365 mail routing, so Gardner's existing email setup stays exactly as it is.",
    oauth: {
      launchEnvVar: "VITE_MICROSOFT_OAUTH_URL",
      serverSecrets: ["MS_TENANT_ID", "MS_CLIENT_ID", "MS_CLIENT_SECRET", "XVOS_SESSION_SECRET"],
      relayStartPath: "/api/oauth/microsoft/start",
      callbackPath: "/api/oauth/microsoft/callback",
      authorizeEndpoint: "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize",
      tokenEndpoint: "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token",
      scopes: ["openid", "profile", "email", "offline_access", "User.Read", "Sites.Read.All", "Calendars.ReadWrite"],
      pkce: true,
      providerDocs: "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow",
      registrationSteps: [
        "In Microsoft Entra ID, register (or open) the Gardner XVOS app registration.",
        "Add the redirect URI below as a Web platform redirect.",
        "Add delegated permissions: User.Read, Sites.Read.All, Calendars.ReadWrite, offline_access; grant admin consent if required.",
        "Add MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET and XVOS_SESSION_SECRET in Azure SWA Application Settings.",
        "Reload on Azure Static Web Apps — Connect with Microsoft launches real 1-click Entra ID sign-in with PKCE.",
      ],
    },
  },
  {
    id: "ghl-contex",
    name: "GoHighLevel + ConTex Pipeline",
    buttonLabel: "Check GoHighLevel / ConTex",
    vendor: "GoHighLevel · ConTex Development Partners",
    summary:
      "Bid, leasing and investor intake routed to GoHighLevel xclusiv with <30s speed-to-lead and two-way ConTex lead sharing.",
    scopeItems: [
      "Owner: info@xclusivproductions.com · GoHighLevel location xclusiv",
      "<30s speed-to-lead: SMS + calendar booking automation",
      "Two-way lead sharing with ConTex Development Partners (source_site tagged)",
      "3D models and blueprint scans pulled from the ConTex pipeline",
    ],
    guardrail: "Runs in dry-run mode until GHL_WEBHOOK_URL is configured on Azure Static Web Apps.",
    oauth: null,
  },
];

export type EnvRecord = Record<string, string | undefined>;

export function readEnv(): EnvRecord {
  try {
    return ((import.meta as unknown as { env?: EnvRecord }).env ?? {}) as EnvRecord;
  } catch {
    return {};
  }
}

/** True on static GitHub Pages hosts where /api/* serverless routes do not exist. */
export function isStaticGithubPagesHost(): boolean {
  if (typeof window === "undefined") return false;
  return /\.github\.io$/i.test(window.location.hostname);
}

/** Fetch live /api/oauth/status on non-github.io hosts; silently returns null when static/unavailable. */
export async function fetchLiveOAuthStatus(): Promise<LiveOAuthStatusResponse | null> {
  if (typeof window === "undefined" || isStaticGithubPagesHost()) return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch("/api/oauth/status", {
      method: "GET",
      credentials: "same-origin",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("application/json")) return null;
    const data = (await res.json()) as Partial<LiveOAuthStatusResponse>;
    if (!data?.ok || !data.providers) return null;
    return data as LiveOAuthStatusResponse;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function disconnectOAuthProvider(provider: OAuthProviderId): Promise<boolean> {
  if (typeof window === "undefined" || isStaticGithubPagesHost()) return false;
  try {
    const res = await fetch("/api/oauth/disconnect", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ provider }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data?.ok);
  } catch {
    return false;
  }
}

const PROVIDER_LABELS: Record<string, string> = {
  quickbooks: "QuickBooks Online",
  onedrive: "OneDrive",
  microsoft: "Microsoft 365",
};

const ERROR_MESSAGES: Record<string, string> = {
  quickbooks_not_configured: "QuickBooks OAuth is not configured on this host yet. Add QBO_CLIENT_ID and QBO_CLIENT_SECRET in Azure SWA.",
  quickbooks_denied: "QuickBooks authorization was cancelled before completion.",
  quickbooks_invalid_state: "QuickBooks sign-in session expired or did not match. Please try Connect QuickBooks again.",
  quickbooks_token_failed: "QuickBooks returned an error during token exchange. Verify redirect URI and client credentials.",
  quickbooks_exchange_error: "Could not complete QuickBooks token exchange. Please retry.",
  microsoft_not_configured: "Microsoft 365 OAuth is not configured on this host yet. Add MS_CLIENT_ID and MS_CLIENT_SECRET in Azure SWA.",
  microsoft_denied: "Microsoft 365 authorization was cancelled before completion.",
  microsoft_invalid_state: "Microsoft sign-in session expired or did not match. Please try Connect with Microsoft again.",
  microsoft_token_failed: "Microsoft Entra ID returned an error during token exchange. Verify redirect URI and app secret.",
  microsoft_exchange_error: "Could not complete Microsoft 365 token exchange. Please retry.",
  onedrive_not_configured: "OneDrive OAuth is not configured on this host yet. Add MS_CLIENT_ID and MS_CLIENT_SECRET in Azure SWA.",
  onedrive_denied: "OneDrive authorization was cancelled before completion.",
  onedrive_invalid_state: "OneDrive sign-in session expired or did not match. Please try Connect OneDrive again.",
  onedrive_token_failed: "Microsoft Graph returned an error during OneDrive token exchange. Verify redirect URI and permissions.",
  onedrive_exchange_error: "Could not complete OneDrive token exchange. Please retry.",
};

/** Parses ?connected=... or ?oauth_error=... from either location.search or location.hash (#xvos-connect?connected=...). */
export function parseOAuthCallbackBanner(
  loc: { search: string; hash: string } | undefined = typeof window !== "undefined" ? window.location : undefined
): OAuthCallbackBanner | null {
  if (!loc) return null;
  const params = new URLSearchParams(loc.search);
  const hashQueryIdx = loc.hash.indexOf("?");
  if (hashQueryIdx >= 0) {
    const hashParams = new URLSearchParams(loc.hash.slice(hashQueryIdx + 1));
    hashParams.forEach((v, k) => {
      if (!params.has(k)) params.set(k, v);
    });
  }

  const connected = params.get("connected")?.trim();
  if (connected) {
    const label = PROVIDER_LABELS[connected] ?? connected;
    return {
      kind: "success",
      provider: connected,
      message: `${label} connected successfully. Session stored in an encrypted HttpOnly cookie.`,
    };
  }

  const oauthError = params.get("oauth_error")?.trim();
  if (oauthError) {
    return {
      kind: "error",
      code: oauthError,
      message: ERROR_MESSAGES[oauthError] ?? `OAuth sign-in returned error: ${oauthError}`,
    };
  }

  return null;
}

/** Accept only https:// URLs or same-origin absolute paths ("/api/..."). */
export function sanitizeLaunchUrl(raw: string | undefined | null): { url: string | null; invalid: boolean } {
  const v = (raw ?? "").trim();
  if (!v) return { url: null, invalid: false };
  if (v.startsWith("/") && !v.startsWith("//")) return { url: v, invalid: false };
  try {
    const u = new URL(v);
    if (u.protocol === "https:") return { url: u.toString(), invalid: false };
  } catch {
    /* fallthrough */
  }
  return { url: null, invalid: true };
}

export function getLaunchUrl(def: ConnectionDefinition, env: EnvRecord = readEnv()): { url: string | null; invalid: boolean } {
  if (!def.oauth) return { url: null, invalid: false };
  return sanitizeLaunchUrl(env[def.oauth.launchEnvVar]);
}

export function getConnectionState(
  def: ConnectionDefinition,
  env: EnvRecord = readEnv(),
  liveStatus?: LiveProviderStatus | null
): ConnectionState {
  if (liveStatus) {
    if (!def.oauth) {
      return liveStatus.configured ? "live_webhook" : "dry_run_local";
    }
    if (liveStatus.connected) return "connected";
    if (liveStatus.configured) return "ready_to_launch";
    return "staging_unconfigured";
  }

  if (!def.oauth) return "dry_run_local";
  const { url, invalid } = getLaunchUrl(def, env);
  if (invalid) return "invalid_launch_url";
  return url ? "ready_to_launch" : "staging_unconfigured";
}

export const STATE_LABEL: Record<ConnectionState, string> = {
  connected: "Connected",
  ready_to_launch: "Live · Ready to connect",
  live_webhook: "Live webhook active",
  staging_unconfigured: "Staging · Not configured",
  invalid_launch_url: "Launch URL invalid",
  dry_run_local: "Dry run · Local bus",
};

export function currentOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin && window.location.origin !== "null") return window.location.origin;
  return "https://<staging-or-production-origin>";
}

export function redirectUriFor(def: ConnectionDefinition, origin = currentOrigin()): string | null {
  return def.oauth ? origin.replace(/\/+$/, "") + def.oauth.callbackPath : null;
}

export interface StagingCheckItem {
  label: string;
  ok: boolean;
  detail: string;
}

export interface StagingCheckResult {
  connectionId: ConnectionId;
  ranAt: string;
  passed: boolean;
  items: StagingCheckItem[];
  note: string;
}

/** Local, no-network validation of the OAuth contract. Never issues or stores a token. */
export function runStagingConnectionTest(
  def: ConnectionDefinition,
  env: EnvRecord = readEnv(),
  liveStatus?: LiveProviderStatus | null
): StagingCheckResult {
  const items: StagingCheckItem[] = [];
  const o = def.oauth;
  if (o) {
    const redirect = redirectUriFor(def) ?? "";
    items.push({ label: "Redirect URI resolvable", ok: /\/api\/oauth\/[a-z]+\/callback$/.test(redirect), detail: redirect });
    items.push({ label: "Scopes declared", ok: o.scopes.length > 0, detail: o.scopes.join(" ") });
    items.push({
      label: "Secrets stay server-side",
      ok: o.serverSecrets.every((s) => !s.startsWith("VITE_")),
      detail: o.serverSecrets.join(", "),
    });
    if (liveStatus) {
      items.push({
        label: "Backend /api/oauth/status",
        ok: liveStatus.configured,
        detail: liveStatus.connected
          ? `Connected (${liveStatus.accountLabel ?? "active session"})`
          : liveStatus.configured
          ? `Configured — Connect opens ${liveStatus.startUrl}`
          : `Missing server env vars: ${liveStatus.missingEnvVars.join(", ")}`,
      });
    } else {
      const launch = getLaunchUrl(def, env);
      items.push({
        label: o.launchEnvVar,
        ok: !launch.invalid,
        detail: launch.url
          ? "Configured — Connect opens the OAuth authorize flow"
          : launch.invalid
          ? "Set but not a safe https / same-origin URL"
          : "Static preview — deploy to Azure SWA for auto-detected /api/oauth/* routes",
      });
    }
    items.push({
      label: "Relay routes defined",
      ok: o.relayStartPath.startsWith("/api/oauth/") && o.callbackPath.startsWith("/api/oauth/"),
      detail: o.relayStartPath + " → provider → " + o.callbackPath,
    });
  }
  return {
    connectionId: def.id,
    ranAt: new Date().toISOString(),
    passed: items.every((i) => i.ok),
    items,
    note: "Contract check only. No OAuth request was sent and no token was issued or stored.",
  };
}

/** Connect-button behaviour: launch the real OAuth flow when configured on backend (or env), otherwise open the setup drawer. */
export function resolveConnectAction(
  def: ConnectionDefinition,
  env: EnvRecord = readEnv(),
  liveStatus?: LiveProviderStatus | null
): { kind: "launch"; url: string } | { kind: "setup" } {
  if (def.oauth && liveStatus?.configured && liveStatus.startUrl) {
    return { kind: "launch", url: liveStatus.startUrl };
  }
  const { url } = getLaunchUrl(def, env);
  return url ? { kind: "launch", url } : { kind: "setup" };
}
