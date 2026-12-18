import React, { useCallback, useEffect, useState } from "react";
import { Boxes, FileStack, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { fetchConTexPipelineSafe, type ConTexPipelineSnapshot } from "../lib/integrationBusClient";
import { GARDNER_PROJECTS } from "../data/projects";

/**
 * Live ConTex pipeline panel: pulls 3D models (GET /api/bus/models3d) and blueprint scans
 * (GET /api/bus/blueprints) from the shared integration bus at http://127.0.0.1:4195
 * (through the local dev/preview relay, so bot credentials never reach the browser).
 * Falls back to the local schematic 3D explorer when the bus is offline or empty.
 */
export const ConTexPipelinePanel: React.FC = () => {
  const [snap, setSnap] = useState<ConTexPipelineSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const s = await fetchConTexPipelineSafe();
    setSnap(s);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const online = Boolean(snap?.reachable);
  const hasAssets = online && ((snap?.models.length ?? 0) > 0 || (snap?.blueprints.length ?? 0) > 0);
  const gardnerNames = new Set(GARDNER_PROJECTS.map((p) => p.name.toLowerCase()));

  return (
    <div className="mt-8 rounded-2xl border border-slateBorder bg-slateCard p-5" data-testid="bus-pipeline-panel" data-bus-online={online ? "true" : "false"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Boxes className="h-4 w-4 text-amberGlow" />
          <span className="font-display text-sm font-semibold text-white">Live ConTex Pipeline <span className="font-normal text-steelText">· Shared Integration Bus</span></span>
          <span
            data-testid="bus-status"
            className={[
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px]",
              loading
                ? "border-slateBorder text-steelText"
                : online
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-amberForge/40 bg-amberForge/10 text-amberGlow",
            ].join(" ")}
          >
            {online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {loading ? "Checking bus…" : online ? "Bus online · 127.0.0.1:4195" : "Bus offline · local fallback"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slateBorder bg-obsidian px-3 py-1.5 text-xs text-slate-200 hover:border-amberForge/60"
        >
          <RefreshCw className={"h-3.5 w-3.5 " + (loading ? "animate-spin" : "")} /> Refresh
        </button>
      </div>

      {!loading && !hasAssets && (
        <p className="mt-3 text-xs text-steelText" data-testid="bus-fallback-note">
          {online
            ? "The shared bus is reachable but has no ConTex 3D models or blueprint scans published yet."
            : "The shared bus is not reachable from this preview."}{" "}
          Showing the local schematic 3D explorer below (illustrative massing, badged <span className="text-amberGlow">Example Data</span>).
        </p>
      )}

      {hasAssets && snap && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div data-testid="bus-models">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-steelText">
              <Boxes className="h-3.5 w-3.5 text-amberGlow" /> 3D models from bus ({snap.models.length})
            </div>
            <ul className="mt-2 space-y-2">
              {snap.models.map((m) => {
                const verified = gardnerNames.has(m.projectName.toLowerCase());
                return (
                  <li key={m.id} data-bus-model={m.id} className="rounded-xl border border-slateBorder/70 bg-obsidian/70 p-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5">
                      <span className="font-semibold text-white">{m.projectName}</span>
                      {!verified && (
                        <span className="shrink-0 rounded border border-amberForge/40 bg-amberForge/10 px-1.5 py-0.5 font-mono text-[10px] text-amberGlow">
                          Pipeline record · Example Data
                        </span>
                      )}
                    </div>
                    <details className="group/rec mt-2"><summary className="cursor-pointer list-none font-mono text-[10px] uppercase tracking-wider text-steelText hover:text-white"><span className="group-open/rec:hidden">+ Record details</span><span className="hidden group-open/rec:inline">− Hide details</span></summary><dl className="mt-2 grid grid-cols-1 gap-1.5 break-words font-mono text-[10px] text-steelText sm:grid-cols-2">
                      <div>id: <span className="text-slate-300">{m.id}</span></div>
                      <div>source: <span className="text-slate-300">{m.sourceBot}</span></div>
                      <div className="col-span-2 break-all">asset: <span className="text-slate-300">{m.assetUrl || "—"}</span></div>
                      <div>blueprint: <span className="text-slate-300">{m.blueprintId ?? "—"}</span></div>
                      <div>orbit: <span className="text-slate-300">{String((m.viewerConfig as Record<string, unknown>)?.cameraOrbit ?? "—")}</span></div>
                    </dl></details>
                  </li>
                );
              })}
            </ul>
          </div>
          <div data-testid="bus-blueprints">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-steelText">
              <FileStack className="h-3.5 w-3.5 text-amberGlow" /> Blueprint scans from bus ({snap.blueprints.length})
            </div>
            <ul className="mt-2 space-y-2">
              {snap.blueprints.map((b) => {
                const verified = gardnerNames.has(b.projectName.toLowerCase());
                return (
                  <li key={b.id} data-bus-blueprint={b.id} className="rounded-xl border border-slateBorder/70 bg-obsidian/70 p-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5">
                      <span className="font-semibold text-white">{b.projectName}</span>
                      {!verified && (
                        <span className="shrink-0 rounded border border-amberForge/40 bg-amberForge/10 px-1.5 py-0.5 font-mono text-[10px] text-amberGlow">
                          Pipeline record · Example Data
                        </span>
                      )}
                    </div>
                    <details className="group/rec mt-2"><summary className="cursor-pointer list-none font-mono text-[10px] uppercase tracking-wider text-steelText hover:text-white"><span className="group-open/rec:hidden">+ Record details</span><span className="hidden group-open/rec:inline">− Hide details</span></summary><dl className="mt-2 grid grid-cols-1 gap-1.5 break-words font-mono text-[10px] text-steelText sm:grid-cols-2">
                      <div>id: <span className="text-slate-300">{b.id}</span></div>
                      <div>sheets: <span className="text-slate-300">{b.sheetCount}</span></div>
                      <div>status: <span className="text-slate-300">{b.status}</span></div>
                      <div>model: <span className="text-slate-300">{b.model3dId ?? "—"}</span></div>
                      <div className="col-span-2">
                        extracted areas{!verified ? " (unverified)" : ""}:{" "}
                        <span className="text-slate-300">
                          {Object.entries(b.extractedAreasSqFt || {})
                            .map(([k, v]) => k + " " + Number(v).toLocaleString() + " SF")
                            .join(" · ") || "—"}
                        </span>
                      </div>
                    </dl></details>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="text-[11px] text-steelText lg:col-span-2">
            Bus records that do not match a published Gardner project are pipeline records and are badged{" "}
            <span className="text-amberGlow">Example Data</span>. The interactive viewer below remains the local schematic
            massing (Example Data) until verified project models are published to the bus.
          </p>
        </div>
      )}
    </div>
  );
};
