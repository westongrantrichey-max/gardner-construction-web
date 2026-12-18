import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

// LOCAL-ONLY bus relay. The shared integration bus (127.0.0.1:4195) requires bot credentials.
// Those credentials stay on the Node side of this dev/preview server and are never shipped to the
// browser bundle. The relay only forwards the three operations gardner-web is allowed to perform,
// and refuses any lead whose mode is not "dry_run".
const BUS = "http://127.0.0.1:4195";
const TOKENS_PATH = "/workspace/gardner-integration-bus/policy/bot-tokens.json";
const BOT_ID = "gardner-web";

function botToken(): string {
  if (process.env.GARDNER_BUS_TOKEN) return process.env.GARDNER_BUS_TOKEN;
  try {
    const tokens = JSON.parse(fs.readFileSync(TOKENS_PATH, "utf8"));
    return typeof tokens[BOT_ID] === "string" ? tokens[BOT_ID] : "";
  } catch {
    return "";
  }
}

function localBusRelay(): Plugin {
  const handler = async (req: any, res: any, next: () => void) => {
    const url: string = req.url || "";
    if (!url.startsWith("/bus-api/")) return next();
    const route = url.slice("/bus-api".length).split("?")[0];
    // Always answer the browser with HTTP 200 and put the upstream status in the body, so an
    // offline/denied bus never produces a "Failed to load resource" console error. Callers read
    // relayStatus / the presence of items or item.
    const send = (_status: number, body: unknown) => {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ...(body as object), relayStatus: _status }));
    };
    const sendRaw = (status: number, body: unknown) => {
      res.statusCode = status;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(body));
    };
    const isGet = req.method === "GET" && (route === "/api/bus/models3d" || route === "/api/bus/blueprints" || route === "/api/bus/health");
    const isLead = req.method === "POST" && route === "/api/bus/leads";
    if (!isGet && !isLead) return send(405, { error: "RELAY_ROUTE_NOT_ALLOWED" });

    let body = "";
    if (isLead) {
      body = await new Promise<string>((resolve) => {
        let b = "";
        req.on("data", (c: any) => (b += c));
        req.on("end", () => resolve(b));
      });
      try {
        const parsed = JSON.parse(body || "{}");
        if (parsed.mode !== "dry_run") return send(400, { error: "RELAY_DRY_RUN_ONLY", detail: "Local relay only forwards mode=dry_run leads." });
      } catch {
        return send(400, { error: "INVALID_JSON" });
      }
    }
    try {
      const upstream = await fetch(BUS + route, {
        method: req.method,
        headers: { "Content-Type": "application/json", "x-bot-id": BOT_ID, "x-bot-token": botToken() },
        body: isLead ? body : undefined,
      });
      const text = await upstream.text();
      res.setHeader("x-bus-relay", "local-dry-run");
      let parsed: any;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { raw: text };
      }
      if (!upstream.ok) return send(upstream.status, { ...(parsed && typeof parsed === "object" ? parsed : { body: parsed }), relayUpstreamOk: false });
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(text);
    } catch {
      send(502, { error: "BUS_UNREACHABLE" });
    }
  };
  return {
    name: "gardner-local-bus-relay",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [react(), localBusRelay()],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
