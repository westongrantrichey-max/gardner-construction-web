import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileUp,
  Mail,
  MapPin,
  Phone,
  Send,
  X,
} from "lucide-react";
import { COMPANY, GARDNER_PROJECTS, INTAKE_TRACKS, type IntakeTrackId } from "../data/projects";
import {
  buildBusLeadEnvelope,
  buildGhlPayload,
  dryRunGhlIntake,
} from "../lib/ghlIntakeContract";
import { submitGhlLeadDryRunSafe } from "../lib/integrationBusClient";
import {
  PLAN_ALLOWED_EXTENSIONS,
  PLAN_MAX_BYTES,
  formatBytes,
  inspectPlanFile,
  type PlanPackageMetadata,
} from "../lib/planPackage";

interface CrossBrandIntakeProps {
  selectedTrack: IntakeTrackId;
  onSelectTrack: (track: IntakeTrackId) => void;
  selectedProjectId: string;
  onSelectProjectId: (id: string) => void;
  presetNonce?: number;
}

import { buildGardnerOsLeadRollup, CONTEX_SISTER_SITE_URL } from "../lib/contexOsSync";

const CONTEX_URL = CONTEX_SISTER_SITE_URL;

function isStaticGithubPagesHost(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.hostname.endsWith(".github.io");
}

const TRACK_STEPS: Record<IntakeTrackId, { desk: string; steps: { num: string; title: string; desc: string }[] }> = {
  "gc-bid": {
    desk: "Gardner Construction Pre-Construction",
    steps: [
      {
        num: "01",
        title: "Scope & Plan Intake",
        desc: "Our estimating desk logs your project location, square footage, and any attached drawings.",
      },
      {
        num: "02",
        title: "Pre-Construction Review",
        desc: "An estimator reviews site, structural, and shell requirements for DFW commercial delivery.",
      },
      {
        num: "03",
        title: "Direct Follow-Up & Bid Schedule",
        desc: "We align on bid dates, site walks, and proposal milestones directly with your team.",
      },
    ],
  },
  "contex-lease": {
    desk: "ConTex Development Partners Leasing",
    steps: [
      {
        num: "01",
        title: "Space Requirements Logged",
        desc: "Your square footage, clear-height, and move-in needs route straight to ConTex leasing.",
      },
      {
        num: "02",
        title: "Availability & Floor Plans",
        desc: "Receive current suite availability across Terrell Flex Space, ScaleUp Rockwall, and DFW parks.",
      },
      {
        num: "03",
        title: "Property Tour & Turnkey Build-Out",
        desc: "Walk the park and coordinate any office or warehouse finish-out with Gardner Construction.",
      },
    ],
  },
  "investor-dev": {
    desk: "Gardner × ConTex Development Leadership",
    steps: [
      {
        num: "01",
        title: "Project or Site Overview",
        desc: "Share your land parcel, build-to-suit requirement, or commercial development criteria.",
      },
      {
        num: "02",
        title: "Feasibility & Delivery Alignment",
        desc: "Leadership reviews ground-up construction feasibility alongside ConTex development strategy.",
      },
      {
        num: "03",
        title: "Executive Introduction",
        desc: "Schedule a direct working session with our Terrell office and development partners.",
      },
    ],
  },
};

export const CrossBrandIntake: React.FC<CrossBrandIntakeProps> = ({
  selectedTrack,
  onSelectTrack,
  selectedProjectId,
  onSelectProjectId,
  presetNonce,
}) => {
  const activeTrack =
    INTAKE_TRACKS.find((t) => t.id === selectedTrack) ?? INTAKE_TRACKS[0];
  const selectedProject = GARDNER_PROJECTS.find((p) => p.id === selectedProjectId);

  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [projectNotes, setProjectNotes] = useState("");
  const [smsConsent, setSmsConsent] = useState(false);

  const [planPackage, setPlanPackage] = useState<PlanPackageMetadata | null>(null);
  const [planPreviewUrl, setPlanPreviewUrl] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planBusy, setPlanBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitReceiptId, setSubmitReceiptId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [liveRelayStatus, setLiveRelayStatus] = useState<
    "checking" | "live" | "not_configured"
  >("checking");

  useEffect(() => {
    if (isStaticGithubPagesHost()) {
      setLiveRelayStatus("not_configured");
      return;
    }
    let cancelled = false;
    fetch("/api/intake", { method: "GET", headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean } | null) => {
        if (cancelled) return;
        setLiveRelayStatus(data?.configured ? "live" : "not_configured");
      })
      .catch(() => {
        if (!cancelled) setLiveRelayStatus("not_configured");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!presetNonce) return;
    const t = window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    }, 350);
    return () => window.clearTimeout(t);
  }, [presetNonce]);

  useEffect(() => {
    return () => {
      if (planPreviewUrl) URL.revokeObjectURL(planPreviewUrl);
    };
  }, [planPreviewUrl]);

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
    setPlanPreviewUrl(
      result.meta.preview_kind === "pdf-inline" ? URL.createObjectURL(f) : null
    );
    setPlanPackage(result.meta);
  };

  const ghlPayload = useMemo(
    () =>
      buildGhlPayload(activeTrack.id, {
        fullName,
        company,
        email,
        phone,
        projectFocus: selectedProject
          ? selectedProject.name + " (" + selectedProject.locationLabel + ")"
          : "Other / not project-specific",
        projectId: selectedProject?.id,
        notes: projectNotes,
        planFile: null,
        planPackage: activeTrack.id === "gc-bid" ? planPackage : null,
        smsConsent,
      }),
    [
      activeTrack,
      selectedProject,
      fullName,
      company,
      email,
      phone,
      planPackage,
      projectNotes,
      smsConsent,
    ]
  );

  // Keep dryRunGhlIntake & busEnvelope wired cleanly for relay / safe dry-run execution
  useMemo(() => dryRunGhlIntake(ghlPayload), [ghlPayload]);
  const busEnvelope = useMemo(() => buildBusLeadEnvelope(ghlPayload), [ghlPayload]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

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
          error?: string;
        };
        if (res.ok && data.ok && data.mode === "live") {
          setSubmitReceiptId(data.leadId ?? "GC-" + Date.now().toString(36).toUpperCase());
          setSubmittedAt(
            new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          );
          setSubmitting(false);
          return;
        }
        if (res.ok && data.mode === "not_configured") {
          setLiveRelayStatus("not_configured");
        } else if (!res.ok) {
          setSubmitError(data.error ?? "Unable to submit right now. Please call our Terrell office.");
          setSubmitting(false);
          return;
        }
      } catch {
        // Fall back cleanly to safe dry-run
      }
    }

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
        contexOsRollup: buildGardnerOsLeadRollup(
          {
            track: activeTrack.id,
            name: fullName,
            company,
            email,
            phone,
            projectId: selectedProjectId || undefined,
            projectName: selectedProject?.canonicalName,
            osProjectKey: selectedProject?.osProjectKey,
            notes: projectNotes,
            planPackage: plan,
          },
          GARDNER_PROJECTS
        ),
        ghlLocationId: busEnvelope.ghlLocationId,
        ownerEmail: busEnvelope.ownerEmail,
        routing,
        planPackage: plan,
        ghlContractPayload,
      },
    });
    setSubmitReceiptId(result.leadId || "GC-" + Date.now().toString(36).toUpperCase());
    setSubmittedAt(
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
    setSubmitting(false);
  };

  const trackMeta = TRACK_STEPS[activeTrack.id];
  const inputCls =
    "mt-1.5 w-full rounded-xl border border-white/[0.1] bg-obsidian/90 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-amberGlow/80 focus:ring-2 focus:ring-amberGlow/20";
  const labelCls =
    "block font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400";

  return (
    <section
      id="intake"
      className="border-t border-champagne/15 bg-obsidian py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Clean editorial heading */}
        <div className="max-w-3xl">
          <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-amberGlow">
            <span className="inline-block h-px w-6 bg-amberForge" />
            Pre-Construction &amp; Leasing Desk
          </p>
          <h2 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-alabaster sm:text-5xl">
            Start a Bid, Upload Plans, or Lease Space
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-steelText sm:text-base">
            Connect directly with Gardner Construction for commercial general contracting and
            pre-construction estimating, or with ConTex Development Partners for North Texas
            industrial and flex leasing.
          </p>
        </div>

        {/* 3 clean architectural mode selector cards */}
        <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-3">
          {INTAKE_TRACKS.map((track) => {
            const active = track.id === activeTrack.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  onSelectTrack(track.id);
                  setSubmittedAt(null);
                  setSubmitError(null);
                }}
                data-intake-track={track.id}
                aria-pressed={active}
                className={[
                  "group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 text-left transition",
                  active
                    ? "border-amberForge/80 bg-slateDeep shadow-lg shadow-amberForge/5"
                    : "border-white/[0.08] bg-slateDeep/40 hover:border-white/20 hover:bg-slateDeep/70",
                ].join(" ")}
              >
                <span
                  aria-hidden="true"
                  className={[
                    "absolute inset-x-0 top-0 h-[2px] transition",
                    active ? "bg-amberGlow" : "bg-transparent group-hover:bg-white/15",
                  ].join(" ")}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-amberGlow">
                    {track.destinationBrand}
                  </span>
                  {active && <CheckCircle2 className="h-4 w-4 text-amberGlow" />}
                </div>
                <div className="mt-2 font-display text-base font-bold text-white">
                  {track.label}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {track.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Main 12-col form + authoritative Direct Desk sidebar */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-white/[0.08] bg-slateDeep/65 p-6 sm:p-8 lg:col-span-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-5">
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  {activeTrack.label}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Routed directly to{" "}
                  <span className="font-medium text-slate-200">{trackMeta.desk}</span>
                </p>
              </div>
              {activeTrack.id === "contex-lease" && (
                <a
                  href={CONTEX_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amberForge/40 bg-amberForge/10 px-3 py-1.5 font-mono text-[11px] font-medium text-amberGlow transition hover:bg-amberForge/20"
                >
                  <span>Browse ConTex Listings</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls} htmlFor="intake-name">
                  Full Name *
                </label>
                <input
                  id="intake-name"
                  ref={nameInputRef}
                  name="fullName"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="intake-company">
                  Company / Firm
                </label>
                <input
                  id="intake-company"
                  name="company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company, developer, or brokerage"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="intake-email">
                  Work Email *
                </label>
                <input
                  id="intake-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="intake-phone">
                  Direct Phone
                </label>
                <input
                  id="intake-phone"
                  name="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(214) 555-0100"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="mt-4">
              <label className={labelCls} htmlFor="intake-project">
                Project or Property Reference
              </label>
              <select
                id="intake-project"
                name="projectId"
                value={selectedProjectId}
                onChange={(e) => onSelectProjectId(e.target.value)}
                className={inputCls}
              >
                <option value="">General commercial inquiry / new ground-up site</option>
                {GARDNER_PROJECTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.locationLabel}
                  </option>
                ))}
              </select>
            </div>

            {activeTrack.id === "gc-bid" && (
              <div className="mt-4">
                <label className={labelCls} htmlFor="intake-plan-file">
                  Plan Set / Bid Package (PDF, DWG, RVT, or ZIP · up to{" "}
                  {formatBytes(PLAN_MAX_BYTES)})
                </label>
                <div className="mt-1.5 rounded-xl border border-dashed border-white/15 bg-obsidian/70 p-4 transition hover:border-amberGlow/50">
                  <input
                    id="intake-plan-file"
                    ref={fileInputRef}
                    type="file"
                    accept={PLAN_ALLOWED_EXTENSIONS.map((e) => "." + e).join(",")}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  {!planPackage ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 text-xs text-slate-300">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amberForge/15 text-amberGlow">
                          <FileUp className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-medium text-white">
                            {planBusy
                              ? "Inspecting plan file…"
                              : "Attach architectural or civil plans"}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Optional — PDF, DWG, RVT, or ZIP package
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white transition hover:border-amberGlow/60 hover:text-amberGlow"
                      >
                        Choose File
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 text-xs">
                        <FileCheck2 className="h-5 w-5 text-emerald-400" />
                        <div>
                          <div className="font-medium text-white">{planPackage.file_name}</div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {formatBytes(planPackage.size_bytes)} ·{" "}
                            {planPackage.extension.toUpperCase()}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearPlan}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-300 hover:border-white/25 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  )}
                  {planError && (
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-400">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{planError}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="mt-4">
              <label className={labelCls} htmlFor="intake-notes">
                Scope, Square Footage &amp; Timeline
              </label>
              <textarea
                id="intake-notes"
                name="notes"
                rows={4}
                value={projectNotes}
                onChange={(e) => setProjectNotes(e.target.value)}
                placeholder={
                  activeTrack.id === "gc-bid"
                    ? "Describe building type, approximate square footage, city/site status, and target start date..."
                    : activeTrack.id === "contex-lease"
                    ? "Desired square footage, grade-level/dock requirements, office finish-out, and target move-in..."
                    : "Share site location, development criteria, or partnership goals..."
                }
                className={inputCls}
              />
            </div>

            <label className="mt-4 flex items-start gap-2.5 text-xs leading-relaxed text-slate-400">
              <input
                type="checkbox"
                checked={smsConsent}
                onChange={(e) => setSmsConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-amberForge"
              />
              <span>
                I agree to receive text message updates regarding this inquiry. Message and data
                rates may apply. Consent is optional.
              </span>
            </label>

            {submitError && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{submitError}</span>
              </div>
            )}

            {submittedAt && (
              <div
                data-testid="intake-confirmation"
                className="mt-5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs text-emerald-100"
              >
                <div className="flex items-center gap-2 font-display text-sm font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Inquiry Logged — {trackMeta.desk}</span>
                </div>
                <p className="mt-1.5 leading-relaxed text-emerald-100/90">
                  Received at {submittedAt}
                  {submitReceiptId ? ` · Ref ${submitReceiptId}` : ""}. For immediate
                  pre-construction or leasing assistance, call our Terrell office at{" "}
                  <a href={COMPANY.phoneHref} className="font-semibold underline">
                    {COMPANY.phone}
                  </a>
                  .
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <button
                type="submit"
                data-testid="intake-submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-amberForge px-6 py-3.5 text-sm font-semibold text-obsidian shadow-lg shadow-amberForge/15 transition hover:bg-amberGlow disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                <span>
                  {submitting
                    ? "Submitting…"
                    : activeTrack.id === "gc-bid"
                    ? "Submit Bid Request"
                    : activeTrack.id === "contex-lease"
                    ? "Submit Leasing Inquiry"
                    : "Connect with Leadership"}
                </span>
              </button>
              <span className="font-mono text-[11px] text-slate-500">
                Direct desk · No third-party lead brokers
              </span>
            </div>
          </form>

          {/* Right Sidebar: Process & Direct Terrell HQ */}
          <aside className="flex flex-col gap-5 lg:col-span-4">
            <div className="rounded-2xl border border-white/[0.08] bg-slateDeep/65 p-6">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-amberGlow">
                What Happens Next
              </p>
              <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                {trackMeta.desk}
              </h3>

              <ol className="mt-5 space-y-4">
                {trackMeta.steps.map((s) => (
                  <li key={s.num} className="flex items-start gap-3.5">
                    <span className="mt-0.5 font-mono text-xs font-semibold text-amberGlow">
                      {s.num}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-white">{s.title}</div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                        {s.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-slateDeep/65 p-6">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                Direct Office
              </p>
              <div className="mt-2 font-display text-base font-bold text-white">
                Gardner Construction · Terrell HQ
              </div>
              <ul className="mt-4 space-y-3 text-xs text-slate-300">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amberGlow" />
                  <span>{COMPANY.address}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-amberGlow" />
                  <a href={COMPANY.phoneHref} className="font-medium text-white hover:text-amberGlow">
                    {COMPANY.phone}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-amberGlow" />
                  <a href={"mailto:" + COMPANY.email} className="hover:text-white">
                    {COMPANY.email}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-amberGlow" />
                  <span>{COMPANY.hours}</span>
                </li>
              </ul>

              <a
                href={CONTEX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex items-center justify-between rounded-xl border border-amberForge/30 bg-obsidian/70 px-4 py-3 text-xs font-medium text-slate-200 transition hover:border-amberGlow/70 hover:text-white"
              >
                <span>ConTex Development Partners</span>
                <ArrowUpRight className="h-4 w-4 text-amberGlow" />
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
