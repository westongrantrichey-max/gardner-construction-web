/**
 * XCLUSIV Construction XVOS — System Connections contract (Gardner Construction client).
 *
 * OAuth launch / callback / server-relay contract for:
 *   - QuickBooks Online (Intuit OAuth 2.0)
 *   - OneDrive (Microsoft Graph, delegated)
 *   - Microsoft 365 (Microsoft Entra ID: SSO, SharePoint, Outlook)
 *   - GoHighLevel + ConTex pipeline (shared integration bus, dry-run)
 *
 * Security rules:
 *   - The browser only ever sees a PUBLIC launch URL (VITE_*_OAUTH_URL). Client secrets and
 *     tokens live server-side only (Azure SWA Application Settings / Key Vault).
 *   - Nothing here fabricates a connection: state is derived only from whether the launch URL
 *     is configured, and the staging test never claims "connected".
 *   - OAuth is an app registration + consent flow. It does not change DNS, MX, SPF, DKIM or
 *     any Microsoft 365 mail routing.
 */

export type ConnectionId = "quickbooks" | "onedrive" | "microsoft" | "ghl-contex";

export type ConnectionState =
  | "staging_unconfigured"
  | "ready_to_launch"
  | "invalid_launch_url"
  | "dry_run_local";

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
      serverSecrets: ["QBO_CLIENT_ID", "QBO_CLIENT_SECRET", "QBO_REALM_ID (returned on callback)", "QBO_ENVIRONMENT (sandbox | production)"],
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
        "Store QBO_CLIENT_ID and QBO_CLIENT_SECRET as server-side app settings only.",
        "Have the relay start route redirect to Intuit with client_id, scope, redirect_uri and a random state.",
        "Set VITE_QB_OAUTH_URL to the relay start route (recommended) or a prebuilt authorize URL, then rebuild.",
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
      "Delegated Microsoft Graph permissions only. Files are read from folders the signed-in account can already access.",
    oauth: {
      launchEnvVar: "VITE_ONEDRIVE_OAUTH_URL",
      serverSecrets: ["MS_TENANT_ID", "MS_CLIENT_ID", "MS_CLIENT_SECRET"],
      relayStartPath: "/api/oauth/onedrive/start",
      callbackPath: "/api/oauth/onedrive/callback",
      authorizeEndpoint: "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize",
      tokenEndpoint: "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token",
      scopes: ["openid", "profile", "offline_access", "User.Read", "Files.Read.All"],
      pkce: true,
      providerDocs: "https://learn.microsoft.com/en-us/graph/auth-v2-user",
      registrationSteps: [
        "In Microsoft Entra ID, register (or open) the Gardner XVOS app registration.",
        "Add the redirect URI below as a Web platform redirect.",
        "Add delegated Microsoft Graph permissions: User.Read, Files.Read.All, offline_access (admin consent if the tenant requires it).",
        "Store MS_TENANT_ID, MS_CLIENT_ID and MS_CLIENT_SECRET as server-side app settings only.",
        "Set VITE_ONEDRIVE_OAUTH_URL to the relay start route, then rebuild.",
      ],
    },
  },
  {
    id: "microsoft",
    name: "Microsoft 365",
    buttonLabel: "Connect with Microsoft",
    vendor: "Microsoft Entra ID",
    summary: "Microsoft 365 sign-in (SSO) plus SharePoint document libraries and Outlook calendar / mail integration.",
    scopeItems: [
      "Microsoft 365 single sign-on for the private XVOS workspace",
      "SharePoint project document libraries",
      "Outlook calendar for site walks and bid due dates",
      "Outlook mail intake for scoped project correspondence",
    ],
    guardrail:
      "App-level OAuth / Entra ID sign-in only. It does not touch DNS, MX records or Microsoft 365 mail routing, so Gardner's existing email setup stays exactly as it is.",
    oauth: {
      launchEnvVar: "VITE_MICROSOFT_OAUTH_URL",
      serverSecrets: ["MS_TENANT_ID", "MS_CLIENT_ID", "MS_CLIENT_SECRET"],
      relayStartPath: "/api/oauth/microsoft/start",
      callbackPath: "/api/oauth/microsoft/callback",
      authorizeEndpoint: "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize",
      tokenEndpoint: "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token",
      scopes: ["openid", "profile", "email", "offline_access", "User.Read", "Sites.Read.All", "Calendars.Read", "Mail.Read"],
      pkce: true,
      providerDocs: "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow",
      registrationSteps: [
        "In Microsoft Entra ID, register (or open) the Gardner XVOS app registration (single tenant).",
        "Add the redirect URI below as a Web platform redirect.",
        "Add delegated permissions: User.Read, Sites.Read.All, Calendars.Read, Mail.Read, offline_access; grant admin consent if required.",
        "Store MS_TENANT_ID, MS_CLIENT_ID and MS_CLIENT_SECRET as server-side app settings only.",
        "Set VITE_MICROSOFT_OAUTH_URL to the relay start route, then rebuild.",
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
    guardrail: "Runs in dry-run mode. No live SMS, email or CRM write happens until Weston approves going live.",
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

export function getConnectionState(def: ConnectionDefinition, env: EnvRecord = readEnv()): ConnectionState {
  if (!def.oauth) return "dry_run_local";
  const { url, invalid } = getLaunchUrl(def, env);
  if (invalid) return "invalid_launch_url";
  return url ? "ready_to_launch" : "staging_unconfigured";
}

export const STATE_LABEL: Record<ConnectionState, string> = {
  staging_unconfigured: "Staging · Not configured",
  ready_to_launch: "OAuth configured · Ready to connect",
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
export function runStagingConnectionTest(def: ConnectionDefinition, env: EnvRecord = readEnv()): StagingCheckResult {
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
    const launch = getLaunchUrl(def, env);
    items.push({
      label: o.launchEnvVar,
      ok: !launch.invalid,
      detail: launch.url
        ? "Configured — Connect opens the OAuth authorize flow"
        : launch.invalid
          ? "Set but not a safe https / same-origin URL"
          : "Not set — staging setup mode",
    });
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
    note: "Staging contract check only. No OAuth request was sent and no token was issued or stored.",
  };
}

/** Connect-button behaviour: launch the real OAuth flow when configured, otherwise open the setup drawer. */
export function resolveConnectAction(
  def: ConnectionDefinition,
  env: EnvRecord = readEnv(),
): { kind: "launch"; url: string } | { kind: "setup" } {
  const { url } = getLaunchUrl(def, env);
  return url ? { kind: "launch", url } : { kind: "setup" };
}
