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
import { StickyDeliveryStory } from "./components/StickyDeliveryStory";
import { GroundUpScrollShowcase } from "./components/GroundUpScrollShowcase";
import { MassingExplorer3D } from "./components/MassingExplorer3D";
import { CrossBrandIntake } from "./components/CrossBrandIntake";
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
import { CONTEX_SISTER_SITE_URL } from "./lib/contexOsSync";

const scrollToId = (id: string) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
};

const StaticHero: React.FC<{ onBid: () => void }> = ({ onBid }) => (
  <section id="top" className="relative overflow-hidden border-b border-champagne/15 bg-architectural-grid">
    <img
      src={assetUrl("/film/gardner-open.webp")}
      alt="North Texas commercial flex construction"
      className="absolute inset-0 h-full w-full object-cover opacity-35"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/75 to-obsidian/45" />
    <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-20 sm:px-6 lg:px-8 lg:pb-28 lg:pt-28">
      <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-champagne">
        <span className="inline-block h-px w-7 bg-bronze" />
        Commercial General Contractor · Dallas–Fort Worth, TX
      </p>
      <h1 className="mt-5 max-w-3xl font-serif text-5xl font-semibold leading-[1.02] tracking-tight text-alabaster sm:text-6xl lg:text-7xl">
        Built From the Ground Up{" "}
        <span className="block italic text-champagne">Across Dallas–Fort Worth.</span>
      </h1>
      <p className="mt-6 max-w-2xl text-base leading-relaxed text-alabasterMuted sm:text-lg">
        Ground-up industrial, flex business parks, commercial retail, schools, medical facilities,
        and renovations delivered across Terrell, Rockwall, Forney, Royse City, and North Texas.
      </p>
      <div className="mt-9 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onBid}
          className="inline-flex items-center gap-2 rounded-xl bg-amberForge px-6 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-champagne"
        >
          Request a GC Bid <ArrowRight className="h-4 w-4" />
        </button>
        <a
          href="#projects"
          className="inline-flex items-center gap-2 rounded-xl border border-champagne/30 bg-obsidian/60 px-5 py-3.5 text-sm font-semibold text-alabaster backdrop-blur transition hover:border-champagne"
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
    if (projectId !== undefined) setIntakeProjectId(projectId);
    setIntakePresetNonce((n) => n + 1);
    scrollToId("intake");
  };

  const filteredProjects =
    category === "All"
      ? GARDNER_PROJECTS
      : GARDNER_PROJECTS.filter((p) => p.category === category);

  const flagshipProjects = category === "All" ? filteredProjects.slice(0, 2) : [];
  const remainingProjects = category === "All" ? filteredProjects.slice(2) : filteredProjects;

  const getPrimaryArea = (p: GardnerProject) =>
    p.publishedFacts.find((f) => f.label.toLowerCase().includes("area"))?.value ?? null;

  return (
    <div className="min-h-screen bg-obsidian text-alabaster">
      <Navbar onJumpIntake={(track) => jumpToIntake(track)} />

      <main>
        {/* 1. Hero Make-Ready Scroll Film */}
        <ScrollFilm
          onPrimaryCta={() => jumpToIntake("gc-bid")}
          fallback={<StaticHero onBid={() => jumpToIntake("gc-bid")} />}
        />

        {/* 2. Architectural Credentials Strip (100% verified published facts) */}
        <section
          aria-label="Company credentials"
          className="border-y border-champagne/15 bg-obsidianSoft/95"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-white/[0.06] sm:grid-cols-4 sm:divide-y-0">
            <div className="px-5 py-6 sm:px-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-champagne">
                Established
              </p>
              <p className="mt-1.5 font-serif text-2xl font-semibold text-alabaster sm:text-3xl">
                {COMPANY.founded}
              </p>
              <p className="mt-0.5 text-xs text-steelText">Terrell &amp; DFW, Texas</p>
            </div>
            <div className="px-5 py-6 sm:px-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-champagne">
                Published Portfolio
              </p>
              <p className="mt-1.5 font-serif text-2xl font-semibold text-alabaster sm:text-3xl">
                {GARDNER_PROJECTS.length} Projects
              </p>
              <p className="mt-0.5 text-xs text-steelText">Industrial, Flex &amp; Commercial</p>
            </div>
            <div className="px-5 py-6 sm:px-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-champagne">
                Core Footprint
              </p>
              <p className="mt-1.5 font-serif text-2xl font-semibold text-alabaster sm:text-3xl">
                North Texas
              </p>
              <p className="mt-0.5 text-xs text-steelText">Terrell · Rockwall · Forney · Dallas</p>
            </div>
            <div className="px-5 py-6 sm:px-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-champagne">
                Development Partner
              </p>
              <p className="mt-1.5 font-serif text-2xl font-semibold text-champagne sm:text-3xl">
                ConTex
              </p>
              <p className="mt-0.5 text-xs text-steelText">Integrated Build &amp; Lease-Up</p>
            </div>
          </div>
        </section>

        {/* 3. Published Projects Showcase */}
        <section id="projects" className="relative bg-obsidian py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-champagne">
                  <span className="inline-block h-px w-7 bg-bronze" />
                  Selected Portfolio
                </p>
                <h2 className="mt-4 font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-alabaster sm:text-5xl">
                  Built Across North Texas{" "}
                  <span className="italic text-champagne">With Architectural Precision.</span>
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-steelText sm:text-[15px]">
                  Every project below is a verified Gardner Construction build across Terrell,
                  Rockwall, Forney, Royse City, Dallas, and surrounding DFW corridors.
                </p>
              </div>

              {/* Clean architectural category tabs */}
              <div
                role="tablist"
                aria-label="Filter projects by sector"
                className="flex flex-wrap gap-1.5"
              >
                {PROJECT_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategory(cat)}
                      className={
                        "rounded-lg border px-3.5 py-2 text-xs font-medium transition " +
                        (active
                          ? "border-champagne/70 bg-champagne/15 text-alabaster"
                          : "border-white/[0.08] bg-obsidianSoft/70 text-steelText hover:border-champagne/30 hover:text-alabaster")
                      }
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Asymmetric Flagship Pair (when showing All) */}
            {flagshipProjects.length > 0 && (
              <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
                {flagshipProjects.map((project) => {
                  const area = getPrimaryArea(project);
                  return (
                    <article
                      key={project.id}
                      className="group relative flex flex-col overflow-hidden rounded-2xl border border-champagne/20 bg-obsidianSoft shadow-architectural transition duration-500 hover:border-champagne/50"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slateDeep">
                        <img
                          src={project.image}
                          alt={project.canonicalName}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/25 to-transparent" />
                        <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-champagne/30 bg-obsidian/80 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-champagne backdrop-blur-md">
                            {project.category}
                          </span>
                          {area && (
                            <span className="rounded-full border border-white/15 bg-obsidian/80 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-alabaster backdrop-blur-md">
                              {area}
                            </span>
                          )}
                        </div>
                        <div className="absolute bottom-4 left-5 right-5">
                          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-champagne">
                            {project.locationLabel} · {project.statusLabel}
                          </p>
                          <h3 className="mt-1 font-serif text-3xl font-semibold text-alabaster">
                            {project.canonicalName}
                          </h3>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6">
                        <p className="text-sm leading-relaxed text-slate-300">{project.summary}</p>
                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveModalProject(project)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-champagne/35 bg-champagne/10 px-3.5 py-2 text-xs font-medium text-alabaster transition hover:border-champagne hover:bg-champagne/20"
                            >
                              Project Brief <ArrowRight className="h-3.5 w-3.5 text-champagne" />
                            </button>
                            <button
                              type="button"
                              onClick={() => jumpToExplorer(project.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-alabasterMuted transition hover:border-champagne/40 hover:text-alabaster"
                            >
                              <Layers className="h-3.5 w-3.5 text-champagne" />
                              3D Studio
                            </button>
                          </div>
                          {project.leasingLinkPublished && (
                            <a
                              href={CONTEX_SISTER_SITE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-champagne hover:underline"
                            >
                              Lease via ConTex <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Editorial Portfolio Grid */}
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {remainingProjects.map((project) => {
                const area = getPrimaryArea(project);
                return (
                  <article
                    key={project.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-obsidianSoft/80 transition duration-300 hover:border-champagne/40 hover:bg-slateCard/70"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slateDeep">
                      <img
                        src={project.image}
                        alt={project.canonicalName}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/15 to-transparent" />
                      <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5">
                        <span className="rounded-full border border-champagne/25 bg-obsidian/80 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-champagne backdrop-blur-md">
                          {project.category}
                        </span>
                      </div>
                      {area && (
                        <span className="absolute bottom-3 right-3.5 rounded-md border border-white/15 bg-obsidian/85 px-2.5 py-0.5 font-mono text-[10px] text-alabaster backdrop-blur-md">
                          {area}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-champagne">
                          {project.locationLabel}
                        </p>
                        <h3 className="mt-1.5 font-serif text-2xl font-semibold leading-snug text-alabaster">
                          {project.canonicalName}
                        </h3>
                        <p className="mt-1 text-xs text-steelText">{project.statusLabel}</p>
                        <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-300">
                          {project.summary}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                        <button
                          type="button"
                          onClick={() => setActiveModalProject(project)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-alabaster transition hover:text-champagne"
                        >
                          Project Brief <ArrowRight className="h-3.5 w-3.5 text-champagne" />
                        </button>
                        <button
                          type="button"
                          onClick={() => jumpToIntake("gc-bid", project.id)}
                          className="font-mono text-[10px] uppercase tracking-[0.14em] text-steelText transition hover:text-champagne"
                        >
                          Request Similar Bid
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Sticky Construction Process Storytelling */}
        <StickyDeliveryStory onRequestBid={() => jumpToIntake("gc-bid")} />

        {/* 5. Mid-Page 280-Frame Ground-Up Scroll Showcase */}
        <GroundUpScrollShowcase onRequestBid={() => jumpToIntake("gc-bid")} />

        {/* 6. Luxury Architectural 3D Studio */}
        <MassingExplorer3D
          selectedProjectId={selectedProjectId}
          onSelectProject={setSelectedProjectId}
        />

        {/* 7. Commercial GC Capabilities */}
        <section
          id="capabilities"
          className="border-t border-champagne/15 bg-obsidianSoft py-24 sm:py-32"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-champagne">
                <span className="inline-block h-px w-7 bg-bronze" />
                Core Delivery Disciplines
              </p>
              <h2 className="mt-4 font-serif text-4xl font-semibold leading-[1.06] tracking-tight text-alabaster sm:text-5xl">
                General Contracting Built for{" "}
                <span className="italic text-champagne">Commercial Performance.</span>
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {CAPABILITIES.map((cap, idx) => (
                <div
                  key={cap.title}
                  className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-obsidian/80 p-7 transition hover:border-champagne/35"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-champagne">
                        {cap.subtitle}
                      </span>
                      <span className="font-serif text-3xl font-semibold text-champagne/40">
                        0{idx + 1}
                      </span>
                    </div>
                    <h3 className="mt-4 font-serif text-2xl font-semibold text-alabaster">
                      {cap.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">
                      {cap.description}
                    </p>
                  </div>
                  <div className="mt-6 h-px w-full hairline-gold opacity-60" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Leadership Team */}
        <section id="team" className="border-t border-white/[0.08] bg-obsidian py-24 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-champagne">
                  <span className="inline-block h-px w-7 bg-bronze" />
                  Leadership &amp; Field Operations
                </p>
                <h2 className="mt-4 font-serif text-4xl font-semibold tracking-tight text-alabaster sm:text-5xl">
                  The Team Behind Every Site.
                </h2>
              </div>
              <p className="max-w-md text-sm text-steelText">
                Direct executive involvement from pre-construction estimating through field
                supervision and closeout.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TEAM.map((member) => (
                <div
                  key={member.name}
                  className="rounded-xl border border-white/[0.08] bg-obsidianSoft/75 px-5 py-4 transition hover:border-champagne/30"
                >
                  <p className="font-serif text-xl font-semibold text-alabaster">{member.name}</p>
                  <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-champagne/85">
                    {member.role}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 9. ConTex Development Partners Sister-Site Bridge */}
        <section
          id="contex-bridge"
          className="relative overflow-hidden border-t border-champagne/20 bg-obsidianSoft py-24 sm:py-28"
        >
          <div className="pointer-events-none absolute inset-0 bg-blueprint-radial" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="glass-studio overflow-hidden rounded-3xl border border-champagne/25 p-8 shadow-studio sm:p-12">
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-champagne">
                    <span className="inline-block h-px w-7 bg-bronze" />
                    Integrated Development &amp; Leasing Partnership
                  </p>
                  <h2 className="mt-4 font-serif text-4xl font-semibold leading-[1.06] text-alabaster sm:text-5xl">
                    Gardner Builds the Asset.{" "}
                    <span className="italic text-champagne">ConTex Leases the Space.</span>
                  </h2>
                  <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                    Looking to lease Class-A flex, retail, or industrial suites across Terrell,
                    Rockwall, Forney, and Dallas–Fort Worth? Visit our sister company ConTex
                    Development Partners for active availability, property tours, and turnkey
                    build-out coordination.
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <a
                      href={CONTEX_SISTER_SITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-amberForge px-6 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-champagne"
                    >
                      Visit ConTex Development Partners <ArrowUpRight className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => jumpToIntake("contex-lease")}
                      className="inline-flex items-center gap-2 rounded-xl border border-champagne/30 bg-obsidian/70 px-5 py-3.5 text-sm font-semibold text-alabaster transition hover:border-champagne"
                    >
                      Submit Leasing Inquiry <ArrowRight className="h-4 w-4 text-champagne" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                  <div className="rounded-2xl border border-white/[0.08] bg-obsidian/75 p-5">
                    <div className="flex items-center gap-2.5 text-champagne">
                      <Building2 className="h-4 w-4" />
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
                        For Owners &amp; Developers
                      </span>
                    </div>
                    <p className="mt-2 font-serif text-xl font-semibold text-alabaster">
                      Ground-Up General Contracting
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-steelText">
                      Upload plans or request a commercial GC bid for industrial parks, tilt-wall
                      warehouses, schools, and medical facilities.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-obsidian/75 p-5">
                    <div className="flex items-center gap-2.5 text-champagne">
                      <FileUp className="h-4 w-4" />
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
                        For Tenants &amp; Brokers
                      </span>
                    </div>
                    <p className="mt-2 font-serif text-xl font-semibold text-alabaster">
                      Direct Leasing &amp; Finish-Out
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-steelText">
                      Explore available flex suites through ConTex and align custom interior
                      finish-out directly with Gardner&apos;s field team.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 10. Pre-Construction, Bid & Leasing Intake Desk */}
        <CrossBrandIntake
          selectedTrack={selectedTrack}
          onSelectTrack={setSelectedTrack}
          selectedProjectId={intakeProjectId}
          onSelectProjectId={setIntakeProjectId}
          presetNonce={intakePresetNonce}
        />

        {/* 11. Direct Office Contact Strip */}
        <section id="contact" className="border-t border-white/[0.08] bg-obsidianSoft py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-obsidian/70 p-5">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-champagne" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-champagne">
                    Headquarters
                  </p>
                  <p className="mt-1 text-sm font-medium text-alabaster">{COMPANY.address}</p>
                  <p className="mt-0.5 text-xs text-steelText">Serving Terrell &amp; Greater DFW</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-obsidian/70 p-5">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-champagne" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-champagne">
                    Direct Line
                  </p>
                  <a
                    href={COMPANY.phoneHref}
                    className="mt-1 block text-sm font-medium text-alabaster hover:text-champagne"
                  >
                    {COMPANY.phone}
                  </a>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-steelText">
                    <Clock className="h-3 w-3 text-champagne/70" />
                    {COMPANY.hours}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-obsidian/70 p-5">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-champagne" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-champagne">
                    Estimating &amp; Inquiries
                  </p>
                  <a
                    href={`mailto:${COMPANY.email}`}
                    className="mt-1 block text-sm font-medium text-alabaster hover:text-champagne"
                  >
                    {COMPANY.email}
                  </a>
                  <a
                    href={CONTEX_SISTER_SITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-xs text-champagne hover:underline"
                  >
                    ConTex Leasing Portal <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Architectural Footer */}
      <footer className="border-t border-champagne/15 bg-obsidian py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src={assetUrl("/brand/gardner-logo-white.png")}
              alt="Gardner Construction"
              className="h-7 w-auto opacity-90"
            />
            <span className="text-xs text-steelText">
              © {new Date().getFullYear()} {COMPANY.legalName} · Terrell, TX
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-steelText">
            <a href="#projects" className="hover:text-champagne">
              Projects
            </a>
            <a href="#methodology" className="hover:text-champagne">
              Methodology
            </a>
            <a href="#explorer" className="hover:text-champagne">
              3D Studio
            </a>
            <a
              href={CONTEX_SISTER_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-champagne hover:underline"
            >
              ConTex Development Partners <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>

      {/* Project Brief Modal */}
      {activeModalProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeModalProject.canonicalName}
          onClick={() => setActiveModalProject(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-champagne/30 bg-obsidianSoft shadow-studio"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-slateDeep">
              <img
                src={activeModalProject.image}
                alt={activeModalProject.canonicalName}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidianSoft via-obsidianSoft/20 to-transparent" />
              <button
                type="button"
                aria-label="Close project brief"
                onClick={() => setActiveModalProject(null)}
                className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-obsidian/80 text-alabaster backdrop-blur transition hover:border-champagne"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-4 left-6 right-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-champagne">
                  {activeModalProject.category} · {activeModalProject.locationLabel}
                </p>
                <h3 className="mt-1 font-serif text-3xl font-semibold text-alabaster">
                  {activeModalProject.canonicalName}
                </h3>
              </div>
            </div>

            <div className="p-6">
              <p className="text-sm leading-relaxed text-slate-300">
                {activeModalProject.summary}
              </p>

              <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-5 sm:grid-cols-3">
                {activeModalProject.publishedFacts.map((fact) => (
                  <div
                    key={fact.label}
                    className="rounded-xl border border-white/[0.06] bg-obsidian/70 p-3"
                  >
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-steelText">
                      {fact.label}
                    </dt>
                    <dd className="mt-1 text-xs font-semibold text-alabaster">{fact.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => jumpToIntake("gc-bid", activeModalProject.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amberForge px-4 py-2.5 text-xs font-semibold text-obsidian transition hover:bg-champagne"
                  >
                    Request Similar GC Bid <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToExplorer(activeModalProject.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-champagne/30 bg-obsidian/70 px-4 py-2.5 text-xs font-medium text-alabaster transition hover:border-champagne"
                  >
                    <Layers className="h-3.5 w-3.5 text-champagne" />
                    Inspect in 3D Studio
                  </button>
                </div>
                {activeModalProject.leasingLinkPublished && (
                  <a
                    href={CONTEX_SISTER_SITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-champagne hover:underline"
                  >
                    Lease via ConTex <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
