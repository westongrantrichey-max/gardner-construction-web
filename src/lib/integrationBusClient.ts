// Non-destructive Integration Bus client for Gardner Construction Website (gardner-web)
// Compatible with both Vite browser builds (no @types/node required) and Node.js 24 native TS execution.

export interface BusClientOptions {
  busBaseUrl?: string;
  botToken?: string;
  botId?: string;
}

export interface BlueprintRecord {
  id: string;
  projectName: string;
  sourceBot: string;
  sheetCount: number;
  extractedAreasSqFt: Record<string, number>;
  model3dId: string | null;
  status: string;
  updatedAt: string;
}

export interface Model3DRecord {
  id: string;
  projectName: string;
  assetUrl: string;
  viewerConfig: Record<string, unknown>;
  blueprintId: string | null;
  sourceBot: string;
  updatedAt: string;
}

export interface BusLeadRecord {
  id: string;
  mode: string;
  status: string;
  sourceBot?: string;
  sourceSite?: string;
  leadType?: string;
  market?: string;
  projectOrSpaceId?: string;
  ghlLocationId?: string;
  ghlLocationName?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface BusSubmitResult {
  /** "bus" when the shared bus accepted the dry-run lead; "local_fallback" when the bus/relay was unreachable or refused. */
  transport: "bus" | "local_fallback";
  ok: boolean;
  mode: "dry_run";
  httpStatus: number | null;
  leadId: string | null;
  status: string;
  requestId: string | null;
  item: BusLeadRecord | null;
  request: Record<string, unknown>;
  response: unknown;
  note: string;
}

export interface ConTexPipelineSnapshot {
  reachable: boolean;
  via: string;
  models: Model3DRecord[];
  blueprints: BlueprintRecord[];
  error: string | null;
  fetchedAt: string;
}

export interface GhlLeadInput {
  sourceSite?: "gardner-web" | "contex-web";
  leadType: string;
  market: string;
  contactName: string;
  phone?: string;
  email?: string;
  projectOrSpaceId: string;
  triggerSms?: boolean;
  triggerCalendar?: boolean;
  mode?: "dry_run" | "live";
  /** Extra contract fields (source_site, routing, planPackage, ghlContractPayload...) forwarded as-is. */
  extra?: Record<string, unknown>;
}

function getRuntimeEnv(): Record<string, string | undefined> {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return g.process?.env || {};
}

/**
 * The shared bus is only reachable through the local Vite dev/preview relay (/bus-api).
 * On a static host (e.g. GitHub Pages on *.github.io) there is no relay, so the browser must not
 * request /bus-api/... at all (it would 404 and log a console error). There we run in clean
 * standalone local dry-run mode instead. Localhost / 127.0.0.1 keep using the relay as before.
 */
export function isStaticHostWithoutBusRelay(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  const h = window.location.hostname;
  const isLocal = h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "[::1]" || h.endsWith(".localhost");
  return !isLocal;
}

const STATIC_HOST_REASON = "static staging host has no local bus relay; running standalone local dry-run";

function resolveConfig(options: BusClientOptions = {}) {
  const env = getRuntimeEnv();
  const inBrowser = typeof window !== "undefined" && typeof document !== "undefined";
  // In the browser, go through the local dev/preview relay (/bus-api -> http://127.0.0.1:4195),
  // which attaches the gardner-web bot credentials on the Node side and only forwards dry_run leads.
  const envBase = env.GARDNER_BUS_URL || (inBrowser ? "/bus-api" : "http://127.0.0.1:4195");
  const envToken = env.GARDNER_BUS_TOKEN || "";
  return {
    baseUrl: (options.busBaseUrl || envBase).replace(/\/+$/, ""),
    botId: options.botId || "gardner-web",
    botToken: options.botToken || envToken,
  };
}

async function busRequest(path: string, init: RequestInit = {}, options: BusClientOptions = {}) {
  const { baseUrl, botId, botToken } = resolveConfig(options);
  if (!options.busBaseUrl && isStaticHostWithoutBusRelay()) {
    const err = new Error(STATIC_HOST_REASON) as Error & { status?: number };
    throw err;
  }
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-bot-id": botId,
      "x-bot-token": botToken,
      ...(init.headers || {}),
    },
  });
  const data = await res.json();
  // The local browser relay answers HTTP 200 and reports the upstream status in relayStatus.
  const relayFailed = typeof data?.relayStatus === "number" && data.relayStatus >= 400;
  if (!res.ok || relayFailed) {
    const err = new Error(data?.reason || data?.error || `Bus request failed (${res.status})`) as Error & {
      status?: number;
      body?: unknown;
    };
    err.status = relayFailed ? data.relayStatus : res.status;
    err.body = data;
    throw err;
  }
  return data;
}

export async function fetchConTexBlueprints(options: BusClientOptions = {}): Promise<BlueprintRecord[]> {
  const data = await busRequest("/api/bus/blueprints", { method: "GET" }, options);
  return data.items || [];
}

export async function fetchConTexModels3D(options: BusClientOptions = {}): Promise<Model3DRecord[]> {
  const data = await busRequest("/api/bus/models3d", { method: "GET" }, options);
  return data.items || [];
}

function buildLeadPayload(lead: GhlLeadInput): Record<string, unknown> {
  return {
    ...(lead.extra || {}),
    sourceSite: lead.sourceSite || "gardner-web",
    leadType: lead.leadType,
    market: lead.market,
    contactName: lead.contactName,
    phone: lead.phone,
    email: lead.email,
    projectOrSpaceId: lead.projectOrSpaceId,
    triggerSms: lead.triggerSms ?? true,
    triggerCalendar: lead.triggerCalendar ?? true,
    // Guardrail: this site only ever submits dry-run leads.
    mode: "dry_run",
  };
}

export async function submitGhlLead(lead: GhlLeadInput, options: BusClientOptions = {}) {
  const payload = buildLeadPayload(lead);
  const data = await busRequest(
    "/api/bus/leads",
    { method: "POST", body: JSON.stringify(payload) },
    options
  );
  return data.item;
}

/**
 * Browser-safe dry-run submit: never throws, never logs to the console.
 * Uses submitGhlLead() against the shared bus (via the local relay in the browser).
 * If the bus/relay is unreachable or refuses, returns a local dry-run fallback result.
 */
export async function submitGhlLeadDryRunSafe(
  lead: GhlLeadInput,
  options: BusClientOptions = {}
): Promise<BusSubmitResult> {
  const request = buildLeadPayload({ ...lead, mode: "dry_run" });
  if (!options.busBaseUrl && isStaticHostWithoutBusRelay()) {
    return localFallback(request, null, STATIC_HOST_REASON);
  }
  try {
    const item = (await submitGhlLead({ ...lead, mode: "dry_run" }, options)) as BusLeadRecord | undefined;
    if (item && typeof item.id === "string") {
      return {
        transport: "bus",
        ok: true,
        mode: "dry_run",
        httpStatus: 201,
        leadId: item.id,
        status: String(item.status || "validated_dry_run"),
        requestId: typeof item.requestId === "string" ? (item.requestId as string) : null,
        item,
        request,
        response: item,
        note: "Shared bus accepted the dry-run lead. Nothing was sent to GoHighLevel, SMS or email.",
      };
    }
    return localFallback(request, null, "Bus responded without a lead record.");
  } catch (err) {
    const e = err as Error & { status?: number; body?: unknown };
    return localFallback(request, e.status ?? null, e.message || "Bus unreachable", e.body);
  }
}

function localFallback(request: Record<string, unknown>, httpStatus: number | null, reason: string, body?: unknown): BusSubmitResult {
  const id = "local-dryrun-" + Math.random().toString(16).slice(2, 10);
  return {
    transport: "local_fallback",
    ok: true,
    mode: "dry_run",
    httpStatus,
    leadId: id,
    status: "local_dry_run_fallback",
    requestId: null,
    item: null,
    request,
    response: body ?? { error: reason },
    note: "Shared bus not reachable from this preview (" + reason + "). Dry-run payload staged locally only; nothing transmitted.",
  };
}

/** Browser-safe pull of ConTex pipeline 3D models + blueprint scans. Never throws. */
export async function fetchConTexPipelineSafe(options: BusClientOptions = {}): Promise<ConTexPipelineSnapshot> {
  const { baseUrl } = resolveConfig(options);
  const fetchedAt = new Date().toISOString();
  if (!options.busBaseUrl && isStaticHostWithoutBusRelay()) {
    return { reachable: false, via: "standalone-static-host", models: [], blueprints: [], error: STATIC_HOST_REASON, fetchedAt };
  }
  try {
    const [models, blueprints] = await Promise.all([fetchConTexModels3D(options), fetchConTexBlueprints(options)]);
    return { reachable: true, via: baseUrl, models, blueprints, error: null, fetchedAt };
  } catch (err) {
    const e = err as Error;
    return { reachable: false, via: baseUrl, models: [], blueprints: [], error: e.message || "Bus unreachable", fetchedAt };
  }
}

export async function publishGardnerEvent(
  type: string,
  payload: Record<string, unknown>,
  options: BusClientOptions = {}
) {
  const data = await busRequest(
    "/api/bus/events",
    { method: "POST", body: JSON.stringify({ type, payload }) },
    options
  );
  return data.item;
}
