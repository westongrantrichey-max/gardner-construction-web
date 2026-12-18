/**
 * GoHighLevel (GHL) "<30s" click-to-CRM intake contract for the Gardner Construction site.
 *
 * LOCAL DRY-RUN ONLY. Nothing in this module performs a network request. It builds the exact
 * payload a server-side relay would post to a GoHighLevel inbound webhook, plus the planned
 * automation steps (contact upsert, speed-to-lead SMS/email, calendar booking link) so the
 * routing can be reviewed before anything is wired up.
 *
 * Production wiring (after Weston approves):
 *   browser form  ->  POST /api/intake  (Azure Static Web Apps managed function, server-side)
 *                 ->  GoHighLevel inbound webhook URL read from env GHL_WEBHOOK_URL (never shipped to the browser)
 *                 ->  GHL workflow: tag by source_site + inquiry_type, notify owner, send SMS/email, offer calendar.
 *
 * Owner / routing config: info@xclusivproductions.com
 */

import type { IntakeTrackId } from "../data/projects";
import type { PlanPackageMetadata } from "./planPackage";

export const GHL_CONFIG = {
  provider: "GoHighLevel",
  ownerEmail: "info@xclusivproductions.com",
  /** Server-side only. The browser never receives this value. */
  webhookEnvVar: "GHL_WEBHOOK_URL",
  /** Where the browser posts in production. Not called in this local preview. */
  relayEndpoint: "/api/intake",
  sourceSite: "gardner-construction",
  slaTargetSeconds: 30,
  mode: "LOCAL_DRY_RUN",
} as const;

export type SourceSite = "gardner-construction" | "contex-development";
export type InquiryType = "construction_bid" | "leasing" | "investor_development";

export const TRACK_TO_INQUIRY: Record<IntakeTrackId, InquiryType> = {
  "gc-bid": "construction_bid",
  "contex-lease": "leasing",
  "investor-dev": "investor_development",
};

export interface IntakeFormValues {
  fullName: string;
  company: string;
  email: string;
  phone: string;
  projectFocus: string;
  projectId?: string;
  notes: string;
  planFile?: { fileName: string; sizeKb: number; mimeType: string } | null;
  /** Structured plan-package metadata from inspectPlanFile() (local only, file itself is not uploaded). */
  planPackage?: PlanPackageMetadata | null;
  smsConsent: boolean;
}

export interface GhlInboundPayload {
  source_site: SourceSite;
  inquiry_type: InquiryType;
  direction: "gardner_direct" | "gardner_to_contex" | "contex_to_gardner";
  pipeline: string;
  tags: string[];
  contact: {
    first_name: string;
    last_name: string;
    full_name: string;
    company_name: string;
    email: string;
    phone: string;
  };
  custom_fields: {
    project_focus: string;
    project_id: string;
    inquiry_notes: string;
    plan_file_name: string;
    plan_file_size_kb: number | null;
    plan_package: PlanPackageMetadata | null;
    submitted_from_url: string;
  };
  consent: { sms_opt_in: boolean };
  routing: {
    owner_email: string;
    assigned_queue: string;
    sla_target_seconds: number;
  };
  submitted_at: string;
}

const QUEUES: Record<InquiryType, { pipeline: string; queue: string; ownerTag: string }> = {
  construction_bid: { pipeline: "Gardner – GC Bids", queue: "gardner-precon-estimating", ownerTag: "brand:gardner" },
  leasing: { pipeline: "ConTex – Leasing", queue: "contex-leasing-speed-to-lead", ownerTag: "brand:contex" },
  investor_development: { pipeline: "ConTex × Gardner – Development", queue: "executive-development-desk", ownerTag: "brand:shared" },
};

export function buildGhlPayload(
  track: IntakeTrackId,
  values: IntakeFormValues,
  sourceSite: SourceSite = "gardner-construction",
  now: Date = new Date()
): GhlInboundPayload {
  const inquiry = TRACK_TO_INQUIRY[track];
  const parts = values.fullName.trim().split(/\s+/).filter(Boolean);
  const q = QUEUES[inquiry];
  const direction: GhlInboundPayload["direction"] =
    inquiry === "leasing" && sourceSite === "gardner-construction"
      ? "gardner_to_contex"
      : inquiry === "construction_bid" && sourceSite === "contex-development"
      ? "contex_to_gardner"
      : "gardner_direct";
  return {
    source_site: sourceSite,
    inquiry_type: inquiry,
    direction,
    pipeline: q.pipeline,
    tags: [
      "source:" + sourceSite,
      "inquiry:" + inquiry,
      q.ownerTag,
      "sla:30s",
    ],
    contact: {
      first_name: parts[0] ?? "",
      last_name: parts.slice(1).join(" "),
      full_name: values.fullName.trim(),
      company_name: values.company.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
    },
    custom_fields: {
      project_focus: values.projectFocus,
      project_id: values.projectId ?? "",
      inquiry_notes: values.notes,
      plan_file_name: values.planFile?.fileName ?? values.planPackage?.file_name ?? "",
      plan_file_size_kb: values.planFile?.sizeKb ?? values.planPackage?.size_kb ?? null,
      plan_package: values.planPackage ?? null,
      submitted_from_url: typeof window !== "undefined" ? window.location.href : "",
    },
    consent: { sms_opt_in: values.smsConsent && Boolean(values.phone.trim()) },
    routing: {
      owner_email: GHL_CONFIG.ownerEmail,
      assigned_queue: q.queue,
      sla_target_seconds: GHL_CONFIG.slaTargetSeconds,
    },
    submitted_at: now.toISOString(),
  };
}

export interface DryRunStep {
  step: number;
  system: "Browser" | "Azure relay (/api/intake)" | "GoHighLevel";
  action: string;
  targetSeconds: string;
  status: "simulated" | "planned-not-executed";
}

export interface DryRunResult {
  mode: "LOCAL_DRY_RUN_NO_TRANSMISSION";
  transmitted: false;
  webhookEnvVar: string;
  webhookConfigured: boolean;
  payload: GhlInboundPayload;
  steps: DryRunStep[];
}

/** Builds the review preview. Never calls fetch, never sends SMS/email. */
export function dryRunGhlIntake(payload: GhlInboundPayload): DryRunResult {
  const sms = payload.consent.sms_opt_in;
  return {
    mode: "LOCAL_DRY_RUN_NO_TRANSMISSION",
    transmitted: false,
    webhookEnvVar: GHL_CONFIG.webhookEnvVar,
    webhookConfigured: false,
    payload,
    steps: [
      { step: 1, system: "Browser", action: "Validate required fields and build payload tagged source_site=" + payload.source_site, targetSeconds: "0s", status: "simulated" },
      { step: 2, system: "Azure relay (/api/intake)", action: "Server-side POST to GoHighLevel inbound webhook from env " + GHL_CONFIG.webhookEnvVar, targetSeconds: "< 2s", status: "planned-not-executed" },
      { step: 3, system: "GoHighLevel", action: "Upsert contact, apply tags [" + payload.tags.join(", ") + "], add to pipeline \"" + payload.pipeline + "\"", targetSeconds: "< 5s", status: "planned-not-executed" },
      { step: 4, system: "GoHighLevel", action: "Notify owner " + GHL_CONFIG.ownerEmail + " and route to queue " + payload.routing.assigned_queue, targetSeconds: "< 10s", status: "planned-not-executed" },
      { step: 5, system: "GoHighLevel", action: sms ? "Speed-to-lead SMS + email acknowledgment to the lead" : "Email acknowledgment to the lead (no SMS: opt-in not given)", targetSeconds: "< 30s", status: "planned-not-executed" },
      { step: 6, system: "GoHighLevel", action: payload.inquiry_type === "leasing" ? "Send ConTex tour / calendar booking link" : payload.inquiry_type === "construction_bid" ? "Send Gardner pre-construction call booking link" : "Send development team calendar booking link", targetSeconds: "< 30s", status: "planned-not-executed" },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Shared integration bus (dry-run) envelope + two-way ConTex sharing   */
/* ------------------------------------------------------------------ */

export const BUS_ROUTING = {
  busLeadEndpoint: "http://127.0.0.1:4195/api/bus/leads",
  /** Bus enum value required by POST /api/bus/leads (contex-web | gardner-web). */
  busSourceSite: "gardner-web",
  /** Canonical cross-site tag used by the GHL contract. */
  sourceSite: "gardner-construction",
  ghlLocationId: "K5Jh1AEQhPQAP4LANfZh",
  ghlLocationName: "xclusiv",
  ownerEmail: "info@xclusivproductions.com",
  contexWebsiteBotId: "00384fe3-a30f-4702-9ec2-044599b3a040",
  gardnerWebsiteBotId: "gardner-web",
  mode: "dry_run",
} as const;

export interface LeadSharingMetadata {
  two_way: true;
  primary_owner_bot: string;
  shared_with_bots: string[];
  shared_with_sites: SourceSite[];
  share_reason: string;
}

export function leadSharingFor(inquiry: InquiryType): LeadSharingMetadata {
  if (inquiry === "construction_bid") {
    return {
      two_way: true,
      primary_owner_bot: BUS_ROUTING.gardnerWebsiteBotId,
      shared_with_bots: [BUS_ROUTING.gardnerWebsiteBotId],
      shared_with_sites: ["gardner-construction"],
      share_reason: "GC bid / plan submission routes to Gardner pre-construction estimating.",
    };
  }
  return {
    two_way: true,
    primary_owner_bot: BUS_ROUTING.contexWebsiteBotId,
    shared_with_bots: [BUS_ROUTING.contexWebsiteBotId, BUS_ROUTING.gardnerWebsiteBotId],
    shared_with_sites: ["contex-development", "gardner-construction"],
    share_reason:
      inquiry === "leasing"
        ? "Leasing inquiry captured on the Gardner site is shared with the ConTex Website Bot leasing queue."
        : "Investor / development inquiry is shared between ConTex and Gardner leadership.",
  };
}

export interface BusLeadEnvelope {
  sourceSite: "gardner-web";
  source_site: "gardner-construction";
  leadType: InquiryType;
  market: string;
  contactName: string;
  phone?: string;
  email?: string;
  projectOrSpaceId: string;
  triggerSms: boolean;
  triggerCalendar: boolean;
  mode: "dry_run";
  ghlLocationId: string;
  ownerEmail: string;
  routing: LeadSharingMetadata;
  planPackage: PlanPackageMetadata | null;
  ghlContractPayload: GhlInboundPayload;
}

/** Builds the exact body posted (dry_run only) to the shared bus. */
export function buildBusLeadEnvelope(payload: GhlInboundPayload, market = "Dallas-Fort Worth"): BusLeadEnvelope {
  return {
    sourceSite: BUS_ROUTING.busSourceSite,
    source_site: BUS_ROUTING.sourceSite,
    leadType: payload.inquiry_type,
    market,
    contactName: payload.contact.full_name,
    phone: payload.contact.phone || undefined,
    email: payload.contact.email || undefined,
    projectOrSpaceId: payload.custom_fields.project_id || "general-inquiry",
    triggerSms: payload.consent.sms_opt_in,
    triggerCalendar: true,
    mode: "dry_run",
    ghlLocationId: BUS_ROUTING.ghlLocationId,
    ownerEmail: BUS_ROUTING.ownerEmail,
    routing: leadSharingFor(payload.inquiry_type),
    planPackage: payload.custom_fields.plan_package ?? null,
    ghlContractPayload: payload,
  };
}
