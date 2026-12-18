# Gardner Construction Website — Shared Integration Bus Contract

- **Bot ID:** `gardner-web`
- **Bus URL:** `http://127.0.0.1:4195`
- **Client Module:** `src/lib/integrationBusClient.ts`
- **Allowed Operations (Default-Deny Policy):**
  - `GET /api/bus/blueprints` — Pulls ConTex blueprint scans (`fetchConTexBlueprints`)
  - `GET /api/bus/models3d` — Pulls ConTex 3D massing & tour models (`fetchConTexModels3D`)
  - `POST /api/bus/leads` — Submits click-to-CRM leads into shared GoHighLevel `xclusiv` (`K5Jh1AEQhPQAP4LANfZh`) with `<30s` SMS & calendar automation metadata (`submitGhlLead`)
  - `GET / POST /api/bus/events` & `GET /api/bus/events/stream` — Cross-bot real-time events
