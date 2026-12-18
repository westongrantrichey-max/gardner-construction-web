/** Resolve a public/ asset path ("/projects/x.jpg") against Vite's base so it works at "/"
 *  (local + Azure) and under a subpath like "/gardner-construction-web/" (GitHub Pages). */
export function assetUrl(path: string): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith("data:") || path.startsWith("blob:")) return path;
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || "/";
  return (base.endsWith("/") ? base : base + "/") + path.replace(/^\/+/, "");
}
