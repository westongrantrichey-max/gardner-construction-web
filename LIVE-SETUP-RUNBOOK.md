# Gardner Construction XVOS — Live Setup Runbook

Use this 1-page checklist to flip **Connect QuickBooks**, **Connect OneDrive**, **Connect with Microsoft**, and the **GoHighLevel `<30s` Intake Relay** from staging to live on Azure Static Web Apps.

> **Guardrail:** All connections below are app-level OAuth 2.0 / webhook integrations. Nothing here touches `gardner-construction.com` DNS, MX records, or Scott Walker's Microsoft 365 mail routing.

---

## Step 1 · Deploy to Azure Static Web Apps
1. In the Azure Portal, click **Create a resource → Static Web App**.
2. Connect GitHub repo: `westongrantrichey-max/gardner-construction-web` (branch: `main`).
3. Build Presets: **Custom**
   - **App location:** `/`
   - **Api location:** `api`
   - **Output location:** `dist`
4. Wait for the first deploy to finish and copy your Azure SWA hostname:
   `https://<your-swa-host>` (e.g. `https://gardner-xvos.azurestaticapps.net`).

---

## Step 2 · Register OAuth Redirect URIs

### A. QuickBooks Online (Intuit Developer Portal)
1. Open [Intuit Developer](https://developer.intuit.com/) → your Gardner XVOS app → **Keys & OAuth**.
2. Add Redirect URI:
   ```text
   https://<your-swa-host>/api/oauth/quickbooks/callback
   ```
3. Scope used by the backend: `com.intuit.quickbooks.accounting` (read-only accounting; no bank/payment scopes).
4. Copy **Client ID** and **Client Secret**.

### B. Microsoft 365 + OneDrive (1 Microsoft Entra ID App covers both)
1. Open [Microsoft Entra Admin Center](https://entra.microsoft.com/) → **App registrations → New registration** (or existing Gardner XVOS app).
2. Under **Authentication → Web → Redirect URIs**, add **both**:
   ```text
   https://<your-swa-host>/api/oauth/microsoft/callback
   https://<your-swa-host>/api/oauth/onedrive/callback
   ```
3. Under **API permissions → Microsoft Graph (Delegated)**, add:
   - `openid`, `profile`, `email`, `offline_access`, `User.Read`
   - `Sites.Read.All`, `Calendars.ReadWrite` *(for Microsoft 365)*
   - `Files.ReadWrite.All` *(for OneDrive)*
4. Under **Certificates & secrets**, create a Client Secret and copy its **Value**, plus your **Application (client) ID** and **Directory (tenant) ID**.

---

## Step 3 · GoHighLevel Inbound Webhook (`xclusiv` / `K5Jh1AEQhPQAP4LANfZh`)
Read-only audit of GoHighLevel location `xclusiv` (`K5Jh1AEQhPQAP4LANfZh`):
- **Existing active calendars:** `XCLUSIV Productions — Discovery Call` (`8Vmy9ZcJQ3NFD6GeIgaM`) and `Schedule an Appointment` (`g2CBEuXoxXqtkl74m7Vq`). *(No Gardner or ConTex calendar exists yet.)*
- **Existing published workflows:** `XP - 1. Instant Lead Response (Email + SMS)` and `XP - 4. Discovery Call Booking Confirmation`. *(No Gardner/ConTex inbound webhook workflow exists yet.)*

To connect live `<30s` lead routing:
1. In GoHighLevel (`xclusiv`), clone **`XP - 1. Instant Lead Response (Email + SMS)`** as **`Gardner × ConTex — Inbound Lead (<30s)`**.
2. Add an **Inbound Webhook** trigger and copy the generated `https://` webhook URL.
3. Map `source_site`, `inquiry_type`, `contact.full_name`, `contact.email`, `contact.phone`, and `routing.owner_email` (`info@xclusivproductions.com`) to Contact Upsert + SMS + calendar link.

---

## Step 4 · Paste the 8 Azure SWA Application Settings
In Azure Portal → your Static Web App → **Settings → Environment variables (Application settings)**, add:

| Variable | Value |
| --- | --- |
| `GHL_WEBHOOK_URL` | `https://services.leadconnectorhq.com/hooks/...` *(from Step 3)* |
| `XVOS_SESSION_SECRET` | 32+ random chars (run `openssl rand -hex 32`) |
| `QBO_CLIENT_ID` | Intuit Client ID |
| `QBO_CLIENT_SECRET` | Intuit Client Secret |
| `QBO_ENVIRONMENT` | `sandbox` *(or `production` for live company file)* |
| `MS_TENANT_ID` | Entra Directory (tenant) ID *(or `common`)* |
| `MS_CLIENT_ID` | Entra Application (client) ID |
| `MS_CLIENT_SECRET` | Entra Client Secret Value |

Click **Save** — Azure restarts the Functions runtime automatically (no code rebuild required).

---

## Step 5 · Verify Live
1. Open `https://<your-swa-host>/api/oauth/status` — confirm `configured: true` for `quickbooks`, `onedrive`, `microsoft`, and `ghl-contex`.
2. Open `https://<your-swa-host>/#xvos-connect` — all three OAuth cards switch to **Live · Ready to connect**.
3. Click **Connect QuickBooks**, **Connect OneDrive**, and **Connect with Microsoft** to complete 1-click OAuth and verify the green **Connected** badge + **Disconnect** button.
4. Submit a test inquiry in `#intake` and confirm the lead lands in GoHighLevel `xclusiv` tagged `source:gardner-construction`.
