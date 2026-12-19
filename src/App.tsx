import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Clock,
  ExternalLink,
  FileUp,
  Layers,
  Mail,
  MapPin,
  Phone,
  X,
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
  type GardnerProject,
  type IntakeTrackId,
} from "./data/projects";
import { assetUrl } from "./lib/assetUrl";

const CONTEX_URL = "https://captured-contexdevelopmentcom-3e3c58c6.base44.app/";

const scrollToId = (id: string) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
};

const StaticHero: React.FC<{ onBid: () => void }> = ({ onBid }) => (
  <section id="top" className="relative overflow-hidden border-b border-white/[0.08] bg-architectural-grid">
    <img
      src={assetUrl("/film/gardner-open.webp")}
      alt="North Texas commercial flex construction"
      className="absolute inset-0 h-full w-full object-cover opacity-35"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/75 to-obsidian/45" />
    <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-20 sm:px-6 lg:px-8 lg:pb-28 lg:pt-28">
      <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-amberGlow">
        <span className="inline-block h-px w-6 bg-amberForge" />
        Commercial General Contractor · Dallas–Fort Worth, TX
      </p>
      <h1 className="mt-5 max-w-3xl font-display text-4xl font-bold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
        Built From the Ground Up{" "}
        <span className="block text-amberGlow">Across Dallas–Fort Worth.</span>
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
        Ground-up industrial, flex business parks, commercial retail, schools, medical facilities,
        and renovations delivered across Terrell, Rockwall, Forney, Royse City, and North Texas.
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
          className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-obsidian/50 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:border-amberGlow/60"
        >
          Explore 14 Projects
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
  const [activeModalProject, setActiveModalProject] = useState<GardnerProject | null>(null);

  useEffect(() => {
    if (!activeModalProject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveModalProject(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModalProject]);

  const jumpToExplorer = (projectId: string) => {
    setActiveModalProject(null);
    setSelectedProjectId(projectId);
    scrollToId("explorer");
  };

  const jumpToIntake = (track: IntakeTrackId, projectId?: string) => {
    setActiveModalProject(null);
    setSelectedTrack(track);
    if (projectId) setIntakeProjectId(projectId);
    scrollToId("intake");
  };

  const requestBidForProject = (projectId: string) => {
    setIntakePresetNonce((n) => n + 1);
    jumpToIntake("gc-bid", projectId);
  };

  const filteredProjects =
    category === "All"
      ? GARDNER_PROJECTS
      : GARDNER_PROJECTS.filter((p) => p.category === category);

  const featuredProjects = category === "All" ? filteredProjects.slice(0, 2) : [];
  const gridProjects = category === "All" ? filteredProjects.slice(2) : filteredProjects;
  const contexLeasingProjects = GARDNER_PROJECTS.filter((p) => p.leasingLinkPublished);
  const leadershipTeam = TEAM.slice(0, 2);
  const fieldTeam = TEAM.slice(2);

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      <Navbar onJumpIntake={(track) => jumpToIntake(track)} />

      {/* HERO SCROLL FILM */}
      <ScrollFilm
        onPrimaryCta={() => jumpToIntake("gc-bid")}
        fallback={<StaticHero onBid={() => jumpToIntake("gc-bid")} />}
      />

      {/* PUBLISHED PROJECTS PORTFOLIO */}
      <section id="projects" className="border-t border-white/[0.08] bg-obsidian py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-amberGlow">
                <span className="inline-block h-px w-6 bg-amberForge" />
                Project Portfolio
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.65rem]">
                14 Commercial &amp; Industrial Projects
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-steelText sm:text-base">
                Ground-up business parks, manufacturing facilities, retail developments, schools,
                medical clinics, and commercial renovations delivered across Dallas–Fort Worth.
              </p>
            </div>

            <div className="flex items-center gap-6 border-t border-white/[0.08] pt-4 font-mono text-xs text-slate-400 lg:border-t-0 lg:pt-0">
              <div>
                <span className="block text-xl font-bold text-white">{GARDNER_PROJECTS.length}</span>
                <span className="text-[10px] uppercase tracking-wider">Published Builds</span>
              </div>
              <div className="h-8 w-px bg-white/10" />
              <div>
                <span className="block text-xl font-bold text-amberGlow">DFW</span>
                <span className="text-[10px] uppercase tracking-wider">North Texas Footprint</span>
              </div>
            </div>
          </div>

          {/* Sleek horizontal underline category filter bar */}
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="scrollbar-none mt-10 flex items-center gap-2 overflow-x-auto border-b border-white/[0.08] pb-px"
          >
            {PROJECT_CATEGORIES.map((cat) => {
              const active = cat === category;
              const count =
                cat === "All"
                  ? GARDNER_PROJECTS.length
                  : GARDNER_PROJECTS.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={[
                    "relative shrink-0 whitespace-nowrap px-4 py-3 font-mono text-xs font-medium transition",
                    active
                      ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-amberGlow"
                      : "text-slate-400 hover:text-slate-200",
                  ].join(" ")}
                >
                  <span>{cat}</span>
                  <span
                    className={[
                      "ml-2 text-[10px]",
                      active ? "text-amberGlow" : "text-slate-500",
                    ].join(" ")}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Featured Flagship Row (when viewing All) */}
          {featuredProjects.length > 0 && (
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {featuredProjects.map((proj) => (
                <article
                  key={proj.id}
                  data-project-card={proj.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-slateDeep/65 transition hover:border-amberForge/50"
                >
                  <button
                    type="button"
                    onClick={() => setActiveModalProject(proj)}
                    className="relative aspect-[16/10] w-full overflow-hidden bg-obsidian text-left focus:outline-none"
                  >
                    <img
                      src={proj.image}
                      alt={proj.name + " – " + proj.locationLabel}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/20 to-transparent"
                    />
                    <div className="absolute left-4 top-4 flex items-center gap-2">
                      <span className="rounded bg-obsidian/85 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-amberGlow backdrop-blur">
                        Flagship · {proj.category}
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                      <div>
                        <p className="font-mono text-[11px] text-emerald-300">
                          {proj.statusLabel}
                        </p>
                        <h3 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-white">
                          {proj.name}
                        </h3>
                      </div>
                    </div>
                  </button>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center gap-1.5 font-mono text-xs text-slate-300">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-amberGlow" />
                      <span>{proj.addressPublished ?? proj.locationLabel}</span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-300/90">
                      {proj.summary}
                    </p>

                    <dl className="mt-5 grid grid-cols-3 gap-4 border-y border-white/[0.08] py-3.5 text-xs">
                      {proj.publishedFacts.slice(0, 3).map((f) => (
                        <div key={f.label}>
                          <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                            {f.label}
                          </dt>
                          <dd className="mt-0.5 font-semibold text-white">{f.value}</dd>
                        </div>
                      ))}
                    </dl>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveModalProject(proj)}
                        className="rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white transition hover:border-white/35"
                      >
                        Project Details
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToExplorer(proj.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-amberGlow/50 hover:text-white"
                      >
                        <Layers className="h-3.5 w-3.5 text-amberGlow" />
                        <span>3D Massing</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => requestBidForProject(proj.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amberForge px-3.5 py-2 text-xs font-semibold text-obsidian transition hover:bg-amberGlow"
                      >
                        <FileUp className="h-3.5 w-3.5" />
                        <span>Request Bid</span>
                      </button>
                      {proj.leasingLinkPublished && (
                        <a
                          href={CONTEX_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] font-medium text-amberGlow transition hover:text-white"
                        >
                          <span>Lease via ConTex</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Crisp 3-Column Portfolio Grid */}
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gridProjects.map((proj) => (
              <article
                key={proj.id}
                data-project-card={proj.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-slateDeep/50 transition hover:border-white/25"
              >
                <button
                  type="button"
                  onClick={() => setActiveModalProject(proj)}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-obsidian text-left focus:outline-none"
                >
                  <img
                    src={proj.image}
                    alt={proj.name + " – " + proj.locationLabel}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-transparent to-transparent"
                  />
                  <span className="absolute left-3.5 top-3.5 rounded bg-obsidian/80 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-amberGlow backdrop-blur">
                    {proj.category}
                  </span>
                </button>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveModalProject(proj)}
                      className="text-left font-display text-lg font-bold leading-snug text-white transition group-hover:text-amberGlow"
                    >
                      {proj.name}
                    </button>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-amberGlow" />
                    <span className="truncate">
                      {proj.addressPublished ?? proj.locationLabel}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-emerald-300/90">
                    {proj.statusLabel}
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-3.5 text-xs">
                    {proj.publishedFacts.slice(0, 2).map((f) => (
                      <div key={f.label}>
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                          {f.label}
                        </dt>
                        <dd className="mt-0.5 line-clamp-1 font-medium text-slate-100">
                          {f.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
                    <button
                      type="button"
                      onClick={() => setActiveModalProject(proj)}
                      className="font-mono text-[11px] font-medium uppercase tracking-wider text-white transition hover:text-amberGlow"
                    >
                      View Details →
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => jumpToExplorer(proj.id)}
                        title="Inspect in 3D Explorer"
                        className="rounded-md border border-white/10 px-2.5 py-1 font-mono text-[10px] text-slate-300 transition hover:border-amberGlow/50 hover:text-white"
                      >
                        3D
                      </button>
                      <button
                        type="button"
                        onClick={() => requestBidForProject(proj.id)}
                        className="rounded-md bg-amberForge/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-amberGlow transition hover:bg-amberForge hover:text-obsidian"
                      >
                        Bid
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* MID-PAGE GROUND-UP BUILD PROCESS (280-FRAME SCROLL SHOWCASE) */}
      <GroundUpScrollShowcase onRequestBid={() => jumpToIntake("gc-bid")} />

      {/* INTERACTIVE 3D SITE & BUILDING MASSING EXPLORER */}
      <MassingExplorer3D
        selectedProjectId={selectedProjectId}
        onSelectProject={setSelectedProjectId}
      />

      {/* CAPABILITIES — ARCHITECTURAL 2×2 HAIRLINE GRID */}
      <section id="capabilities" className="border-t border-white/[0.08] bg-slateDeep/40 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-amberGlow">
              <span className="inline-block h-px w-6 bg-amberForge" />
              Commercial GC Capabilities
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              End-to-End Commercial Construction Delivery
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 divide-y divide-white/[0.08] border-y border-white/[0.08] md:grid-cols-2 md:divide-x md:divide-y-0">
            {CAPABILITIES.map((cap, idx) => (
              <div
                key={cap.title}
                className={[
                  "p-7 sm:p-9",
                  idx >= 2 ? "md:border-t md:border-white/[0.08]" : "",
                ].join(" ")}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-amberGlow">
                    {cap.subtitle}
                  </span>
                  <span className="font-display text-3xl font-bold tracking-tight text-white/15">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-white">
                  {cap.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-steelText">
                  {cap.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LEADERSHIP & FIELD TEAM */}
      <section id="team" className="border-t border-white/[0.08] bg-obsidian py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-amberGlow">
                <span className="inline-block h-px w-6 bg-amberForge" />
                Leadership &amp; Field Team
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                The 9-Person Gardner Construction Team
              </h2>
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-400">
              Terrell, TX · Serving Dallas–Fort Worth
            </p>
          </div>

          {/* Leadership pair */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {leadershipTeam.map((member) => (
              <div
                key={member.name}
                className="flex items-center gap-4 rounded-2xl border border-amberForge/30 bg-slateDeep/70 p-6"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amberForge/50 bg-amberForge/10 font-display text-base font-bold text-amberGlow">
                  {member.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div>
                  <div className="font-display text-lg font-bold text-white">
                    {member.name}
                  </div>
                  <div className="mt-0.5 font-mono text-xs uppercase tracking-wider text-amberGlow">
                    {member.role}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Field & Operations Roster */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {fieldTeam.map((member) => (
              <div
                key={member.name}
                className="flex items-center gap-3.5 rounded-xl border border-white/[0.07] bg-slateDeep/35 px-4 py-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-obsidian font-mono text-xs font-semibold text-slate-300">
                  {member.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">
                    {member.name}
                  </div>
                  <div className="truncate text-xs text-slate-400">{member.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTEX DEVELOPMENT PARTNERS — FLAGSHIP SISTER-BRAND BRIDGE */}
      <section
        id="contex-bridge"
        className="border-t border-white/[0.08] bg-gradient-to-b from-slateDeep/80 to-obsidian py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-3xl border border-amberForge/35 bg-obsidian/90 shadow-architectural">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Editorial Narrative & CTAs */}
              <div className="flex flex-col justify-between p-8 sm:p-10 lg:col-span-6 lg:p-12">
                <div>
                  <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-amberGlow">
                    <Building2 className="h-3.5 w-3.5" />
                    Sister Brand · Leasing &amp; Development
                  </p>
                  <h2 className="mt-4 font-display text-3xl font-bold leading-[1.08] tracking-tight text-white sm:text-4xl">
                    Gardner Builds It.{" "}
                    <span className="text-amberGlow">ConTex Leases &amp; Develops It.</span>
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                    Looking to lease newly built flex or industrial space, or partner on a North
                    Texas commercial development? Our sister company,{" "}
                    <strong className="font-semibold text-white">
                      ConTex Development Partners
                    </strong>
                    , handles tenant leasing, broker tours, and development partnerships across
                    Gardner-built parks.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href={CONTEX_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-amberForge px-5 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-amberGlow"
                  >
                    <span>Explore Space on ConTex</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => jumpToIntake("investor-dev")}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-white transition hover:border-amberGlow/60"
                  >
                    <span>Development &amp; Investor Desk</span>
                    <ArrowRight className="h-4 w-4 text-amberGlow" />
                  </button>
                </div>
              </div>

              {/* Right Column: Real Gardner-Built Parks Published for Lease */}
              <div className="border-t border-white/[0.08] bg-slateDeep/55 p-6 sm:p-8 lg:col-span-6 lg:border-l lg:border-t-0 lg:p-10">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                    Gardner-Built Parks Published for Lease
                  </span>
                  <a
                    href={CONTEX_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-amberGlow hover:text-white"
                  >
                    <span>ConTex Site</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="mt-5 space-y-4">
                  {contexLeasingProjects.map((p) => (
                    <a
                      key={p.id}
                      href={CONTEX_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-obsidian/80 transition hover:border-amberForge/60 sm:flex-row"
                    >
                      <div className="relative h-36 w-full shrink-0 overflow-hidden sm:h-auto sm:w-44">
                        <img
                          src={p.image}
                          alt={p.name}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-base font-bold text-white transition group-hover:text-amberGlow">
                              {p.name}
                            </h3>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-amberGlow" />
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                            {p.addressPublished ?? p.locationLabel}
                          </p>
                          <p className="mt-1.5 font-mono text-[11px] text-emerald-300">
                            {p.publishedFacts[0]?.value} · {p.statusLabel}
                          </p>
                        </div>
                        <span className="mt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-amberGlow">
                          Inquire on ConTex →
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRE-CONSTRUCTION & LEASING DESK (SHARED INTAKE) */}
      <CrossBrandIntake
        selectedTrack={selectedTrack}
        onSelectTrack={setSelectedTrack}
        selectedProjectId={intakeProjectId}
        onSelectProjectId={setIntakeProjectId}
        presetNonce={intakePresetNonce}
      />

      {/* CONTACT STRIP */}
      <section id="contact" className="border-t border-white/[0.08] bg-slateDeep/40 py-14">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-amberGlow">
              Headquarters
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              Gardner Construction
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Commercial &amp; Industrial General Contractor · Terrell, TX
            </p>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-200">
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
          </ul>
          <div className="text-sm text-slate-200">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-amberGlow" />
              <span className="font-semibold text-white">Office Hours</span>
            </div>
            <p className="mt-2">{COMPANY.hours}</p>
            <p className="text-slate-400">Saturday – Sunday: Closed</p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.08] bg-obsidian py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <img
              src={assetUrl("/brand/gardner-logo-white.png")}
              alt="Gardner Construction"
              className="h-8 w-auto"
            />
            <p className="text-xs text-slate-400">
              Commercial &amp; Industrial Construction · {COMPANY.address}
            </p>
          </div>
          <div className="flex flex-col items-start gap-1.5 text-xs text-slate-400 sm:items-end">
            <a
              href={CONTEX_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-amberGlow"
            >
              <span>Sister Brand: ConTex Development Partners</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-amberGlow" />
            </a>
            <span className="font-mono text-[11px] text-slate-500">
              © 2026 Gardner Construction, LLC. All rights reserved.
            </span>
          </div>
        </div>
      </footer>

      {/* PROJECT DETAIL MODAL */}
      {activeModalProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={activeModalProject.name}
          onClick={() => setActiveModalProject(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-obsidian shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-slateDeep">
              <img
                src={activeModalProject.image}
                alt={activeModalProject.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/20 to-transparent" />
              <button
                type="button"
                onClick={() => setActiveModalProject(null)}
                aria-label="Close project details"
                className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-obsidian/80 text-white backdrop-blur transition hover:border-amberGlow"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-4 left-6 right-6">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-amberGlow">
                  {activeModalProject.category} · {activeModalProject.statusLabel}
                </span>
                <h3 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                  {activeModalProject.name}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-slate-300">
                  <MapPin className="h-3.5 w-3.5 text-amberGlow" />
                  <span>
                    {activeModalProject.addressPublished ?? activeModalProject.locationLabel}
                  </span>
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <p className="text-sm leading-relaxed text-slate-200 sm:text-[15px]">
                {activeModalProject.summary}
              </p>

              <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-white/[0.08] py-5 sm:grid-cols-3">
                {activeModalProject.publishedFacts.map((f) => (
                  <div key={f.label}>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      {f.label}
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-white">{f.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => requestBidForProject(activeModalProject.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-amberForge px-5 py-2.5 text-xs font-semibold text-obsidian transition hover:bg-amberGlow"
                >
                  <FileUp className="h-4 w-4" />
                  <span>Request GC Bid / Upload Plans</span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToExplorer(activeModalProject.id)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-white transition hover:border-amberGlow/60"
                >
                  <Layers className="h-4 w-4 text-amberGlow" />
                  <span>Inspect in 3D Explorer</span>
                </button>
                {activeModalProject.leasingLinkPublished && (
                  <a
                    href={CONTEX_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amberForge/40 bg-amberForge/10 px-4 py-2.5 text-xs font-semibold text-amberGlow transition hover:bg-amberForge/20"
                  >
                    <span>Lease via ConTex</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                <a
                  href={activeModalProject.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 transition hover:text-white"
                >
                  <span>Published Page</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
