import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Lock,
  PlayCircle,
  Settings2,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { GhlConTexIcon, MicrosoftIcon, OneDriveIcon, QuickBooksIcon, XvosMark } from "./BrandIcons";
import {
  CONNECTIONS,
  STATE_LABEL,
  XVOS_SETUP_MODULES,
  XVOS_SYSTEM,
  currentOrigin,
  getConnectionState,
  redirectUriFor,
  resolveConnectAction,
  runStagingConnectionTest,
  type ConnectionDefinition,
  type ConnectionId,
  type ConnectionState,
  type StagingCheckResult,
} from "../lib/xvosConnections";
import { fetchConTexPipelineSafe } from "../lib/integrationBusClient";
import { BUS_ROUTING } from "../lib/ghlIntakeContract";

const ICONS: Record<ConnectionId, React.FC<{ className?: string }>> = {
  quickbooks: QuickBooksIcon,
  onedrive: OneDriveIcon,
  microsoft: MicrosoftIcon,
  "ghl-contex": GhlConTexIcon,
};

const STATE_STYLE: Record<ConnectionState, string> = {
  staging_unconfigured: "border-amberForge/50 bg-amberForge/10 text-amberGlow",
  ready_to_launch: "border-emerald-400/50 bg-emerald-400/10 text-emerald-300",
  invalid_launch_url: "border-red-400/50 bg-red-400/10 text-red-300",
  dry_run_local: "border-sky-400/50 bg-sky-400/10 text-sky-300",
};

const BUTTON_STYLE: Record<ConnectionId, string> = {
  quickbooks: "bg-[#2CA01C] text-white hover:bg-[#37b626]",
  onedrive: "bg-[#0078D4] text-white hover:bg-[#1a8ae0]",
  microsoft: "border border-slate-300 bg-white text-[#1f1f1f] hover:bg-slate-100",
  "ghl-contex": "bg-amberForge text-obsidian hover:bg-amberGlow",
};

const StateBadge: React.FC<{ state: ConnectionState }> = ({ state }) => (
  <span
    data-testid="connection-state"
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${STATE_STYLE[state]}`}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
    {STATE_LABEL[state]}
  </span>
);

const CopyRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({ label, value, mono = true }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <div className="rounded-lg border border-slateBorder bg-obsidian/70 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-steelText">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded-md border border-slateBorder px-2 py-1 text-[11px] text-slate-300 hover:text-white"
        >
          <ClipboardCopy className="h-3 w-3" /> {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className={`mt-1.5 break-all text-xs text-slate-100 ${mono ? "font-mono" : ""}`}>{value}</div>
    </div>
  );
};

interface BusCheck {
  reachable: boolean;
  models: number;
  blueprints: number;
  detail: string;
}

const SetupDrawer: React.FC<{
  def: ConnectionDefinition;
  state: ConnectionState;
  onClose: () => void;
  busCheck: BusCheck | null;
  onRunBusCheck: () => Promise<void>;
}> = ({ def, state, onClose, busCheck, onRunBusCheck }) => {
  const [test, setTest] = useState<StagingCheckResult | null>(null);
  const [busBusy, setBusBusy] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const Icon = ICONS[def.id];

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const o = def.oauth;
  const action = resolveConnectAction(def);
  const redirect = redirectUriFor(def);

  return (
    <div className="fixed inset-0 z-[70] flex justify-end" data-testid={`setup-drawer-${def.id}`}>
      <button type="button" aria-label="Close setup drawer" onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={`drawer-title-${def.id}`}
        className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-slateBorder bg-slateDeep shadow-architectural"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slateBorder bg-slateDeep/95 px-5 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <Icon className="h-11 w-11 shrink-0" />
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-steelText">{XVOS_SYSTEM.shortName} · System Setup</div>
              <h3 id={`drawer-title-${def.id}`} className="font-display text-lg font-bold text-white">
                {def.name}
              </h3>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border border-slateBorder p-2 text-slate-300 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-5 px-5 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <StateBadge state={state} />
            <span className="font-mono text-[10px] uppercase tracking-wider text-steelText">{def.vendor}</span>
          </div>

          <p className="text-sm leading-relaxed text-slate-300">{def.summary}</p>

          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-steelText">What this connection syncs</div>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-200">
              {def.scopeItems.map((s) => (
                <li key={s} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amberGlow" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex gap-2 rounded-lg border border-slateBorder bg-obsidian/60 p-3 text-xs leading-relaxed text-slate-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amberGlow" />
            <span>{def.guardrail}</span>
          </div>

          {o ? (
            <>
              {state === "staging_unconfigured" && (
                <div className="rounded-lg border border-amberForge/40 bg-amberForge/10 p-3 text-xs leading-relaxed text-amberGlow" data-testid="staging-notice">
                  Staging: <span className="font-mono">{o.launchEnvVar}</span> is not set yet, so no live sign-in opens. Use the
                  checklist below to configure it; once set, <strong>{def.buttonLabel}</strong> opens the real {def.vendor} authorization
                  screen.
                </div>
              )}
              {state === "invalid_launch_url" && (
                <div className="rounded-lg border border-red-400/40 bg-red-400/10 p-3 text-xs leading-relaxed text-red-200">
                  <span className="font-mono">{o.launchEnvVar}</span> is set but is not an https:// URL or a same-origin path, so it
                  will not be opened.
                </div>
              )}

              {action.kind === "launch" && (
                <a
                  href={action.url}
                  data-testid={`drawer-launch-${def.id}`}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold ${BUTTON_STYLE[def.id]}`}
                >
                  {def.id === "microsoft" && <MicrosoftIcon className="h-4 w-4" />}
                  {def.buttonLabel} <ArrowUpRight className="h-4 w-4" />
                </a>
              )}

              <div className="grid gap-2.5">
                <CopyRow label="Redirect URI (register with provider)" value={redirect ?? ""} />
                <CopyRow label="Relay start route" value={currentOrigin().replace(/\/+$/, "") + o.relayStartPath} />
                <CopyRow label="Browser launch env var (public)" value={o.launchEnvVar} />
                <CopyRow label="Server-side secrets (never in the browser)" value={o.serverSecrets.join(", ")} />
                <CopyRow label={`OAuth scopes${o.pkce ? " · PKCE (S256)" : ""}`} value={o.scopes.join(" ")} />
                <CopyRow label="Authorize endpoint" value={o.authorizeEndpoint} />
              </div>

              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-steelText">Setup steps</div>
                <ol className="mt-2 space-y-2 text-sm text-slate-200">
                  {o.registrationSteps.map((s, i) => (
                    <li key={s} className="flex gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-amberForge/50 font-mono text-[10px] text-amberGlow">
                        {i + 1}
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
                <a
                  href={o.providerDocs}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs text-amberGlow hover:text-white"
                >
                  {def.vendor} OAuth documentation <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="rounded-xl border border-slateBorder bg-obsidian/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">Staging connection test</div>
                    <div className="text-xs text-steelText">Checks the contract locally. Sends nothing, stores no token.</div>
                  </div>
                  <button
                    type="button"
                    data-testid={`staging-test-${def.id}`}
                    onClick={() => setTest(runStagingConnectionTest(def))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slateBorder bg-slateCard px-3.5 py-2 text-xs font-semibold text-white hover:border-amberForge/60"
                  >
                    <PlayCircle className="h-4 w-4 text-amberGlow" /> Run staging test
                  </button>
                </div>
                {test && (
                  <div className="mt-3 space-y-1.5" data-testid={`staging-result-${def.id}`}>
                    {test.items.map((it) => (
                      <div key={it.label} className="flex items-start gap-2 text-xs">
                        {it.ok ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                        ) : (
                          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-300" />
                        )}
                        <span className="text-slate-200">
                          <span className="font-semibold">{it.label}:</span> <span className="break-all text-steelText">{it.detail}</span>
                        </span>
                      </div>
                    ))}
                    <p className="pt-1 text-[11px] text-steelText">{test.note}</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-2.5">
                <CopyRow label="Owner" value={BUS_ROUTING.ownerEmail} />
                <CopyRow label="GoHighLevel location" value={`${BUS_ROUTING.ghlLocationName} (${BUS_ROUTING.ghlLocationId})`} />
                <CopyRow label="Lead endpoint (dry run)" value="POST /api/bus/leads · mode: dry_run" />
                <CopyRow label="Cross-site tag" value={`source_site: ${BUS_ROUTING.sourceSite}`} />
                <CopyRow label="Server-side webhook secret" value="GHL_WEBHOOK_URL (server app setting only)" />
              </div>
              <div className="rounded-xl border border-slateBorder bg-obsidian/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">Pipeline connection test</div>
                    <div className="text-xs text-steelText">Reads ConTex 3D models and blueprint scans from the shared bus.</div>
                  </div>
                  <button
                    type="button"
                    data-testid="staging-test-ghl-contex"
                    disabled={busBusy}
                    onClick={async () => {
                      setBusBusy(true);
                      await onRunBusCheck();
                      setBusBusy(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slateBorder bg-slateCard px-3.5 py-2 text-xs font-semibold text-white hover:border-amberForge/60 disabled:opacity-60"
                  >
                    <PlayCircle className="h-4 w-4 text-amberGlow" /> {busBusy ? "Checking…" : "Run connection test"}
                  </button>
                </div>
                {busCheck && (
                  <div className="mt-3 flex items-start gap-2 text-xs" data-testid="staging-result-ghl-contex">
                    {busCheck.reachable ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-300" />
                    )}
                    <span className="text-slate-200">{busCheck.detail}</span>
                  </div>
                )}
                <p className="mt-2 text-[11px] text-steelText">Dry run only. No lead, SMS or email is sent by this test.</p>
              </div>
              <a
                href="#intake"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slateBorder bg-obsidian px-5 py-3 text-sm font-semibold text-white hover:border-amberForge/60"
              >
                Open the bid / leasing intake form <ArrowUpRight className="h-4 w-4 text-amberGlow" />
              </a>
            </>
          )}

          <div className="flex items-center gap-2 border-t border-slateBorder pt-4 text-[11px] text-steelText">
            <Lock className="h-3.5 w-3.5" />
            Tokens and client secrets are stored server-side only. Nothing is connected until an authorized admin completes sign-in.
          </div>
        </div>
      </aside>
    </div>
  );
};

export const XvosConnectionsHub: React.FC = () => {
  const [openId, setOpenId] = useState<ConnectionId | null>(null);
  const [busCheck, setBusCheck] = useState<BusCheck | null>(null);
  const close = useCallback(() => setOpenId(null), []);

  const states = Object.fromEntries(CONNECTIONS.map((c) => [c.id, getConnectionState(c)])) as Record<ConnectionId, ConnectionState>;
  const openDef = CONNECTIONS.find((c) => c.id === openId) ?? null;

  const runBusCheck = async () => {
    const snap = await fetchConTexPipelineSafe();
    setBusCheck({
      reachable: snap.reachable,
      models: snap.models.length,
      blueprints: snap.blueprints.length,
      detail: snap.reachable
        ? `Shared bus reachable — ${snap.models.length} ConTex 3D models and ${snap.blueprints.length} blueprint scans available (pipeline records · Example Data). GoHighLevel handoff stays in dry run.`
        : `Shared bus not reachable from this preview (${snap.error ?? "offline"}). The site keeps working with its offline fallback.`,
    });
  };

  const onConnect = (def: ConnectionDefinition) => {
    if (def.oauth) {
      const action = resolveConnectAction(def);
      if (action.kind === "launch") {
        window.location.assign(action.url);
        return;
      }
    }
    setOpenId(def.id);
  };

  const configuredCount = CONNECTIONS.filter((c) => states[c.id] === "ready_to_launch").length;

  return (
    <section id="xvos-connect" className="border-t border-slateBorder/70 bg-obsidian bg-architectural-grid py-20" data-testid="xvos-connections">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-amberForge/40 bg-slateDeep px-3 py-1.5">
              <XvosMark className="h-5 w-5" />
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-amberGlow">{XVOS_SYSTEM.name}</span>
            </div>
            <h2 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">XVOS System Connections</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Connect Gardner Construction's accounting, files, Microsoft 365 and lead pipeline to the same{" "}
              {XVOS_SYSTEM.name} setup used across every construction client. Each connection shows exactly what it syncs
              and what is still needed before it goes live.
            </p>
          </div>
          <div className="rounded-xl border border-slateBorder bg-slateDeep px-4 py-3 text-xs text-slate-300">
            <div className="font-mono text-[10px] uppercase tracking-wider text-steelText">Setup · Settings &amp; connections</div>
            <div className="mt-1 text-sm font-semibold text-white" data-testid="xvos-configured-count">
              {configuredCount} of 3 OAuth connections configured
            </div>
            <div className="mt-0.5">GoHighLevel / ConTex: dry run</div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2" aria-label="XVOS setup modules">
          {XVOS_SETUP_MODULES.map((m) => (
            <span key={m} className="rounded-md border border-slateBorder bg-slateDeep/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-steelText">
              {m}
            </span>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4" data-testid="xvos-connections-grid">
          {CONNECTIONS.map((def) => {
            const Icon = ICONS[def.id];
            const state = states[def.id];
            return (
              <article
                key={def.id}
                data-testid={`connection-card-${def.id}`}
                className="flex flex-col rounded-2xl border border-slateBorder bg-slateCard p-5 shadow-architectural transition hover:border-amberForge/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-slateBorder bg-white/[0.04] p-1.5">
                    <Icon className="h-11 w-11" />
                  </span>
                  <StateBadge state={state} />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-white">{def.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{def.summary}</p>
                <ul className="mt-3 space-y-1 text-xs text-steelText">
                  {def.scopeItems.slice(0, 3).map((s) => (
                    <li key={s} className="flex gap-1.5">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-amberGlow" aria-hidden="true" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-col gap-2 pt-5">
                  <button
                    type="button"
                    data-testid={`connect-${def.id}`}
                    onClick={() => onConnect(def)}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${BUTTON_STYLE[def.id]}`}
                  >
                    {def.id === "microsoft" && <MicrosoftIcon className="h-4 w-4" />}
                    {def.buttonLabel}
                  </button>
                  <button
                    type="button"
                    data-testid={`setup-${def.id}`}
                    onClick={() => setOpenId(def.id)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slateBorder bg-obsidian px-4 py-2 text-xs font-semibold text-slate-200 hover:border-amberForge/60 hover:text-white"
                  >
                    <Settings2 className="h-3.5 w-3.5 text-amberGlow" /> Setup details
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-6 text-xs leading-relaxed text-steelText">
          Local staging build. Connections are app-level OAuth sign-ins: they do not change DNS, Microsoft 365 mail routing or the
          live gardner-construction.com site. Private Gardner operations stay on client-owned Azure Static Web Apps with Microsoft
          Entra ID.
        </p>
      </div>

      {openDef && (
        <SetupDrawer def={openDef} state={states[openDef.id]} onClose={close} busCheck={busCheck} onRunBusCheck={runBusCheck} />
      )}
    </section>
  );
};

export default XvosConnectionsHub;
