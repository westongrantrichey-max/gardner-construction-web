import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Layers, Sparkles } from "lucide-react";
import { assetUrl } from "../lib/assetUrl";

const TOTAL_FRAMES = 280;
const ANCHOR_FRAMES = [1, 35, 70, 105, 140, 175, 210, 245, 280];

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

const frameUrl = (index1Based: number) =>
  assetUrl(`/film/ground-up-frames/frame-${String(Math.min(TOTAL_FRAMES, Math.max(1, Math.round(index1Based)))).padStart(4, "0")}.webp`);

interface BuildStage {
  id: string;
  num: string;
  title: string;
  shortLabel: string;
  /** Scroll progress [0..1] midpoint for jumping directly to this stage. */
  jumpProgress: number;
  range: [number, number];
  sheet: string;
  summary: string;
  highlights: string[];
}

const STAGES: BuildStage[] = [
  {
    id: "site-foundations",
    num: "01",
    title: "Site Work & Foundations",
    shortLabel: "Site & Foundations",
    jumpProgress: 0.04,
    range: [0, 0.25],
    sheet: "PHASE 01 · CIVIL & SUBGRADE",
    summary:
      "Blueprint coordination, mass grading, underground utilities, storm drainage, drilled piers, and engineered commercial slab preparation.",
    highlights: ["Blueprint Layout", "Civil & Utilities", "Engineered Slab"],
  },
  {
    id: "concrete-tiltwall",
    num: "02",
    title: "Concrete & Tilt-Wall",
    shortLabel: "Concrete & Tilt-Wall",
    jumpProgress: 0.34,
    range: [0.25, 0.5],
    sheet: "PHASE 02 · SLAB & PANELS",
    summary:
      "High-load commercial flatwork, tilt-wall panel pours and crane lifts, masonry shells, and heavy-duty concrete paving aprons.",
    highlights: ["Tilt-Wall Panels", "Commercial Flatwork", "Truck & Parking Aprons"],
  },
  {
    id: "structural-steel",
    num: "03",
    title: "Structural Steel",
    shortLabel: "Structural Steel",
    jumpProgress: 0.62,
    range: [0.5, 0.75],
    sheet: "PHASE 03 · RED-IRON & DRY-IN",
    summary:
      "Red-iron structural steel framing, bar joists, metal roof decking, exterior wall cladding, and full building envelope dry-in.",
    highlights: ["Red-Iron Erection", "Bar Joists & Decking", "Envelope Dry-In"],
  },
  {
    id: "finished-campus",
    num: "04",
    title: "Finished Commercial Campus",
    shortLabel: "Finished Campus",
    jumpProgress: 0.94,
    range: [0.75, 1.01],
    sheet: "PHASE 04 · TURNKEY DELIVERY",
    summary:
      "Architectural stone and metal facades, glass storefronts, MEP commissioning, striping, landscaping, and certificate-of-occupancy handoff.",
    highlights: ["Storefront & MEP", "Final Striping", "Turnkey Handoff"],
  },
];

function getStageIndex(progress: number): number {
  const p = clamp(progress, 0, 1);
  for (let i = 0; i < STAGES.length; i++) {
    if (p >= STAGES[i].range[0] && p < STAGES[i].range[1]) return i;
  }
  return STAGES.length - 1;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih || !w || !h) return;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (w - dw) * 0.5;
  const dy = (h - dh) * 0.5;
  ctx.drawImage(img, dx, dy, dw, dh);
}

interface GroundUpScrollShowcaseProps {
  onRequestBid: () => void;
}

export const GroundUpScrollShowcase: React.FC<GroundUpScrollShowcaseProps> = ({ onRequestBid }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const framesRef = useRef<(HTMLImageElement | null)[]>(new Array(TOTAL_FRAMES).fill(null));
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);
  const preloadStartedRef = useRef(false);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [displayPct, setDisplayPct] = useState(0);
  const [loadedFrames, setLoadedFrames] = useState(0);

  // Detect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const drawFrameIndex = useCallback((frame0Based: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const frames = framesRef.current;
    const clamped = Math.min(TOTAL_FRAMES - 1, Math.max(0, frame0Based));

    let img = frames[clamped];
    if (!img || !img.complete || !img.naturalWidth) {
      // Search outward for nearest loaded frame so there is never a blank frame
      for (let d = 1; d < TOTAL_FRAMES; d++) {
        const prev = clamped - d >= 0 ? frames[clamped - d] : null;
        if (prev && prev.complete && prev.naturalWidth) {
          img = prev;
          break;
        }
        const next = clamped + d < TOTAL_FRAMES ? frames[clamped + d] : null;
        if (next && next.complete && next.naturalWidth) {
          img = next;
          break;
        }
      }
    }
    if (!img || !img.complete || !img.naturalWidth) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(1, Math.round(rect.width * dpr));
    const ch = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    drawCover(ctx, img, cw, ch);
  }, []);

  // Load a single 1-based frame index
  const loadSingleFrame = useCallback(
    (index1Based: number): Promise<void> =>
      new Promise((resolve) => {
        const idx0 = index1Based - 1;
        if (framesRef.current[idx0]) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          framesRef.current[idx0] = img;
          setLoadedFrames((c) => c + 1);
          if (lastDrawnFrameRef.current === -1 || Math.abs(idx0 - lastDrawnFrameRef.current) <= 4) {
            const targetIdx = Math.round(currentProgressRef.current * (TOTAL_FRAMES - 1));
            drawFrameIndex(targetIdx);
            lastDrawnFrameRef.current = targetIdx;
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = frameUrl(index1Based);
      }),
    [drawFrameIndex]
  );

  // Immediately load anchor frames so first paint is instant
  useEffect(() => {
    let cancelled = false;
    void Promise.all(ANCHOR_FRAMES.map((n) => (cancelled ? Promise.resolve() : loadSingleFrame(n)))).then(() => {
      if (!cancelled) {
        drawFrameIndex(Math.round(currentProgressRef.current * (TOTAL_FRAMES - 1)));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadSingleFrame, drawFrameIndex]);

  // Progressively preload all 280 frames when section approaches viewport
  useEffect(() => {
    if (reducedMotion) return;
    const el = sectionRef.current;
    if (!el) return;

    let cancelled = false;
    const startFullPreload = async () => {
      if (preloadStartedRef.current) return;
      preloadStartedRef.current = true;

      const anchorSet = new Set(ANCHOR_FRAMES);
      const pass1: number[] = [];
      const pass2: number[] = [];
      for (let i = 1; i <= TOTAL_FRAMES; i++) {
        if (anchorSet.has(i)) continue;
        if (i % 2 === 1) pass1.push(i);
        else pass2.push(i);
      }

      const queue = [...pass1, ...pass2];
      const BATCH = 8;
      for (let i = 0; i < queue.length; i += BATCH) {
        if (cancelled) break;
        await Promise.all(queue.slice(i, i + BATCH).map((n) => loadSingleFrame(n)));
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void startFullPreload();
          observer.disconnect();
        }
      },
      { rootMargin: "1400px 0px" }
    );
    observer.observe(el);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [reducedMotion, loadSingleFrame]);

  // Scroll tracking + 60fps requestAnimationFrame lerp loop
  useEffect(() => {
    if (reducedMotion) return;
    const el = sectionRef.current;
    if (!el) return;

    const updateTargetFromScroll = () => {
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const scrolled = clamp(-rect.top / scrollable, 0, 1);
      targetProgressRef.current = scrolled;
    };

    updateTargetFromScroll();
    window.addEventListener("scroll", updateTargetFromScroll, { passive: true });
    window.addEventListener("resize", updateTargetFromScroll, { passive: true });

    let rafId = 0;
    let lastStage = -1;
    let lastPct = -1;

    const tick = () => {
      const target = targetProgressRef.current;
      const prev = currentProgressRef.current;
      const diff = target - prev;
      const next = Math.abs(diff) < 0.0005 ? target : prev + diff * 0.16;
      currentProgressRef.current = next;

      const frameIdx = Math.round(next * (TOTAL_FRAMES - 1));
      if (frameIdx !== lastDrawnFrameRef.current) {
        drawFrameIndex(frameIdx);
        lastDrawnFrameRef.current = frameIdx;
      }

      const stageIdx = getStageIndex(next);
      if (stageIdx !== lastStage) {
        lastStage = stageIdx;
        setActiveStageIdx(stageIdx);
      }

      const pct = Math.round(next * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        setDisplayPct(pct);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateTargetFromScroll);
      window.removeEventListener("resize", updateTargetFromScroll);
    };
  }, [reducedMotion, drawFrameIndex]);

  // Redraw canvas on resize
  useEffect(() => {
    const onResize = () => {
      const idx = Math.round(currentProgressRef.current * (TOTAL_FRAMES - 1));
      drawFrameIndex(idx);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [drawFrameIndex]);

  const jumpToStage = (stage: BuildStage, idx: number) => {
    if (reducedMotion) {
      setActiveStageIdx(idx);
      const frameIdx = Math.round(stage.jumpProgress * (TOTAL_FRAMES - 1));
      currentProgressRef.current = stage.jumpProgress;
      targetProgressRef.current = stage.jumpProgress;
      setDisplayPct(Math.round(stage.jumpProgress * 100));
      drawFrameIndex(frameIdx);
      return;
    }
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sectionTopDoc = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetY = sectionTopDoc + scrollable * stage.jumpProgress;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const activeStage = STAGES[activeStageIdx] ?? STAGES[0];
  const reducedMotionFrameIdx = Math.max(
    1,
    Math.min(TOTAL_FRAMES, Math.round(activeStage.jumpProgress * (TOTAL_FRAMES - 1)) + 1)
  );

  return (
    <section
      id="build-process"
      ref={sectionRef}
      data-testid="ground-up-showcase"
      aria-label="Ground-Up Build Process Scroll Showcase"
      className={[
        "relative border-t border-slateBorder/80 bg-obsidian",
        reducedMotion ? "py-16" : "min-h-[280vh] sm:min-h-[340vh]",
      ].join(" ")}
    >
      <div
        className={[
          reducedMotion
            ? "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
            : "sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden bg-obsidian",
        ].join(" ")}
      >
        {/* Background Scrubbing Canvas (or static frame for reduced motion) */}
        {!reducedMotion ? (
          <>
            <canvas
              ref={canvasRef}
              data-testid="ground-up-canvas"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/85 via-obsidian/20 to-obsidian/92" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-obsidian/70 via-transparent to-obsidian/35" />
          </>
        ) : (
          <div className="relative mb-6 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slateBorder bg-slateCard">
            <img
              src={frameUrl(reducedMotionFrameIdx)}
              alt={`${activeStage.title} — illustrative ground-up build stage`}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {/* Top Header Overlay */}
        <div
          className={[
            "relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8",
            reducedMotion ? "" : "pt-20 sm:pt-24",
          ].join(" ")}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-amberGlow">
                <Layers className="h-3.5 w-3.5" />
                <span>Ground-Up Build Process · Scroll Scrubbing</span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                From Raw Site to Turnkey Commercial Campus
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="ground-up-illustrative-badge"
                className="inline-flex items-center gap-1.5 rounded-full border border-amberForge/45 bg-obsidian/80 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-amberGlow backdrop-blur-sm"
              >
                <Sparkles className="h-3 w-3" />
                Illustrative Showcase · Example Sequence
              </span>
              {!reducedMotion && (
                <span
                  data-testid="ground-up-progress-readout"
                  className="rounded-full border border-slateBorder bg-obsidian/80 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-200 backdrop-blur-sm"
                >
                  Stage {activeStage.num} / 04 · {displayPct}%
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Stage Card + 4-Stage Interactive Scrubber Rail */}
        <div
          className={[
            "relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8",
            reducedMotion ? "mt-6" : "pb-6 sm:pb-8",
          ].join(" ")}
        >
          <div className="rounded-2xl border border-slateBorder/90 bg-obsidian/85 p-4 shadow-architectural backdrop-blur-md sm:p-6">
            <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-md bg-amberForge px-2 py-0.5 font-mono text-xs font-bold text-obsidian">
                    {activeStage.num}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-amberGlow">
                    {activeStage.sheet}
                  </span>
                </div>
                <h3
                  data-testid="ground-up-stage-title"
                  className="mt-2 font-display text-xl font-bold text-white sm:text-2xl"
                >
                  {activeStage.title}
                </h3>
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {activeStage.summary}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeStage.highlights.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-slateBorder bg-slateDeep/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-200"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col items-stretch justify-end gap-2 sm:flex-row lg:col-span-4 lg:flex-col">
                <button
                  type="button"
                  onClick={onRequestBid}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-amberForge px-4 py-2.5 text-xs font-semibold text-obsidian transition hover:bg-amberGlow sm:text-sm"
                >
                  <span>Start a Ground-Up Bid</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                {!reducedMotion && (
                  <div className="text-center font-mono text-[10px] uppercase tracking-wider text-steelText lg:text-right">
                    {loadedFrames >= TOTAL_FRAMES
                      ? `All ${TOTAL_FRAMES} cinema frames ready`
                      : `Scroll to scrub · ${Math.min(TOTAL_FRAMES, loadedFrames)}/${TOTAL_FRAMES} frames cached`}
                  </div>
                )}
              </div>
            </div>

            {/* 4-Stage Progress Bar & Jump Buttons */}
            <div className="mt-4 border-t border-slateBorder/70 pt-3.5">
              <div className="h-1 w-full overflow-hidden rounded-full bg-slateDeep">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amberForge to-amberGlow transition-[width] duration-75"
                  style={{ width: `${Math.max(4, reducedMotion ? ((activeStageIdx + 1) / STAGES.length) * 100 : displayPct)}%` }}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {STAGES.map((stage, idx) => {
                  const isActive = idx === activeStageIdx;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => jumpToStage(stage, idx)}
                      aria-current={isActive ? "step" : undefined}
                      className={[
                        "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition",
                        isActive
                          ? "border-amberForge bg-amberForge/15 text-white"
                          : "border-slateBorder/80 bg-slateDeep/60 text-slate-300 hover:border-slate-500 hover:text-white",
                      ].join(" ")}
                    >
                      <span
                        className={[
                          "font-mono text-[11px] font-bold",
                          isActive ? "text-amberGlow" : "text-steelText",
                        ].join(" ")}
                      >
                        {stage.num}
                      </span>
                      <span className="truncate text-[11px] font-medium sm:text-xs">
                        {stage.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
