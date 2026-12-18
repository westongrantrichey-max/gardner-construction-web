# Gardner Construction Website — Review Notes (local build, not deployed)

Updated: Fri Dec 18, 2026 (overnight P0–P2 pass). Local only — nothing published, deployed, DNS-changed, or sent.

## Decisions applied (per overnight execution order)
- **Office hours:** Monday – Friday, 8:00 AM – 5:00 PM CST (from the live Contact page). Used in the Contact section and JSON-LD.
- **Hero:** kept the existing real-photo scroll film (ScrollFilm, pan across real Gardner project photos). No Higgsfield generation, no credits spent.
- **source_site:** gardner-construction is the canonical cross-site tag in the GoHighLevel contract payload. The shared bus only accepts sourceSite of gardner-web or contex-web, so bus posts send sourceSite: "gardner-web" plus source_site: "gardner-construction".
- **Owner / CRM:** info@xclusivproductions.com, GoHighLevel xclusiv (K5Jh1AEQhPQAP4LANfZh). All bus lead posts are mode: "dry_run".

## Live-site conflicts to confirm (gardner-construction.com)
| Item | Conflict | Used in this build |
|---|---|---|
| Office hours | Contact page says Mon–Fri 8–5; footer says 9–5 | 8:00 AM – 5:00 PM CST |
| Providence Academy city | Detail page "Place: Rockwall, TX"; description and Projects page say Royse City (Sabine Creek Ranch) | Royse City |
| Reserve at Krugerville SF | Projects page card 5,940 sqft; detail page 58,500 sq. ft. | 58,500 sq. ft. |
| Sids Rd IOS SF | Projects page card 5,600 sqft; detail page 6,000 sq. ft. | 6,000 sq. ft. |
| Anytime Fitness SF | Page header 6,000 sq ft; details/caption about 6,600 sq. ft. | About 6,600 sq. ft. |
| Premier Automotive client | Page header reads "CLIENT : ANYTIME FITNESS" (copy-paste error) | Client label omitted |
| Terrell Flex Space card | Live "Active Developments" card repeats the Forney card (18514 FM740, Forney, 97,000 sqft) | Terrell detail page: 60,000 sq. ft., 5 acres, 10 buildings |
| The Reserve at Royse City year | Detail page shows both "Year Completed 2024" and "Year: 2023" | Phase 1 Completed 2024 |
| IKEA/Ikano label | Portfolio grid labels it "2303 Beckleymeade Retail" | IKEA/Ikano Manufacturing Facility |

## Integration notes
- Bus assets currently on 127.0.0.1:4195 are pipeline test fixtures ("ConTex Industrial Park Building 7"). They are shown in the Live ConTex Pipeline panel badged "Pipeline record · Example Data" because they do not match a published Gardner project.
- Plan files are inspected in the browser only (name, type, size, SHA-256, PDF page count). The file itself is not uploaded; only metadata goes into the dry-run payload.
- Browser calls go through the local Vite dev/preview relay (/bus-api), which keeps bus bot credentials on the Node side.

## Round 2 audit & polish (Fri Dec 18, 2026, ~1:07 AM CT) — local only
- Project-card external-link icon no longer wraps onto its own row; it sits beside "Request Bid / Upload Plans". Card buttons and category filters raised to 40px / 36px tap height.
- Intake copy: removed visitor-facing developer jargon (source_site code, routing queue slug, project_id). Submit button now reads "Submit Bid Request / Leasing Inquiry / Investor Inquiry". Bus + GoHighLevel payload panels moved into a collapsed "Local preview diagnostics · dry run only" disclosure (still in the DOM for verification).
- ConTex pipeline panel: raw record ids/asset URLs moved behind a per-record "Record details" disclosure; Example Data badges wrap under the name on mobile instead of squeezing it.
- Investor track label "ConTex × Gardner Capital" changed to "ConTex × Gardner Construction" (no "Gardner Capital" entity appears in the call transcript or blueprint).
- Contrast: footer copyright and service index numbers moved from slate-500 to steelText. Added scroll-padding-top so hash links clear the sticky header.
- Bus health route GET /api/bus/health is default-denied for gardner-web (403); bus liveness is confirmed via GET /api/bus/models3d (6 models, 6 blueprints).

## XVOS alignment & System Connections (Fri Dec 18, 2026, ~9:50 AM CT) — local only
- Added the "XCLUSIV Construction XVOS" system strip above the navbar, an "XVOS Connect" navbar link (desktop + mobile menu), and the "XVOS System Connections" section (#xvos-connect), placed after the intake and before Contact.
- Connection cards: QuickBooks Online, OneDrive, Microsoft 365 ("Connect with Microsoft"), GoHighLevel + ConTex Pipeline. Each has a setup drawer with redirect URI, relay route, scopes, env var, server-side secret names, setup steps and a staging test.
- Contract: src/lib/xvosConnections.ts. Public launch vars VITE_QB_OAUTH_URL, VITE_ONEDRIVE_OAUTH_URL, VITE_MICROSOFT_OAUTH_URL (see .env.example). Unset = "Staging · Not configured" and Connect opens the drawer. Set to an https URL or same-origin path = Connect opens the OAuth flow. Other schemes are rejected as "Launch URL invalid".
- The server relay routes (/api/oauth/*/start and /callback) are specified but not implemented yet; they need the provider app registrations and server-side secrets.
- Pre-change backup of src, .env.example and index.html: /workspace/gcb3-backup.
