import React, { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  FileUp,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "./components/Navbar";
import { ScrollFilm } from "./components/ScrollFilm";
import { MassingExplorer3D } from "./components/MassingExplorer3D";
import { CrossBrandIntake } from "./components/CrossBrandIntake";
import { GroundUpScrollShowcase } from "./components/GroundUpScrollShowcase";
import {
  CAPABILITIES,
  COMPANY,
  GARDNER_PROJECTS,
  PROJECT_CATEGORIES,
  TEAM,
  type IntakeTrackId,
} from "./data/projects";
import { assetUrl } from "./lib/assetUrl";

const scrollToId = (id: string) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
};

const StaticHero: React.FC<{ onBid: () => void }> = ({ onBid }) => (
  <section id="top" className="relative overflow-hidden border-b border-slateBorder/80 bg-architectural-grid">
    <img
      src={assetUrl("/film/gardner-open.webp")}
      alt="ScaleUp Business Park in Rockwall under construction"
      className="absolute inset-0 h-full w-full object-cover opacity-35"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/70 to-obsidian/40" />
    <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-20 sm:px-6 lg:px-8 lg:pb-28 lg:pt-28">
      <div className="inline-flex items-center gap-2 rounded-full border border-amberForge/50 bg-obsidian/70 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-amberGlow">
        Commercial &amp; Industrial Construction · Dallas–Fort Worth, TX
      </div>
      <h1 className="mt-5 max-w-3xl font-display text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
        Built Across North Texas, <span className="text-amberGlow">From the Ground Up.</span>
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
        Gardner Construction builds commercial, industrial, flex, educational and medical projects across
        Dallas–Fort Worth, from new construction to commercial renovations.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onBid}
          className="inline-flex items-center gap-2 rounded-xl bg-amberForge px-6 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-amberGlow"
        >
          Request a GC Bid <ArrowRight className="h-4 w-4" />
        </button>
        <a
          href="#projects"
          className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-obsidian/40 px-5 py-3.5 text-sm font-semibold text-white"
        >
          View 14 Projects
        </a>
      </div>
    </div>
  </section>
);

export const App: React.FC = () => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(GARDNER_PROJECTS[0].id);
  const [selectedTrack, setSelectedTrack] = useState<IntakeTrackId>("gc-bid");
  const [intakeProjectId, setIntakeProjectId] = useState<string>("");
  const [intakePresetNonce, setIntakePresetNonce] = useState<number>(0);
  const [category, setCategory] = useState<(typeof PROJECT_CATEGORIES)[number]>("All");

  const jumpToExplorer = (projectId: string) => {
    setSelectedProjectId(projectId);
    scrollToId("explorer");
  };

  const jumpToIntake = (track: IntakeTrackId, projectId?: string) => {
    setSelectedTrack(track);
    if (projectId) setIntakeProjectId(projectId);
    scrollToId("intake");
  };

  /** Project-card "Request Bid / Upload Plans": GC Bid track, project pre-filled. */
  const requestBidForProject = (projectId: string) => {
    setIntakePresetNonce((n) => n + 1);
    jumpToIntake("gc-bid", projectId);
  };

  const visible = category === "All" ? GARDNER_PROJECTS : GARDNER_PROJECTS.filter((p) => p.category === category);

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      <Navbar onSelectTrack={setSelectedTrack} />

      {/* SCROLL-DRIVEN HERO FILM (falls back to a static hero for reduced motion) */}
      <ScrollFilm fallback={<StaticHero onBid={() => jumpToIntake("gc-bid")} />} onPrimaryCta={() => jumpToIntake("gc-bid")} />

      {/* COMPANY STRIP */}
      <section className="border-b border-slateBorder/80 bg-slateDeep/60">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4 lg:px-8">
          {[
            { k: "Published Projects", v: String(GARDNER_PROJECTS.length) },
            { k: "Founded", v: COMPANY.founded },
            { k: "Team Members", v: String(TEAM.length) },
            { k: "Headquarters", v: "Terrell, TX" },
          ].map((s) => (
            <div key={s.k}>
              <div className="font-display text-2xl font-bold text-white">{s.v}</div>
              <div className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-steelText">{s.k}</div>
            </div>
          ))}
        </div>
      </section>

      {/* VERIFIED PROJECTS GRID */}
      <section id="projects" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <div className="font-mono text-xs uppercase tracking-[0.2em] text-amberGlow">Project Portfolio</div>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {GARDNER_PROJECTS.length} Published Gardner Construction Projects
              </h2>
              <p className="mt-3 max-w-2xl text-sm text-steelText">
                Every project, photo and figure below comes from gardner-construction.com. Illustrative items
                elsewhere on this site are labeled <span className="text-amberGlow">Example Data</span>.
              </p>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects by category">
              {PROJECT_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                  className={[
                    "min-h-[36px] rounded-full border px-3.5 py-1.5 font-mono text-[11px] transition",
                    category === c
                      ? "border-amberForge bg-amberForge/20 text-white"
                      : "border-slateBorder bg-slateCard text-slate-300 hover:border-slate-500",
                  ].join(" ")}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3" data-testid="projects-grid">
            {visible.map((proj) => (
              <article
                key={proj.id}
                data-project-card={proj.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slateBorder bg-slateCard transition hover:border-amberForge/60"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-obsidian">
                  <img
                    src={proj.image}
                    alt={proj.name + " – " + proj.locationLabel}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                  />
                  <span className="absolute left-3 top-3 rounded-full border border-amberForge/40 bg-obsidian/85 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amberGlow backdrop-blur">
                    {proj.category}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-white">{proj.name}</h3>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 font-mono text-xs text-slate-300">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-amberGlow" />
                    <span>{proj.addressPublished ?? proj.locationLabel}</span>
                  </div>
                  <div className="mt-1.5 font-mono text-[11px] text-emerald-300">{proj.statusLabel}</div>

                  <p className="mt-3 text-sm leading-relaxed text-steelText">{proj.summary}</p>

                  <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    {proj.publishedFacts.map((f) => (
                      <div key={f.label} className="rounded-lg border border-slateBorder/70 bg-obsidian/70 px-2.5 py-2">
                        <dt className="font-mono text-[10px] uppercase text-steelText">{f.label}</dt>
                        <dd className="mt-0.5 font-semibold text-white">{f.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                    <button
                      type="button"
                      onClick={() => jumpToExplorer(proj.id)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-amberForge px-3.5 py-2 text-xs font-semibold text-obsidian transition hover:bg-amberGlow"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>Inspect in 3D</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToIntake(proj.leasingLinkPublished ? "contex-lease" : "gc-bid", proj.id)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-slateBorder bg-obsidian px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-amberForge/60 hover:text-white"
                    >
                      <span>{proj.leasingLinkPublished ? "Leasing Inquiry" : "Ask About a Build"}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-amberGlow" />
                    </button>
                    <div className="flex w-full items-stretch gap-2">
                      <button
                        type="button"
                        data-testid={"bid-cta-" + proj.id}
                        data-bid-cta={proj.id}
                        onClick={() => requestBidForProject(proj.id)}
                        aria-label={"Request bid or upload plans for " + proj.name}
                        className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-amberForge/50 bg-amberForge/10 px-3 py-2 text-xs font-semibold text-amberGlow transition hover:bg-amberForge/20 hover:text-white"
                      >
                        <FileUp className="h-3.5 w-3.5" />
                        <span>Request Bid / Upload Plans</span>
                      </button>
                      <a
                        href={proj.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={"Published page for " + proj.name}
                        title="View published project page"
                        className="inline-flex min-h-[40px] w-10 shrink-0 items-center justify-center rounded-lg border border-slateBorder bg-obsidian text-slate-300 transition hover:border-amberForge/60 hover:text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* MID-PAGE GROUND-UP BUILD PROCESS SCROLL SHOWCASE */}
      <GroundUpScrollShowcase onRequestBid={() => jumpToIntake("gc-bid")} />

      {/* INTERACTIVE 3D MASSING EXPLORER */}
      <MassingExplorer3D selectedProjectId={selectedProjectId} onSelectProject={setSelectedProjectId} />

      {/* CAPABILITIES */}
      <section id="capabilities" className="border-t border-slateBorder/70 bg-obsidian py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-amberGlow">Services</div>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Commercial Construction Services
            </h2>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {CAPABILITIES.map((cap, idx) => (
              <div key={cap.title} className="rounded-2xl border border-slateBorder bg-slateCard p-6 transition hover:border-amberForge/50">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-wider text-amberGlow">{cap.subtitle}</span>
                  <span className="font-mono text-xs text-steelText">0{idx + 1}</span>
                </div>
                <h3 className="mt-2 font-display text-xl font-semibold text-white">{cap.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-steelText">{cap.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TEAM */}
      <section id="team" className="border-t border-slateBorder/70 bg-slateDeep/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-amberGlow">Our Team</div>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Meet the {TEAM.length}-Person Gardner Construction Team
          </h2>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="team-grid">
            {TEAM.map((m) => (
              <div key={m.name} className="flex items-center gap-4 rounded-xl border border-slateBorder bg-slateCard p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-amberForge/40 bg-obsidian font-display text-sm font-bold text-amberGlow">
                  {m.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div>
                  <div className="font-display text-sm font-semibold text-white">{m.name}</div>
                  <div className="text-xs text-steelText">{m.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTEX CROSS-BRAND BRIDGE */}
      <section id="contex-bridge" className="border-t border-slateBorder/70 bg-slateDeep py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-amberForge/40 bg-gradient-to-br from-slateCard to-obsidian p-8 shadow-architectural lg:p-10">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-amberGlow">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Leasing &amp; Development Partner</span>
                </div>
                <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                  Connected with ConTex Development Partners
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Prospective tenants, brokers and investors can move between Gardner construction projects and
                  ConTex leasing and development inquiries through one shared intake, with each lead tagged by the
                  site it came from.
                </p>
                <div className="mt-5" data-testid="contex-credibility">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-steelText">
                    Gardner-built projects with space published for lease
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {GARDNER_PROJECTS.filter((p) => p.leasingLinkPublished).map((p) => (
                      <a
                        key={p.id}
                        href={p.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slateBorder bg-obsidian px-3 py-1.5 text-xs text-slate-200 hover:border-amberForge/60 hover:text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-amberGlow" />
                        {p.name} · {p.locationLabel}
                        <ExternalLink className="h-3 w-3 text-steelText" />
                      </a>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-steelText">
                    Gardner Construction is the general contractor on these published projects. Leasing inquiries are
                    handled with our leasing &amp; development partner, ConTex Development Partners.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-3 lg:col-span-4">
                <button
                  type="button"
                  onClick={() => jumpToIntake("contex-lease")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-amberForge px-5 py-3 text-sm font-semibold text-obsidian transition hover:bg-amberGlow"
                >
                  <span>Lease Space (ConTex)</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpToIntake("investor-dev")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slateBorder bg-obsidian px-5 py-3 text-sm font-semibold text-white transition hover:border-amberForge/60"
                >
                  <span>Investor / Development Desk</span>
                  <ArrowRight className="h-4 w-4 text-amberGlow" />
                </button>
                <a
                  href="https://captured-contexdevelopmentcom-3e3c58c6.base44.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="contex-partner-link"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-amberForge/45 bg-amberForge/10 px-5 py-3 text-sm font-semibold text-amberGlow transition hover:bg-amberForge/20 hover:text-white"
                >
                  <span>Visit ConTex Development Partners</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BIDIRECTIONAL INTAKE */}
      <CrossBrandIntake selectedTrack={selectedTrack} onSelectTrack={setSelectedTrack} presetProjectId={intakeProjectId} presetNonce={intakePresetNonce} />

      {/* CONTACT */}
      <section id="contact" className="border-t border-slateBorder/70 bg-obsidian py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-amberGlow">Contact</div>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">Gardner Construction</h2>
            <p className="mt-2 text-sm text-steelText">Main Office · Terrell, TX</p>
          </div>
          <ul className="space-y-3 text-sm text-slate-200">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 text-amberGlow" />
              <span>15950 SH 205<br />Terrell, TX 75160</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-amberGlow" />
              <a href={COMPANY.phoneHref} className="hover:text-white">{COMPANY.phone}</a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-amberGlow" />
              <a href={"mailto:" + COMPANY.email} className="hover:text-white">{COMPANY.email}</a>
            </li>
          </ul>
          <div className="text-sm text-slate-200">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-amberGlow" />
              <span className="font-semibold text-white">Office Hours</span>
            </div>
            <p className="mt-2">{COMPANY.hours}</p>
            <p className="text-steelText">Saturday – Sunday: Closed</p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slateBorder bg-slateDeep py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <img src={assetUrl("/brand/gardner-logo-white.png")} alt="Gardner Construction" className="h-10 w-auto" />
            <p className="text-xs text-steelText">
              Commercial &amp; Industrial Construction · {COMPANY.address}
            </p>
          </div>
          <div className="flex flex-col items-start gap-1 text-xs text-steelText sm:items-end">
            <a
              href="https://captured-contexdevelopmentcom-3e3c58c6.base44.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-amberGlow" />
              <span>Leasing &amp; development partner: ConTex Development Partners</span>
              <ExternalLink className="h-3 w-3 text-steelText" />
            </a>
            <span className="font-mono text-[11px] text-steelText">© 2026 Gardner Construction, LLC. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
