import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { assetUrl } from "../lib/assetUrl";
import { CONTEX_SISTER_SITE_URL } from "../lib/contexOsSync";

interface DeliveryMilestone {
  num: string;
  shortLabel: string;
  phase: string;
  title: string;
  summary: string;
  frame: string;
  frameCaption: string;
  focusMetricLabel: string;
  focusMetricValue: string;
  deliverables: string[];
}

const MILESTONES: DeliveryMilestone[] = [
  {
    num: "01",
    shortLabel: "Pre-Con",
    phase: "Phase 01 · Mobilization",
    title: "Pre-Construction & Site Engineering",
    summary:
      "Every commercial park begins with disciplined feasibility, civil engineering coordination, and constructability review. We align grading, drainage, fire lanes, and utility corridors before the first earthmover touches the pad.",
    frame: assetUrl("/film/ground-up-frames/frame-0018.webp"),
    frameCaption: "Illustrative Sequence · Site Clearing & Civil Pad Prep",
    focusMetricLabel: "Field Focus",
    focusMetricValue: "Civil Grading, Geotech & Municipal Permitting",
    deliverables: [
      "Civil grading, detention & storm-drainage layout",
      "Geotechnical verification & utility corridor staking",
      "Pre-construction schedule & trade partner buyout",
    ],
  },
  {
    num: "02",
    shortLabel: "Concrete",
    phase: "Phase 02 · Substructure",
    title: "Concrete, Foundations & Tilt-Wall",
    summary:
      "From heavy-duty industrial slabs and reinforced truck aprons to site-cast tilt-wall panels, our field teams execute tight tolerances built for high-load commercial and manufacturing operations across North Texas soils.",
    frame: assetUrl("/film/ground-up-frames/frame-0092.webp"),
    frameCaption: "Illustrative Sequence · Slab Pour & Concrete Foundations",
    focusMetricLabel: "Field Focus",
    focusMetricValue: "Foundations, Heavy Slabs & Tilt-Wall Panels",
    deliverables: [
      "Drilled piers, grade beams & reinforced industrial slabs",
      "Casting beds, embedded plates & crane-set concrete panels",
      "Heavy-load truck courts, dock pits & perimeter curbing",
    ],
  },
  {
    num: "03",
    shortLabel: "Steel",
    phase: "Phase 03 · Vertical Shell",
    title: "Structural Steel & Architectural Envelope",
    summary:
      "Wide-flange columns, clear-span roof joists, insulated exterior wall systems, and clean glass storefront entries come together on a tightly sequenced critical path—delivering lasting architectural presence.",
    frame: assetUrl("/film/ground-up-frames/frame-0182.webp"),
    frameCaption: "Illustrative Sequence · Structural Steel & Shell Framing",
    focusMetricLabel: "Field Focus",
    focusMetricValue: "Clear-Span Steel, Storefront Glass & TPO Roof",
    deliverables: [
      "Wide-flange steel columns, girders & open-web bar joists",
      "Architectural storefront glazing & insulated wall panels",
      "TPO roof assembly, dock-high doors & MEP rough-in",
    ],
  },
  {
    num: "04",
    shortLabel: "Delivery",
    phase: "Phase 04 · Closeout & Leasing",
    title: "Turnkey Delivery & ConTex Leasing Handoff",
    summary:
      "Final commissioning, municipal inspections, and Certificate of Occupancy transition directly into ConTex Development Partners—so owners and tenants move from finished construction into leased operations without friction.",
    frame: assetUrl("/film/ground-up-frames/frame-0274.webp"),
    frameCaption: "Illustrative Sequence · Completed Commercial Flex Campus",
    focusMetricLabel: "Field Focus",
    focusMetricValue: "Commissioning, C of O & ConTex Lease-Up",
    deliverables: [
      "Systems commissioning, punch-list closeout & C of O",
      "Seamless handoff to ConTex Development Partners leasing",
      "Tenant finish-out coordination for incoming DFW businesses",
    ],
  },
];

interface StickyDeliveryStoryProps {
  onRequestBid: () => void;
}

export const StickyDeliveryStory: React.FC<StickyDeliveryStoryProps> = ({ onRequestBid }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const cards = cardRefs.current.filter((el): el is HTMLElement => Boolean(el));
    if (!cards.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const idx = Number(visible[0].target.getAttribute("data-stage-index"));
          if (!Number.isNaN(idx)) setActiveIndex(idx);
        }
      },
      {
        rootMargin: "-26% 0px -38% 0px",
        threshold: [0.15, 0.4, 0.7],
      }
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  const active = MILESTONES[activeIndex] ?? MILESTONES[0];

  const jumpToMilestone = (idx: number) => {
    setActiveIndex(idx);
    const el = cardRefs.current[idx];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <section
      id="methodology"
      className="relative border-t border-champagne/15 bg-obsidianSoft py-24 sm:py-32"
    >
      <div className="pointer-events-none absolute inset-0 bg-blueprint-radial opacity-70" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left pinned architectural sticky rail */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
            <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-champagne">
              <span className="inline-block h-px w-7 bg-bronze" />
              Construction Methodology
            </p>
            <h2 className="mt-4 font-serif text-4xl font-semibold leading-[1.06] tracking-tight text-alabaster sm:text-5xl">
              Four Disciplined Stages{" "}
              <span className="italic text-champagne">From Dirt to Occupancy.</span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-steelText sm:text-[15px]">
              General contracting engineered for North Texas developers and commercial owners—with
              field accountability at every structural milestone.
            </p>

            {/* Pinned visual plate (desktop & tablet preview) */}
            <div className="mt-8 overflow-hidden rounded-2xl border border-champagne/20 bg-obsidian shadow-studio">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-obsidian">
                {MILESTONES.map((m, i) => (
                  <img
                    key={m.num}
                    src={m.frame}
                    alt={m.title}
                    loading={i === 0 ? "eager" : "lazy"}
                    className={
                      "absolute inset-0 h-full w-full object-cover transition-all duration-700 " +
                      (i === activeIndex
                        ? "scale-100 opacity-100"
                        : "scale-[1.03] opacity-0 pointer-events-none")
                    }
                  />
                ))}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/20 to-transparent" />
                <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-champagne/25 bg-obsidian/80 px-3 py-1 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-champagne">
                    Stage {active.num} / 04
                  </span>
                </div>
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-alabasterMuted">
                      {active.frameCaption}
                    </p>
                    <p className="mt-0.5 font-display text-sm font-semibold text-alabaster">
                      {active.title}
                    </p>
                  </div>
                </div>
              </div>

              {/* Active architectural spec bar */}
              <div className="border-t border-white/[0.08] px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-steelText">
                    {active.focusMetricLabel}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-champagne">
                    DFW Commercial GC
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-alabaster">
                  {active.focusMetricValue}
                </p>
              </div>
            </div>

            {/* Vertical stage selector / progress rail */}
            <div className="mt-6 hidden lg:block">
              <div className="grid grid-cols-4 gap-2">
                {MILESTONES.map((m, idx) => {
                  const isCurrent = idx === activeIndex;
                  const isPast = idx < activeIndex;
                  return (
                    <button
                      key={m.num}
                      type="button"
                      onClick={() => jumpToMilestone(idx)}
                      className={
                        "group rounded-lg border px-2.5 py-2 text-left transition " +
                        (isCurrent
                          ? "border-champagne/60 bg-champagne/10 text-alabaster"
                          : "border-white/[0.08] bg-obsidian/60 text-steelText hover:border-champagne/30 hover:text-alabaster")
                      }
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-semibold tracking-widest text-champagne">
                          {m.num}
                        </span>
                        <span
                          className={
                            "h-1 w-6 rounded-full transition-colors " +
                            (isCurrent
                              ? "bg-champagne"
                              : isPast
                                ? "bg-bronze/60"
                                : "bg-white/10")
                          }
                        />
                      </div>
                      <p className="mt-1 truncate text-[11px] font-medium">
                        {m.shortLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right scrolling architectural milestones */}
          <div className="space-y-8 lg:col-span-7 lg:space-y-12">
            {MILESTONES.map((milestone, idx) => {
              const isActive = idx === activeIndex;
              return (
                <article
                  key={milestone.num}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  data-stage-index={idx}
                  onClick={() => setActiveIndex(idx)}
                  className={
                    "group relative rounded-2xl border p-6 transition-all duration-500 sm:p-9 " +
                    (isActive
                      ? "border-champagne/40 bg-slateCard/90 shadow-studio"
                      : "border-white/[0.08] bg-obsidian/70 hover:border-champagne/25")
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-champagne">
                      {milestone.phase}
                    </span>
                    <span
                      className={
                        "font-serif text-4xl font-semibold leading-none transition-colors " +
                        (isActive ? "text-champagne" : "text-white/15 group-hover:text-champagne/40")
                      }
                    >
                      {milestone.num}
                    </span>
                  </div>

                  <h3 className="mt-4 font-serif text-2xl font-semibold tracking-tight text-alabaster sm:text-3xl">
                    {milestone.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                    {milestone.summary}
                  </p>

                  {/* Mobile inline image plate */}
                  <div className="mt-5 overflow-hidden rounded-xl border border-white/[0.08] lg:hidden">
                    <img
                      src={milestone.frame}
                      alt={milestone.title}
                      loading="eager"
                      className="aspect-[16/9] w-full object-cover"
                    />
                  </div>

                  <div className="mt-6 border-t border-white/[0.08] pt-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-steelText">
                      Key Architectural &amp; Field Deliverables
                    </p>
                    <ul className="mt-3.5 space-y-2.5">
                      {milestone.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-alabasterMuted"
                        >
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-champagne/40 bg-champagne/10 text-champagne">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {idx === MILESTONES.length - 1 && (
                    <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-6">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRequestBid();
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-amberForge px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-obsidian transition hover:bg-champagne"
                      >
                        Start Pre-Construction <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <a
                        href={CONTEX_SISTER_SITE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-champagne/30 bg-obsidian/70 px-4 py-2.5 text-xs font-medium text-alabaster transition hover:border-champagne hover:text-champagne"
                      >
                        Explore ConTex Leasing <ArrowUpRight className="h-3.5 w-3.5 text-champagne" />
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
