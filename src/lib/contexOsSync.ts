import type { GardnerProject, IntakeTrackId } from "../data/projects";
import type { PlanPackageMetadata } from "./planPackage";

/** Canonical Base44 App ID for Bart's ConTex OS executive rollup. */
export const CONTEX_OS_APP_ID = "6a2b6909418f51513e3c58c6" as const;

/** Public ConTex Development Partners sister site. */
export const CONTEX_SISTER_SITE_URL =
  "https://captured-contexdevelopmentcom-3e3c58c6.base44.app/" as const;

export const GARDNER_COMPANY_SLUG = "gardner-construction" as const;

export interface GardnerOsProjectRollupRecord {
  osProjectKey: string;
  projectId: string;
  canonicalName: string;
  aliases: string[];
  company: typeof GARDNER_COMPANY_SLUG;
  location: string;
  city: string;
  address: string | null;
  category: GardnerProject["category"];
  statusLabel: string;
  sqft: number | null;
  photoPath: string;
  sourceUrl: string;
  contexLeaseUrl: string;
}

export interface GardnerOsProjectRollupEnvelope {
  schemaVersion: "gardner-contex-os-rollup/v1";
  targetAppId: typeof CONTEX_OS_APP_ID;
  company: typeof GARDNER_COMPANY_SLUG;
  generatedAt: string;
  projectCount: number;
  projects: GardnerOsProjectRollupRecord[];
}

export interface GardnerOsLeadRollupInput {
  track: IntakeTrackId;
  name: string;
  company?: string;
  email: string;
  phone?: string;
  projectId?: string;
  projectName?: string;
  osProjectKey?: string;
  sqftRange?: string;
  timeline?: string;
  notes?: string;
  planPackage?: PlanPackageMetadata | null;
  sourcePath?: string;
}

export interface GardnerOsLeadRollupEnvelope {
  schemaVersion: "gardner-contex-os-lead/v1";
  targetAppId: typeof CONTEX_OS_APP_ID;
  company: typeof GARDNER_COMPANY_SLUG;
  submittedAt: string;
  routing: {
    track: IntakeTrackId;
    destinationDesk:
      | "gardner-precon-estimating"
      | "contex-leasing-speed-to-lead"
      | "executive-development-desk";
    contexSisterUrl: string;
  };
  projectRef: {
    osProjectKey: string | null;
    canonicalName: string | null;
  };
  contact: {
    name: string;
    company: string | null;
    email: string;
    phone: string | null;
  };
  opportunity: {
    sqftRange: string | null;
    timeline: string | null;
    notes: string | null;
    hasPlanPackage: boolean;
    planFileName: string | null;
    planFileBytes: number | null;
  };
  sourcePath: string;
}

/**
 * Resolve a published Gardner project by id, osProjectKey, canonicalName, or alias.
 */
export function resolveGardnerProject(
  projectIdOrName: string | undefined,
  projects: GardnerProject[]
): GardnerProject | null {
  if (!projectIdOrName) return null;
  const needle = projectIdOrName.trim().toLowerCase();
  if (!needle) return null;
  return (
    projects.find(
      (p) =>
        p.id.toLowerCase() === needle ||
        p.osProjectKey.toLowerCase() === needle ||
        p.canonicalName.toLowerCase() === needle ||
        p.name.toLowerCase() === needle ||
        (p.aliases ?? []).some((alias) => alias.toLowerCase() === needle)
    ) ?? null
  );
}

/**
 * Maps all published Gardner Construction projects into the canonical ConTex OS
 * (6a2b6909418f51513e3c58c6) executive rollup schema.
 */
export function buildGardnerOsProjectRollup(
  projects: GardnerProject[]
): GardnerOsProjectRollupEnvelope {
  const mapped: GardnerOsProjectRollupRecord[] = projects.map((project) => ({
    osProjectKey: project.osProjectKey,
    projectId: project.id,
    canonicalName: project.canonicalName,
    aliases: project.aliases ?? [],
    company: GARDNER_COMPANY_SLUG,
    location: project.locationLabel,
    city: project.city,
    address: project.addressPublished ?? null,
    category: project.category,
    statusLabel: project.statusLabel,
    sqft: project.sqftPublished ?? null,
    photoPath: project.image,
    sourceUrl: project.sourceUrl,
    contexLeaseUrl: `${CONTEX_SISTER_SITE_URL}?source=gardner&project=${encodeURIComponent(
      project.osProjectKey
    )}`,
  }));

  return {
    schemaVersion: "gardner-contex-os-rollup/v1",
    targetAppId: CONTEX_OS_APP_ID,
    company: GARDNER_COMPANY_SLUG,
    generatedAt: new Date().toISOString(),
    projectCount: mapped.length,
    projects: mapped,
  };
}

/**
 * Wraps bid, plan-upload, and leasing intake submissions into the canonical
 * ConTex OS (6a2b6909418f51513e3c58c6) executive lead rollup envelope.
 */
export function buildGardnerOsLeadRollup(
  payload: GardnerOsLeadRollupInput,
  projects: GardnerProject[] = []
): GardnerOsLeadRollupEnvelope {
  const matched =
    resolveGardnerProject(payload.osProjectKey || payload.projectId || payload.projectName, projects);

  const destinationDesk =
    payload.track === "contex-lease"
      ? "contex-leasing-speed-to-lead"
      : payload.track === "investor-dev"
        ? "executive-development-desk"
        : "gardner-precon-estimating";

  return {
    schemaVersion: "gardner-contex-os-lead/v1",
    targetAppId: CONTEX_OS_APP_ID,
    company: GARDNER_COMPANY_SLUG,
    submittedAt: new Date().toISOString(),
    routing: {
      track: payload.track,
      destinationDesk,
      contexSisterUrl: CONTEX_SISTER_SITE_URL,
    },
    projectRef: {
      osProjectKey: matched?.osProjectKey ?? payload.osProjectKey ?? null,
      canonicalName: matched?.canonicalName ?? payload.projectName ?? null,
    },
    contact: {
      name: payload.name.trim(),
      company: payload.company?.trim() || null,
      email: payload.email.trim(),
      phone: payload.phone?.trim() || null,
    },
    opportunity: {
      sqftRange: payload.sqftRange?.trim() || null,
      timeline: payload.timeline?.trim() || null,
      notes: payload.notes?.trim() || null,
      hasPlanPackage: Boolean(payload.planPackage),
      planFileName: payload.planPackage?.file_name ?? null,
      planFileBytes: payload.planPackage?.size_bytes ?? null,
    },
    sourcePath:
      payload.sourcePath ||
      (typeof window !== "undefined" ? window.location.pathname : "/"),
  };
}
