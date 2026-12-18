import crypto from "crypto";
import type { HttpRequest } from "@azure/functions";

export type OAuthProvider = "quickbooks" | "onedrive" | "microsoft";
export type StatusProviderId = OAuthProvider | "ghl-contex";

export interface OAuthStateCookie {
  state: string;
  codeVerifier?: string;
  redirectUri: string;
  createdAt: number;
}

export interface ProviderSession {
  provider: OAuthProvider;
  connectedAt: string;
  accountLabel: string;
  realmId?: string;
  tenantId?: string;
  environment?: string;
  scopes: string[];
}

export interface ProviderReadiness {
  configured: boolean;
  connected: boolean;
  accountLabel?: string;
  connectedAt?: string;
  realmId?: string;
  scopes?: string[];
  startUrl: string;
  missingEnvVars: string[];
}

export const STATE_COOKIE_NAMES: Record<OAuthProvider, string> = {
  quickbooks: "xvos_oauth_state_quickbooks",
  onedrive: "xvos_oauth_state_onedrive",
  microsoft: "xvos_oauth_state_microsoft",
};

export const SESSION_COOKIE_NAMES: Record<OAuthProvider, string> = {
  quickbooks: "xvos_conn_quickbooks",
  onedrive: "xvos_conn_onedrive",
  microsoft: "xvos_conn_microsoft",
};

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 days

let ephemeralFallbackKey: Buffer | null = null;
let warnedEphemeral = false;

function getEncryptionKey(): Buffer {
  const secret = process.env.XVOS_SESSION_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return crypto.createHash("sha256").update(secret, "utf8").digest();
  }
  if (!ephemeralFallbackKey) {
    ephemeralFallbackKey = crypto.randomBytes(32);
  }
  if (!warnedEphemeral) {
    warnedEphemeral = true;
    console.warn(
      "[xvos-api] XVOS_SESSION_SECRET is not set (or <16 chars). Using an ephemeral in-memory key for dev; set XVOS_SESSION_SECRET in Azure SWA Application Settings for persistent sessions."
    );
  }
  return ephemeralFallbackKey;
}

export function generateRandomToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString("base64url");
}

export function createPkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
  codeChallengeMethod: "S256";
} {
  const codeVerifier = generateRandomToken(32);
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier, "ascii")
    .digest("base64url");
  return {
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: "S256",
  };
}

export function encryptCookiePayload<T>(payload: T): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString("base64url"), tag.toString("base64url"), encrypted.toString("base64url")].join(".");
}

export function decryptCookiePayload<T>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const [ivB64, tagB64, dataB64] = parts;
    const key = getEncryptionKey();
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    if (iv.length !== 12 || tag.length !== 16) return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return JSON.parse(decrypted.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isStateFresh(stateObj: OAuthStateCookie | null): boolean {
  if (!stateObj || typeof stateObj.createdAt !== "number") return false;
  const age = Date.now() - stateObj.createdAt;
  return age >= 0 && age <= STATE_TTL_MS;
}

export function parseCookies(cookieHeader: string | null | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (name) result[name] = val;
  }
  return result;
}

export interface CookieOptions {
  maxAge?: number;
  secure?: boolean;
  sameSite?: "Lax" | "Strict" | "None";
  path?: string;
}

export function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
  const parts = [
    `${name}=${value}`,
    `Path=${options.path ?? "/"}`,
    "HttpOnly",
    `SameSite=${options.sameSite ?? "Lax"}`,
  ];
  if (typeof options.maxAge === "number") {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`);
  }
  if (options.secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function clearCookie(name: string, secure: boolean): string {
  return serializeCookie(name, "", { maxAge: 0, secure, sameSite: "Lax", path: "/" });
}

export function buildSessionCookie(provider: OAuthProvider, session: ProviderSession, secure: boolean): string {
  return serializeCookie(SESSION_COOKIE_NAMES[provider], encryptCookiePayload(session), {
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure,
    sameSite: "Lax",
    path: "/",
  });
}

export function buildStateCookie(provider: OAuthProvider, statePayload: OAuthStateCookie, secure: boolean): string {
  return serializeCookie(STATE_COOKIE_NAMES[provider], encryptCookiePayload(statePayload), {
    maxAge: Math.floor(STATE_TTL_MS / 1000),
    secure,
    sameSite: "Lax",
    path: "/",
  });
}

export function readProviderSession(request: HttpRequest, provider: OAuthProvider): ProviderSession | null {
  const cookies = parseCookies(request.headers.get("cookie"));
  const parsed = decryptCookiePayload<ProviderSession>(cookies[SESSION_COOKIE_NAMES[provider]]);
  if (!parsed || parsed.provider !== provider) return null;
  return parsed;
}

export function resolveRequestOrigin(request: HttpRequest): { origin: string; secure: boolean } {
  const fwdProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const fwdHost =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim();

  if (fwdHost) {
    const proto = fwdProto === "http" || fwdProto === "https"
      ? fwdProto
      : fwdHost.startsWith("localhost") || fwdHost.startsWith("127.0.0.1")
      ? "http"
      : "https";
    return { origin: `${proto}://${fwdHost}`, secure: proto === "https" };
  }

  try {
    const u = new URL(request.url);
    return { origin: u.origin, secure: u.protocol === "https:" };
  } catch {
    return { origin: "https://localhost", secure: true };
  }
}

export function getMissingEnvVars(provider: StatusProviderId): string[] {
  const missing: string[] = [];
  const has = (key: string) => Boolean(process.env[key]?.trim());

  if (provider === "quickbooks") {
    if (!has("QBO_CLIENT_ID")) missing.push("QBO_CLIENT_ID");
    if (!has("QBO_CLIENT_SECRET")) missing.push("QBO_CLIENT_SECRET");
  } else if (provider === "microsoft" || provider === "onedrive") {
    if (!has("MS_CLIENT_ID")) missing.push("MS_CLIENT_ID");
    if (!has("MS_CLIENT_SECRET")) missing.push("MS_CLIENT_SECRET");
  } else if (provider === "ghl-contex") {
    const url = process.env.GHL_WEBHOOK_URL?.trim() ?? "";
    if (!url || !isAllowedWebhookUrl(url)) {
      missing.push("GHL_WEBHOOK_URL");
    }
  }
  return missing;
}

export function isAllowedWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:") return true;
    if (
      process.env.XVOS_ALLOW_LOCAL_WEBHOOK_FOR_TEST === "1" &&
      parsed.protocol === "http:" &&
      (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function redirectResponse(location: string, cookies?: string[]) {
  const headers: Record<string, string> = {
    Location: location,
    "Cache-Control": "no-store",
  };
  return {
    status: 302,
    headers,
    cookies: cookies?.map(parseSetCookieToAzureCookie),
  };
}

/**
 * Azure Functions v4 supports structured Cookie objects on HttpResponseInit.cookies
 * which properly emits multiple Set-Cookie headers without comma-joining issues.
 */
function parseSetCookieToAzureCookie(raw: string): {
  name: string;
  value: string;
  path?: string;
  maxAge?: number;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "Lax" | "Strict" | "None";
} {
  const segments = raw.split(";").map((s) => s.trim());
  const [nameVal, ...attrs] = segments;
  const eq = nameVal.indexOf("=");
  const name = nameVal.slice(0, eq);
  const value = nameVal.slice(eq + 1);
  const out: {
    name: string;
    value: string;
    path?: string;
    maxAge?: number;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: "Lax" | "Strict" | "None";
  } = { name, value };

  for (const attr of attrs) {
    const lower = attr.toLowerCase();
    if (lower === "httponly") out.httpOnly = true;
    else if (lower === "secure") out.secure = true;
    else if (lower.startsWith("path=")) out.path = attr.slice(5);
    else if (lower.startsWith("max-age=")) out.maxAge = Number(attr.slice(8));
    else if (lower.startsWith("samesite=")) {
      const ss = attr.slice(9);
      if (ss === "Lax" || ss === "Strict" || ss === "None") out.sameSite = ss;
    }
  }
  return out;
}
