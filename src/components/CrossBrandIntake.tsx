import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  FileUp,
  Lock,
  Send,
  ShieldCheck,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { GARDNER_PROJECTS, INTAKE_TRACKS, type IntakeTrackId } from "../data/projects";
import {
  buildGhlPayload,
  dryRunGhlIntake,
  buildBusLeadEnvelope,
  GHL_CONFIG,
  BUS_ROUTING,
} from "../lib/ghlIntakeContract";
import { submitGhlLeadDryRunSafe, type BusSubmitResult } from "../lib/integrationBusClient";
import { fetchLiveOAuthStatus, isStaticGithubPagesHost } from "../lib/xvosConnections";
import {
  inspectPlanFile,
  formatBytes,
  PLAN_MAX_BYTES,
  type PlanPackageMetadata,
} from "../lib/planPackage";

interface CrossBrandIntakeProps {
  selectedTrack: IntakeTrackId;
  onSelectTrack: (track: IntakeTrackId) => void;
  presetProjectId?: string;
  /** Incremented by App each time a project card "Request Bid / Upload Plans" CTA is used. */
  presetNonce?: number;
}

const inputCls =
  "mt-1.5 w-full rounded-lg border border-slateBorder bg-obsidian px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amberForge focus:outline-none";
const labelCls = "block font-mono text-[11px] uppercase tracking-wider text-steelText";

export const CrossBrandIntake: React.FC<CrossBrandIntakeProps> = ({
  selectedTrack,
  onSelectTrack,
  presetProjectId,
  presetNonce = 0,
}) => {
  const activeTrack = INTAKE_TRACKS.find((t) => t.id === selectedTrack) ?? INTAKE_TRACKS[0];

  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [projectId, setProjectId] = useState<string>(presetProjectId ?? "");
  const [projectNotes, setProjectNotes] = useState("");
  const [planPackage, setPlanPackage] = useState<PlanPackageMetadata | null>(null);
  const [planPreviewUrl, setPlanPreviewUrl] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planBusy, setPlanBusy] = useState(false);
  const [smsConsent, setSmsConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busResult, setBusResult] = useState<BusSubmitResult | null>(null);
  const [liveRelayStatus, setLiveRelayStatus] = useState<"unknown" | "live" | "not_configured" | "static">(() =>
    isStaticGithubPagesHost() ? "static" : "unknown"
  );
  const [liveSubmitResult, setLiveSubmitResult] = useState<{
    mode: "live" | "not_configured" | "error";
    leadId?: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isStaticGithubPagesHost()) return;
    let active = true;
    void fetchLiveOAuthStatus().then((res) => {
      if (!active) return;
      if (!res) {
        setLiveRelayStatus("static");
      } else {
        setLiveRelayStatus(res.providers["ghl-contex"]?.configured ? "live" : "not_configured");
      }
    });
    return () => {
      active = false;
    };
  }, []);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [prefilledFromCard, setPrefilledFromCard] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (presetProjectId) {
      setProjectId(presetProjectId);
      if (presetNonce > 0) {
        setPrefilledFromCard(presetProjectId);
        setBusResult(null);
        setSubmittedAt(null);
      }
    }
  }, [presetProjectId, presetNonce]);

  useEffect(() => {
    return () => {
      if (planPreviewUrl) URL.revokeObjectURL(planPreviewUrl);
    };
  }, [planPreviewUrl]);

  const selectedProject = GARDNER_PROJECTS.find((p) => p.id === projectId);

  const clearPlan = () => {
    setPlanPackage(null);
    setPlanError(null);
    if (planPreviewUrl) URL.revokeObjectURL(planPreviewUrl);
    setPlanPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPlanBusy(true);
    setPlanError(null);
    const result = await inspectPlanFile(f);
    setPlanBusy(false);
    if (!result.ok) {
      clearPlan();
      setPlanError(result.error);
      return;
    }
    if (planPreviewUrl) URL.revokeObjectURL(planPreviewUrl);
    setPlanPreviewUrl(result.meta.preview_kind === "pdf-inline" ? URL.createObjectURL(f) : null);
    setPlanPackage(result.meta);
  };

  const ghlPayload = useMemo(
    () =>
      buildGhlPayload(activeTrack.id, {
        fullName,
        company,
        email,
        phone,
        projectFocus: selectedProject ? selectedProject.name + " (" + selectedProject.locationLabel + ")" : "Other / not project-specific",
        projectId: selectedProject?.id,
        notes: projectNotes,
        planFile: null,
        planPackage: activeTrack.id === "gc-bid" ? planPackage : null,
        smsConsent,
      }),
    [activeTrack, selectedProject, fullName, company, email, phone, planPackage, projectNotes, smsConsent]
  );
  const dryRun = useMemo(() => dryRunGhlIntake(ghlPayload), [ghlPayload]);
  const busEnvelope = useMemo(() => buildBusLeadEnvelope(ghlPayload), [ghlPayload]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setLiveSubmitResult(null);

    if (!isStaticGithubPagesHost() && liveRelayStatus === "live") {
      try {
        const res = await fetch("/api/intake", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(ghlPayload),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          mode?: "live" | "not_configured";
          leadId?: string;
          status?: number;
          message?: string;
          error?: string;
        };
        if (res.ok && data.ok && data.mode === "live") {
          setLiveSubmitResult({
            mode: "live",
            leadId: data.leadId,
            message: "Submitted to GoHighLevel live relay",
          });
          setBusResult(null);
          setSubmittedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
          setSubmitting(false);
          return;
        }
        if (res.ok && data.mode === "not_configured") {
          setLiveRelayStatus("not_configured");
        } else if (!res.ok) {
          setLiveSubmitResult({
            mode: "error",
            leadId: data.leadId,
            message: data.error ?? "Intake relay returned an error. Please try again.",
          });
          setSubmitting(false);
          return;
        }
      } catch {
        // Fall back safely to local dry-run if /api/intake is unreachable
      }
    }

    // Shared-bus dry run only (mode: "dry_run"). No GoHighLevel webhook, SMS or email is sent.
    const { ghlContractPayload, routing, planPackage: plan, ...core } = busEnvelope;
    const result = await submitGhlLeadDryRunSafe({
      sourceSite: "gardner-web",
      leadType: core.leadType,
      market: core.market,
      contactName: core.contactName,
      phone: core.phone,
      email: core.email,
      projectOrSpaceId: core.projectOrSpaceId,
      triggerSms: core.triggerSms,
      triggerCalendar: core.triggerCalendar,
      mode: "dry_run",
      extra: {
        source_site: busEnvelope.source_site,
        ghlLocationId: busEnvelope.ghlLocationId,
        ownerEmail: busEnvelope.ownerEmail,
        routing,
        planPackage: plan,
        ghlContractPayload,
      },
    });
    setBusResult(result);
    setSubmittedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    setSubmitting(false);
  };

  return (
    <section id="intake" className="border-t border-slateBorder/70 bg-obsidian py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-amberForge/40 bg-amberForge/10 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-amberGlow">
              <ArrowRightLeft className="h-3.5 w-3.5" />
              <span>Bidirectional ConTex ↔ Gardner Intake</span>
              <span className="rounded bg-amberForge/20 px-1.5 py-0.5 text-[9px]">&lt;30s target · Example Data</span>
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Start a Bid, Lease Space, or Connect with Development
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-steelText sm:text-base">
              One intake for GC bids, ConTex leasing and investor inquiries. Each submission is tagged with the site
              it came from, so leads from Gardner Construction and ConTex Development Partners land with the right
              team.

            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 font-mono text-xs text-emerald-300 lg:self-end">
            <Lock className="h-4 w-4 shrink-0" />
            <span>{liveRelayStatus === "live" ? "Live Relay Active · GoHighLevel xclusiv" : "Local Preview · Dry Run Only · Nothing Is Sent"}</span>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-3">
          {INTAKE_TRACKS.map((track) => {
            const active = track.id === activeTrack.id;
            return (
              <button
                key={track.id}
                type="button"
                data-track={track.id}
                onClick={() => {
                  onSelectTrack(track.id);
                  setSubmittedAt(null);
                  setBusResult(null);
                }}
                className={[
                  "rounded-xl border p-4 text-left transition",
                  active ? "border-amberForge bg-amberForge/15 shadow-sm" : "border-slateBorder bg-slateCard/70 hover:border-slate-500",
                ].join(" ")}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-amberGlow">{track.destinationBrand}</span>
                  {active && <CheckCircle2 className="h-4 w-4 text-amberGlow" />}
                </div>
                <div className="mt-1.5 font-display text-base font-semibold text-white">{track.label}</div>
                <p className="mt-1 text-xs leading-relaxed text-steelText">{track.description}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSubmit} className="rounded-2xl border border-slateBorder bg-slateCard p-6 lg:col-span-7" data-testid="intake-form">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slateBorder pb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">{activeTrack.label}</h3>
                <p className="mt-0.5 text-xs text-steelText">
                  Routed to <span className="text-slate-200">{activeTrack.destinationBrand}</span>
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-md border border-slateBorder bg-obsidian px-2.5 py-1 font-mono text-[11px] text-emerald-300">
                <Clock className="h-3.5 w-3.5" />
                <span>&lt;30s target</span>
                <span className="rounded bg-amberForge/20 px-1 text-[9px] text-amberGlow">Example Data</span>
              </div>
            </div>

            {prefilledFromCard && selectedProject && selectedProject.id === prefilledFromCard && (
              <div data-testid="prefill-banner" className="mt-4 rounded-lg border border-amberForge/40 bg-amberForge/10 px-3.5 py-2 text-xs text-amberGlow">
                Bid request pre-filled from project card: <span className="font-semibold text-white">{selectedProject.name}</span>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls} htmlFor="intake-name">Full Name *</label>
                <input id="intake-name" name="fullName" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="intake-company">Company / Firm</label>
                <input id="intake-company" name="company" type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company or brokerage" className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="intake-email">Work Email *</label>
                <input id="intake-email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="intake-phone">Mobile Phone</label>
                <input id="intake-phone" name="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(214) 555-0100" className={inputCls} />
              </div>
            </div>

            <div className="mt-4">
              <label className={labelCls} htmlFor="intake-project">Project of Interest</label>
              <select
                id="intake-project"
                name="project"
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setPrefilledFromCard(null);
                }}
                className={inputCls}
              >
                <option value="">Other / not project-specific</option>
                {GARDNER_PROJECTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.city}, TX)
                  </option>
                ))}
              </select>
            </div>

            {activeTrack.id === "gc-bid" && (
              <div className="mt-4" data-testid="plan-upload">
                <span className={labelCls}>Plan Set / Bid Package (PDF, DWG, RVT or ZIP · max {formatBytes(PLAN_MAX_BYTES)})</span>
                {!planPackage && (
                  <label className="mt-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-slateBorder bg-obsidian/70 px-4 py-3 text-xs text-slate-300 transition hover:border-amberForge/70">
                    <div className="flex items-center gap-2.5">
                      <FileUp className="h-4 w-4 text-amberGlow" />
                      <span>{planBusy ? "Reading file…" : "Attach PDF / DWG / RVT / ZIP plan file"}</span>
                    </div>
                    <span className="rounded bg-slateCard px-2 py-1 font-mono text-[10px] text-amberGlow">Browse</span>
                    <input
                      ref={fileInputRef}
                      data-testid="plan-file-input"
                      type="file"
                      accept=".pdf,.dwg,.rvt,.zip,application/pdf,application/zip"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                )}
                {planError && (
                  <div role="alert" data-testid="plan-error" className="mt-2 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{planError}</span>
                  </div>
                )}
                {planPackage && (
                  <div data-testid="plan-meta" className="mt-1.5 rounded-lg border border-emerald-500/30 bg-obsidian/70 p-3.5 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 text-white">
                        <FileUp className="h-4 w-4 text-amberGlow" />
                        <span className="font-semibold" data-testid="plan-name">{planPackage.file_name}</span>
                      </div>
                      <button
                        type="button"
                        data-testid="plan-remove"
                        onClick={clearPlan}
                        className="inline-flex items-center gap-1 rounded-md border border-slateBorder px-2 py-1 text-[11px] text-slate-300 hover:border-red-400/60 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div><dt className="font-mono text-[10px] uppercase text-steelText">Type</dt><dd className="text-slate-200">{planPackage.extension.toUpperCase()} · {planPackage.mime_type}</dd></div>
                      <div><dt className="font-mono text-[10px] uppercase text-steelText">Size</dt><dd className="text-slate-200" data-testid="plan-size">{formatBytes(planPackage.size_bytes)} ({planPackage.size_bytes.toLocaleString()} bytes)</dd></div>
                      <div><dt className="font-mono text-[10px] uppercase text-steelText">PDF Pages</dt><dd className="text-slate-200">{planPackage.pdf_page_count ?? "n/a"}</dd></div>
                      <div><dt className="font-mono text-[10px] uppercase text-steelText">Limit Check</dt><dd className="text-emerald-300">Within {formatBytes(planPackage.size_limit_bytes)}</dd></div>
                    </dl>
                    <div className="mt-2">
                      <div className="font-mono text-[10px] uppercase text-steelText">SHA-256</div>
                      <div className="break-all font-mono text-[11px] text-sky-300" data-testid="plan-sha256">{planPackage.sha256}</div>
                    </div>
                    {planPreviewUrl && (
                      <object data={planPreviewUrl} type="application/pdf" data-testid="plan-preview" className="mt-3 h-48 w-full rounded-md border border-slateBorder bg-white">
                        <p className="p-2 text-slate-700">PDF preview unavailable in this browser.</p>
                      </object>
                    )}
                    <p className="mt-2 text-[11px] text-steelText">
                      Inspected locally in your browser. The file itself is not uploaded in this preview; only this metadata is attached to the dry-run bid payload.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4">
              <label className={labelCls} htmlFor="intake-notes">Scope / Space / Inquiry Details</label>
              <textarea
                id="intake-notes"
                name="notes"
                rows={3}
                value={projectNotes}
                onChange={(e) => setProjectNotes(e.target.value)}
                placeholder={
                  activeTrack.id === "gc-bid"
                    ? "Project type, approximate size, timeline..."
                    : activeTrack.id === "contex-lease"
                    ? "Desired square footage, use, target move-in..."
                    : "Development, land, or investor inquiry overview..."
                }
                className={inputCls}
              />
            </div>

            <label className="mt-4 flex items-start gap-2.5 text-xs leading-relaxed text-steelText">
              <input type="checkbox" checked={smsConsent} onChange={(e) => setSmsConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-amberForge" />
              <span>I agree to receive text messages about this inquiry. Message and data rates may apply. Consent is not required to submit.</span>
            </label>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                data-testid="intake-submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-amberForge px-5 py-2.5 text-sm font-semibold text-obsidian transition hover:bg-amberGlow disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                <span>
                  {submitting
                    ? "Sending…"
                    : activeTrack.id === "gc-bid"
                    ? "Submit Bid Request"
                    : activeTrack.id === "contex-lease"
                    ? "Submit Leasing Inquiry"
                    : "Submit Investor Inquiry"}
                </span>
              </button>

              {liveSubmitResult && (
                <div
                  role="status"
                  data-testid="live-intake-confirmation"
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                    liveSubmitResult.mode === "live"
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-red-500/40 bg-red-500/10 text-red-200"
                  }`}
                >
                  {liveSubmitResult.mode === "live" ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  <span>
                    {liveSubmitResult.message}
                    {liveSubmitResult.leadId ? <> · <span className="font-mono">{liveSubmitResult.leadId}</span></> : null}
                    {submittedAt ? ` · ${submittedAt}` : ""}
                  </span>
                </div>
              )}

              {submittedAt && busResult && (
                <div
                  role="status"
                  data-testid="bus-confirmation"
                  data-transport={busResult.transport}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {busResult.transport === "bus" ? "Dry run recorded (nothing sent)" : "Dry run staged locally (nothing sent)"} ·{" "}
                    <span className="font-mono" data-testid="bus-lead-id">{busResult.leadId}</span> · {busResult.status} · {submittedAt}
                  </span>
                </div>
              )}
            </div>
          </form>

          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="rounded-2xl border border-slateBorder bg-slateCard p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-sm font-semibold text-white">
                  <ShieldCheck className="h-4 w-4 text-amberGlow" />
                  <span>&lt;30s Response Preview</span>
                </div>
                <span className="rounded bg-amberForge/15 px-2 py-0.5 font-mono text-[10px] text-amberGlow">Example Data</span>
              </div>
              <div className="mt-3 rounded-xl border border-slateBorder bg-obsidian p-3.5 text-xs leading-relaxed text-slate-200">
                &ldquo;{activeTrack.autoReplyPreview}&rdquo;
              </div>
              <div className="mt-2.5 font-mono text-[11px] text-steelText">
                Target: <span className="text-slate-300">{activeTrack.slaTarget}</span>
              </div>
            </div>

            <details className="group rounded-2xl border border-slateBorder bg-slateCard/60" data-testid="local-diagnostics">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-xs text-steelText hover:text-white">
                <span className="flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-amberGlow" />
                  <span className="font-mono uppercase tracking-wider">Local preview diagnostics · dry run only</span>
                </span>
                <span className="font-mono text-[10px] text-amberGlow group-open:hidden">Show</span>
                <span className="hidden font-mono text-[10px] text-amberGlow group-open:inline">Hide</span>
              </summary>
              <div className="flex flex-col gap-4 border-t border-slateBorder p-4">
              <div className="rounded-2xl border border-slateBorder bg-slateCard p-5" data-testid="bus-result-panel">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-white">Shared Bus · Click-to-CRM (Dry Run)</span>
                  <span className="rounded border border-slateBorder bg-obsidian px-2 py-0.5 font-mono text-[10px] text-amberGlow">mode: dry_run</span>
                </div>
                <p className="mt-1 text-[11px] text-steelText">
                  Posts via <span className="font-mono">submitGhlLead()</span> to <span className="font-mono">{BUS_ROUTING.busLeadEndpoint}</span> ·
                  GoHighLevel {BUS_ROUTING.ghlLocationName} (<span className="font-mono">{BUS_ROUTING.ghlLocationId}</span>) · owner{" "}
                  <span className="font-mono">{BUS_ROUTING.ownerEmail}</span>.
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg border border-slateBorder/70 bg-obsidian/70 p-2">
                    <div className="font-mono text-[10px] uppercase text-steelText">Primary owner</div>
                    <div className="font-mono text-slate-200" data-testid="routing-owner">{busEnvelope.routing.primary_owner_bot}</div>
                  </div>
                  <div className="rounded-lg border border-slateBorder/70 bg-obsidian/70 p-2">
                    <div className="font-mono text-[10px] uppercase text-steelText">Shared with</div>
                    <div className="break-all font-mono text-slate-200">{busEnvelope.routing.shared_with_bots.join(", ")}</div>
                  </div>
                </div>
                {busResult ? (
                  <>
                    <div className="mt-3 font-mono text-[10px] uppercase text-steelText">
                      {busResult.transport === "bus" ? "Bus response" : "Fallback detail"}
                    </div>
                    <pre data-testid="bus-response" className="mt-1 max-h-[200px] overflow-auto rounded-xl border border-slateBorder bg-obsidian p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
                      {JSON.stringify({ transport: busResult.transport, leadId: busResult.leadId, status: busResult.status, mode: busResult.mode, response: busResult.response, note: busResult.note }, null, 2)}
                    </pre>
                  </>
                ) : (
                  <p className="mt-3 text-[11px] text-steelText">Submit the form to see the dry-run bus response.</p>
                )}
                <div className="mt-3 font-mono text-[10px] uppercase text-steelText">Bus request body (dry_run)</div>
                <pre data-testid="bus-request" className="mt-1 max-h-[220px] overflow-auto rounded-xl border border-slateBorder bg-obsidian p-3 font-mono text-[11px] leading-relaxed text-sky-300">
                  {JSON.stringify(busResult?.request ?? busEnvelope, null, 2)}
                </pre>
              </div>

              <div className="flex-1 rounded-2xl border border-slateBorder bg-slateCard p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-white">GoHighLevel Routing Payload</span>
                  <span className="rounded border border-slateBorder bg-obsidian px-2 py-0.5 font-mono text-[10px] text-amberGlow">Dry Run</span>
                </div>
                <p className="mt-1 text-[11px] text-steelText">
                  Local preview only. In production a server-side relay posts this to the GoHighLevel webhook stored in{" "}
                  <span className="font-mono">{GHL_CONFIG.webhookEnvVar}</span>; owner config {GHL_CONFIG.ownerEmail}.
                </p>
                <pre data-testid="ghl-payload" className="mt-3 max-h-[260px] overflow-auto rounded-xl border border-slateBorder bg-obsidian p-3.5 font-mono text-[11px] leading-relaxed text-sky-300">
                  {JSON.stringify(dryRun.payload, null, 2)}
                </pre>
                <ol className="mt-3 space-y-1.5 text-[11px] text-steelText">
                  {dryRun.steps.map((s) => (
                    <li key={s.step} className="flex items-start gap-2">
                      <span className="font-mono text-amberGlow">{s.step}.</span>
                      <span>
                        <span className="text-slate-300">{s.system}:</span> {s.action}{" "}
                        <span className="font-mono text-steelText">({s.targetSeconds})</span>
                        {s.status === "planned-not-executed" && <span className="ml-1 text-amberGlow/80">· planned</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
              </div>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
};
