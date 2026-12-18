import crypto from "crypto";
import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from "@azure/functions";
import { isAllowedWebhookUrl } from "../lib/oauthCrypto";

const VALID_TRACKS = new Map<string, "construction_bid" | "leasing" | "investor_development">([
  ["gc-bid", "construction_bid"],
  ["contex-lease", "leasing"],
  ["investor-dev", "investor_development"],
  ["construction_bid", "construction_bid"],
  ["leasing", "leasing"],
  ["investor_development", "investor_development"],
]);

const VALID_SOURCE_SITES = new Set(["gardner-construction", "contex-development"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface IncomingContact {
  first_name?: string;
  last_name?: string;
  full_name?: string;
  company_name?: string;
  email?: string;
  phone?: string;
}

interface IncomingBody {
  source_site?: string;
  track?: string;
  inquiry_type?: string;
  direction?: string;
  pipeline?: string;
  tags?: string[];
  contact?: IncomingContact;
  fullName?: string;
  email?: string;
  phone?: string;
  company?: string;
  custom_fields?: {
    project_focus?: string;
    project_id?: string;
    inquiry_notes?: string;
    plan_file_name?: string;
    plan_file_size_kb?: number | null;
    plan_package?: Record<string, unknown> | null;
    submitted_from_url?: string;
  };
  consent?: {
    sms_opt_in?: boolean;
  };
  routing?: {
    owner_email?: string;
    assigned_queue?: string;
    sla_target_seconds?: number;
  };
  submitted_at?: string;
}

export async function intakeHandler(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  let body: IncomingBody;
  try {
    body = (await request.json()) as IncomingBody;
  } catch {
    return {
      status: 400,
      headers: { "Cache-Control": "no-store" },
      jsonBody: { ok: false, error: "Invalid JSON request body" },
    };
  }

  if (!body || typeof body !== "object") {
    return {
      status: 400,
      headers: { "Cache-Control": "no-store" },
      jsonBody: { ok: false, error: "Request body must be a JSON object" },
    };
  }

  const errors: string[] = [];

  const rawInquiry = body.inquiry_type ?? body.track ?? "";
  const inquiryType = VALID_TRACKS.get(String(rawInquiry).trim());
  if (!inquiryType) {
    errors.push("inquiry_type or track must be one of gc-bid, contex-lease, investor-dev, construction_bid, leasing, investor_development");
  }

  const sourceSite = String(body.source_site ?? "gardner-construction").trim();
  if (!VALID_SOURCE_SITES.has(sourceSite)) {
    errors.push("source_site must be 'gardner-construction' or 'contex-development'");
  }

  const fullName = String(body.contact?.full_name ?? body.fullName ?? "").trim();
  const email = String(body.contact?.email ?? body.email ?? "").trim();
  const phone = String(body.contact?.phone ?? body.phone ?? "").trim();
  const companyName = String(body.contact?.company_name ?? body.company ?? "").trim();

  if (!fullName || fullName.length < 2) {
    errors.push("contact.full_name is required");
  }
  if (!email || !EMAIL_RE.test(email)) {
    errors.push("A valid contact.email is required");
  }

  if (errors.length > 0) {
    return {
      status: 400,
      headers: { "Cache-Control": "no-store" },
      jsonBody: { ok: false, error: "Validation failed", details: errors },
    };
  }

  const nameParts = fullName.split(/\s+/).filter(Boolean);
  const ownerEmail = String(body.routing?.owner_email ?? "info@xclusivproductions.com").trim() || "info@xclusivproductions.com";
  const leadId = "xvos-" + crypto.randomBytes(6).toString("hex");

  const normalizedPayload = {
    lead_id: leadId,
    source_site: sourceSite,
    inquiry_type: inquiryType,
    direction:
      body.direction ??
      (inquiryType === "leasing" && sourceSite === "gardner-construction"
        ? "gardner_to_contex"
        : "gardner_direct"),
    pipeline:
      body.pipeline ??
      (inquiryType === "construction_bid"
        ? "Gardner – GC Bids"
        : inquiryType === "leasing"
        ? "ConTex – Leasing"
        : "ConTex × Gardner – Development"),
    tags: Array.isArray(body.tags) && body.tags.length > 0
      ? body.tags.map(String)
      : [`source:${sourceSite}`, `inquiry:${inquiryType}`, "sla:30s"],
    contact: {
      first_name: body.contact?.first_name ?? nameParts[0] ?? "",
      last_name: body.contact?.last_name ?? nameParts.slice(1).join(" "),
      full_name: fullName,
      company_name: companyName,
      email,
      phone,
    },
    custom_fields: {
      project_focus: body.custom_fields?.project_focus ?? "",
      project_id: body.custom_fields?.project_id ?? "",
      inquiry_notes: body.custom_fields?.inquiry_notes ?? "",
      plan_file_name: body.custom_fields?.plan_file_name ?? "",
      plan_file_size_kb: body.custom_fields?.plan_file_size_kb ?? null,
      plan_package: body.custom_fields?.plan_package ?? null,
      submitted_from_url: body.custom_fields?.submitted_from_url ?? "",
    },
    consent: {
      sms_opt_in: Boolean(body.consent?.sms_opt_in && phone),
    },
    routing: {
      owner_email: ownerEmail,
      assigned_queue:
        body.routing?.assigned_queue ??
        (inquiryType === "construction_bid"
          ? "gardner-precon-estimating"
          : inquiryType === "leasing"
          ? "contex-leasing-speed-to-lead"
          : "executive-development-desk"),
      sla_target_seconds: body.routing?.sla_target_seconds ?? 30,
    },
    submitted_at: body.submitted_at ?? new Date().toISOString(),
  };

  const webhookUrl = process.env.GHL_WEBHOOK_URL?.trim() ?? "";
  if (!webhookUrl) {
    return {
      status: 200,
      headers: { "Cache-Control": "no-store" },
      jsonBody: {
        ok: true,
        mode: "not_configured",
        leadId,
        message: "GHL_WEBHOOK_URL is not set on this host yet",
        payloadPreview: normalizedPayload,
      },
    };
  }

  if (!isAllowedWebhookUrl(webhookUrl)) {
    context.warn("GHL_WEBHOOK_URL is set but does not use https://");
    return {
      status: 500,
      headers: { "Cache-Control": "no-store" },
      jsonBody: {
        ok: false,
        mode: "misconfigured",
        error: "GHL_WEBHOOK_URL must be a valid https:// URL",
      },
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const upstream = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-XVOS-Source-Site": sourceSite,
        "X-XVOS-Lead-Id": leadId,
      },
      body: JSON.stringify(normalizedPayload),
      signal: controller.signal,
    });

    if (!upstream.ok) {
      context.warn(`GoHighLevel webhook returned HTTP ${upstream.status}`);
      return {
        status: 502,
        headers: { "Cache-Control": "no-store" },
        jsonBody: {
          ok: false,
          mode: "live",
          status: upstream.status,
          leadId,
          error: `Upstream GoHighLevel webhook returned HTTP ${upstream.status}`,
        },
      };
    }

    return {
      status: 200,
      headers: { "Cache-Control": "no-store" },
      jsonBody: {
        ok: true,
        mode: "live",
        status: upstream.status,
        leadId,
      },
    };
  } catch (err) {
    context.error("Failed forwarding lead to GHL_WEBHOOK_URL", err);
    return {
      status: 502,
      headers: { "Cache-Control": "no-store" },
      jsonBody: {
        ok: false,
        mode: "live",
        leadId,
        error: "Failed to reach upstream GoHighLevel webhook",
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

app.http("intake", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "intake",
  handler: intakeHandler,
});
