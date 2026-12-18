import assert from "node:assert/strict";
import http from "node:http";
import { HttpRequest, InvocationContext } from "@azure/functions";

// Import compiled Azure Functions handlers
import { oauthStatusHandler } from "./dist/src/functions/oauthStatus.js";
import { quickbooksStartHandler, quickbooksCallbackHandler } from "./dist/src/functions/oauthQuickbooks.js";
import { microsoftStartHandler } from "./dist/src/functions/oauthMicrosoft.js";
import { onedriveStartHandler } from "./dist/src/functions/oauthOnedrive.js";
import { intakeHandler } from "./dist/src/functions/intake.js";
import { oauthDisconnectHandler } from "./dist/src/functions/oauthDisconnect.js";
import { buildSessionCookie } from "./dist/src/lib/oauthCrypto.js";

const ctx = new InvocationContext({ functionName: "verify" });

function makeReq(opts) {
  return new HttpRequest({
    method: opts.method ?? "GET",
    url: opts.url ?? "https://gardner-xvos.azurestaticapps.net/api/test",
    headers: opts.headers ?? { host: "gardner-xvos.azurestaticapps.net", "x-forwarded-proto": "https" },
    body: opts.body ? { string: JSON.stringify(opts.body) } : undefined,
  });
}

function clearEnv() {
  for (const k of [
    "GHL_WEBHOOK_URL",
    "XVOS_SESSION_SECRET",
    "QBO_CLIENT_ID",
    "QBO_CLIENT_SECRET",
    "QBO_ENVIRONMENT",
    "MS_TENANT_ID",
    "MS_CLIENT_ID",
    "MS_CLIENT_SECRET",
    "XVOS_ALLOW_LOCAL_WEBHOOK_FOR_TEST",
  ]) {
    delete process.env[k];
  }
}

const results = [];
async function test(name, fn) {
  await fn();
  results.push("PASS: " + name);
}

clearEnv();

await test("GET /api/oauth/status (unconfigured)", async () => {
  const res = await oauthStatusHandler(makeReq({ url: "https://gardner-xvos.azurestaticapps.net/api/oauth/status" }));
  assert.equal(res.status, 200);
  const body = res.jsonBody;
  assert.equal(body.ok, true);
  assert.equal(body.providers.quickbooks.configured, false);
  assert.equal(body.providers.onedrive.configured, false);
  assert.equal(body.providers.microsoft.configured, false);
  assert.equal(body.providers["ghl-contex"].configured, false);
  assert.deepEqual(body.providers.quickbooks.missingEnvVars, ["QBO_CLIENT_ID", "QBO_CLIENT_SECRET"]);
  assert.deepEqual(body.providers.microsoft.missingEnvVars, ["MS_CLIENT_ID", "MS_CLIENT_SECRET"]);
  assert.deepEqual(body.providers["ghl-contex"].missingEnvVars, ["GHL_WEBHOOK_URL"]);
});

await test("GET /api/oauth/quickbooks/start (unconfigured -> clean redirect)", async () => {
  const res = await quickbooksStartHandler(makeReq({ url: "https://gardner-xvos.azurestaticapps.net/api/oauth/quickbooks/start" }));
  assert.equal(res.status, 302);
  assert.equal(res.headers.Location, "/#xvos-connect?oauth_error=quickbooks_not_configured");
});

await test("GET /api/oauth/microsoft/start (unconfigured -> clean redirect)", async () => {
  const res = await microsoftStartHandler(makeReq({ url: "https://gardner-xvos.azurestaticapps.net/api/oauth/microsoft/start" }));
  assert.equal(res.status, 302);
  assert.equal(res.headers.Location, "/#xvos-connect?oauth_error=microsoft_not_configured");
});

await test("GET /api/oauth/onedrive/start (unconfigured -> clean redirect)", async () => {
  const res = await onedriveStartHandler(makeReq({ url: "https://gardner-xvos.azurestaticapps.net/api/oauth/onedrive/start" }));
  assert.equal(res.status, 302);
  assert.equal(res.headers.Location, "/#xvos-connect?oauth_error=onedrive_not_configured");
});

// Configure test env vars
process.env.XVOS_SESSION_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef";
process.env.QBO_CLIENT_ID = "test-qbo-client-id";
process.env.QBO_CLIENT_SECRET = "test-qbo-client-secret";
process.env.QBO_ENVIRONMENT = "sandbox";
process.env.MS_TENANT_ID = "contoso-tenant-id";
process.env.MS_CLIENT_ID = "test-ms-client-id";
process.env.MS_CLIENT_SECRET = "test-ms-client-secret";

await test("GET /api/oauth/status (configured + connected session cookie)", async () => {
  const connCookie = buildSessionCookie(
    "quickbooks",
    {
      provider: "quickbooks",
      connectedAt: "2026-12-18T19:00:00.000Z",
      accountLabel: "QuickBooks (sandbox) · Realm 123456789",
      realmId: "123456789",
      scopes: ["com.intuit.quickbooks.accounting"],
    },
    true
  );
  const cookiePair = connCookie.split(";")[0];
  const res = await oauthStatusHandler(
    makeReq({
      url: "https://gardner-xvos.azurestaticapps.net/api/oauth/status",
      headers: {
        host: "gardner-xvos.azurestaticapps.net",
        "x-forwarded-proto": "https",
        cookie: cookiePair,
      },
    })
  );
  assert.equal(res.status, 200);
  const body = res.jsonBody;
  assert.equal(body.providers.quickbooks.configured, true);
  assert.equal(body.providers.quickbooks.connected, true);
  assert.equal(body.providers.quickbooks.realmId, "123456789");
  assert.equal(body.providers.microsoft.configured, true);
  assert.equal(body.providers.onedrive.configured, true);
  // Ensure no secret values ever appear in serialized JSON
  const serialized = JSON.stringify(body);
  assert.equal(serialized.includes("test-qbo-client-secret"), false);
  assert.equal(serialized.includes("test-ms-client-secret"), false);
});

await test("GET /api/oauth/quickbooks/start (configured -> 302 to Intuit + HttpOnly state cookie)", async () => {
  const res = await quickbooksStartHandler(makeReq({ url: "https://gardner-xvos.azurestaticapps.net/api/oauth/quickbooks/start" }));
  assert.equal(res.status, 302);
  const loc = new URL(res.headers.Location);
  assert.equal(loc.origin + loc.pathname, "https://appcenter.intuit.com/connect/oauth2");
  assert.equal(loc.searchParams.get("client_id"), "test-qbo-client-id");
  assert.equal(loc.searchParams.get("scope"), "com.intuit.quickbooks.accounting");
  assert.equal(loc.searchParams.get("redirect_uri"), "https://gardner-xvos.azurestaticapps.net/api/oauth/quickbooks/callback");
  assert.ok((loc.searchParams.get("state") ?? "").length >= 20);
  assert.equal(res.cookies?.length, 1);
  assert.equal(res.cookies[0].name, "xvos_oauth_state_quickbooks");
  assert.equal(res.cookies[0].httpOnly, true);
  assert.equal(res.cookies[0].secure, true);
});

await test("GET /api/oauth/quickbooks/callback (rejects mismatched state cleanly)", async () => {
  const res = await quickbooksCallbackHandler(
    makeReq({ url: "https://gardner-xvos.azurestaticapps.net/api/oauth/quickbooks/callback?code=abc&state=wrong" }),
    ctx
  );
  assert.equal(res.status, 302);
  assert.equal(res.headers.Location, "/#xvos-connect?oauth_error=quickbooks_invalid_state");
});

await test("GET /api/oauth/microsoft/start (configured -> 302 to Entra ID with PKCE S256 + HttpOnly cookie)", async () => {
  const res = await microsoftStartHandler(makeReq({ url: "https://gardner-xvos.azurestaticapps.net/api/oauth/microsoft/start" }));
  assert.equal(res.status, 302);
  const loc = new URL(res.headers.Location);
  assert.equal(loc.origin + loc.pathname, "https://login.microsoftonline.com/contoso-tenant-id/oauth2/v2.0/authorize");
  assert.equal(loc.searchParams.get("code_challenge_method"), "S256");
  assert.ok((loc.searchParams.get("code_challenge") ?? "").length >= 32);
  assert.ok((loc.searchParams.get("scope") ?? "").includes("Sites.Read.All"));
  assert.ok((loc.searchParams.get("scope") ?? "").includes("Calendars.ReadWrite"));
  assert.equal(res.cookies?.[0]?.name, "xvos_oauth_state_microsoft");
  assert.equal(res.cookies?.[0]?.httpOnly, true);
});

await test("GET /api/oauth/onedrive/start (configured -> 302 to Entra ID with Files.ReadWrite.All + PKCE S256)", async () => {
  const res = await onedriveStartHandler(makeReq({ url: "https://gardner-xvos.azurestaticapps.net/api/oauth/onedrive/start" }));
  assert.equal(res.status, 302);
  const loc = new URL(res.headers.Location);
  assert.equal(loc.origin + loc.pathname, "https://login.microsoftonline.com/contoso-tenant-id/oauth2/v2.0/authorize");
  assert.equal(loc.searchParams.get("code_challenge_method"), "S256");
  assert.ok((loc.searchParams.get("scope") ?? "").includes("Files.ReadWrite.All"));
  assert.equal(loc.searchParams.get("redirect_uri"), "https://gardner-xvos.azurestaticapps.net/api/oauth/onedrive/callback");
  assert.equal(res.cookies?.[0]?.name, "xvos_oauth_state_onedrive");
  assert.equal(res.cookies?.[0]?.httpOnly, true);
});

await test("POST /api/intake (rejects invalid payload with HTTP 400)", async () => {
  const res = await intakeHandler(
    makeReq({ method: "POST", url: "https://gardner-xvos.azurestaticapps.net/api/intake", body: { track: "invalid", contact: { email: "bad" } } }),
    ctx
  );
  assert.equal(res.status, 400);
  assert.equal(res.jsonBody.ok, false);
  assert.ok(Array.isArray(res.jsonBody.details) && res.jsonBody.details.length >= 2);
});

await test("POST /api/intake (not_configured when GHL_WEBHOOK_URL unset)", async () => {
  const res = await intakeHandler(
    makeReq({
      method: "POST",
      url: "https://gardner-xvos.azurestaticapps.net/api/intake",
      body: {
        source_site: "gardner-construction",
        track: "gc-bid",
        contact: { full_name: "Bart Gardner", email: "bart@example.com", phone: "9725550100" },
        custom_fields: { project_id: "terrell-flex", project_focus: "Terrell Flex Space" },
        routing: { owner_email: "info@xclusivproductions.com" },
      },
    }),
    ctx
  );
  assert.equal(res.status, 200);
  assert.equal(res.jsonBody.ok, true);
  assert.equal(res.jsonBody.mode, "not_configured");
  assert.equal(res.jsonBody.payloadPreview.source_site, "gardner-construction");
  assert.equal(res.jsonBody.payloadPreview.routing.owner_email, "info@xclusivproductions.com");
});

await test("POST /api/intake (forwards live HTTP POST to local mock webhook with source_site & owner_email intact)", async () => {
  let received = null;
  let receivedHeaders = null;
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      received = JSON.parse(raw);
      receivedHeaders = req.headers;
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ received: true }));
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    process.env.XVOS_ALLOW_LOCAL_WEBHOOK_FOR_TEST = "1";
    process.env.GHL_WEBHOOK_URL = `http://127.0.0.1:${port}/ghl-hook`;

    const res = await intakeHandler(
      makeReq({
        method: "POST",
        url: "https://gardner-xvos.azurestaticapps.net/api/intake",
        body: {
          source_site: "gardner-construction",
          inquiry_type: "leasing",
          contact: { full_name: "Alex Tenant", email: "alex@tenant.com", phone: "2145550199" },
          custom_fields: { project_id: "scaleup-rockwall", plan_package: { file_name: "suite-a.pdf", size_kb: 412 } },
          routing: { owner_email: "info@xclusivproductions.com" },
        },
      }),
      ctx
    );
    assert.equal(res.status, 200);
    assert.equal(res.jsonBody.ok, true);
    assert.equal(res.jsonBody.mode, "live");
    assert.equal(res.jsonBody.status, 200);
    assert.ok(res.jsonBody.leadId.startsWith("xvos-"));
    assert.equal(received.source_site, "gardner-construction");
    assert.equal(received.inquiry_type, "leasing");
    assert.equal(received.routing.owner_email, "info@xclusivproductions.com");
    assert.equal(received.custom_fields.plan_package.file_name, "suite-a.pdf");
    assert.equal(receivedHeaders["x-xvos-source-site"], "gardner-construction");
  } finally {
    server.close();
  }
});

await test("POST /api/oauth/disconnect (clears session + state cookies cleanly)", async () => {
  const res = await oauthDisconnectHandler(
    makeReq({
      method: "POST",
      url: "https://gardner-xvos.azurestaticapps.net/api/oauth/disconnect",
      body: { provider: "quickbooks" },
    })
  );
  assert.equal(res.status, 200);
  assert.equal(res.jsonBody.ok, true);
  assert.equal(res.jsonBody.disconnected, "quickbooks");
  assert.equal(res.cookies?.length, 2);
  assert.equal(res.cookies[0].name, "xvos_conn_quickbooks");
  assert.equal(res.cookies[0].maxAge, 0);
  assert.equal(res.cookies[1].name, "xvos_oauth_state_quickbooks");
  assert.equal(res.cookies[1].maxAge, 0);
});

for (const line of results) console.log(line);
console.log(`ALL ${results.length} API END-TO-END CHECKS PASSED`);
