export interface LiveRelayStatusResponse {
  ok: boolean;
  providers: Record<string, { configured?: boolean }>;
}

/** True on static GitHub Pages or local vite preview hosts where Azure SWA /api/* routes do not exist. */
export function isStaticGithubPagesHost(): boolean {
  if (typeof window === "undefined") return false;
  return /\.github\.io$/i.test(window.location.hostname) || /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
}

/** Fetch live /api/oauth/status on Azure SWA / production hosts; silently returns null when static/unavailable. */
export async function fetchLiveOAuthStatus(): Promise<LiveRelayStatusResponse | null> {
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
    const data = (await res.json()) as Partial<LiveRelayStatusResponse>;
    if (!data?.ok || !data.providers) return null;
    return data as LiveRelayStatusResponse;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
