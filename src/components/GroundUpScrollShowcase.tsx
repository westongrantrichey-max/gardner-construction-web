import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { assetUrl } from "../lib/assetUrl";

const TOTAL_FRAMES = 280;
const ANCHOR_FRAMES = [1, 35, 70, 105, 140, 175, 210, 245, 280];

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

const frameUrl = (index1Based: number) =>
  assetUrl(
    `/film/ground-up-frames/frame-${String(
      Math.min(TOTAL_FRAMES, Math.max(1, Math.round(index1Based)))
    ).padStart(4, "0")}.webp`
  );

interface BuildStage {
  id: string;
  num: string;
  title: string;
  shortLabel: string;
  jumpProgress: number;
  range: [number, number];
  sheet: string;
  summary: string;
}

const STAGES: BuildStage[] = [
  {
    id: "site-foundations",
    num: "01",
    title: "Site Work & Foundations",
    shortLabel: "Site & Foundations",
    jumpProgress: 0.04,
    range: [0, 0.25],
    sheet: "CIVIL & SUBGRADE",
    summary:
      "Mass grading, underground utilities, storm drainage, drilled piers, and engineered commercial slab prep.",
  },
  {
    id: "concrete-tiltwall",
    num: "02",
    title: "Concrete & Tilt-Wall",
    shortLabel: "Concrete & Tilt-Wall",
    jumpProgress: 0.34,
    range: [0.25, 0.5],
    sheet: "SLAB & PANELS",
    summary:
      "High-load commercial flatwork, tilt-wall panel pours and crane lifts, masonry shells, and heavy-duty paving aprons.",
  },
  {
    id: "structural-steel",
    num: "03",
    title: "Structural Steel",
    shortLabel: "Structural Steel",
    jumpProgress: 0.62,
    range: [0.5, 0.75],
    sheet: "RED-IRON & DRY-IN",
    summary:
      "Red-iron structural steel framing, bar joists, metal roof decking, exterior cladding, and full envelope dry-in.",
  },
  {
    id: "finished-campus",
    num: "04",
    title: "Finished Commercial Campus",
    shortLabel: "Finished Campus",
    jumpProgress: 0.94,
    range: [0.75, 1.01],
    sheet: "TURNKEY DELIVERY",
    summary:
      "Architectural stone and metal facades, glass storefronts, MEP commissioning, striping, and certificate-of-occupancy handoff.",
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

export const GroundUpScrollShowcase: React.FC<GroundUpScrollShowcaseProps> = ({
  onRequestBid,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const framesRef = useRef<(HTMLImageElement | null)[]>(
    new Array(TOTAL_FRAMES).fill(null)
  );
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);
  const preloadStartedRef = useRef(false);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [displayPct, setDisplayPct] = useState(0);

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
          if (
            lastDrawnFrameRef.current === -1 ||
            Math.abs(idx0 - lastDrawnFrameRef.current) <= 4
          ) {
            const targetIdx = Math.round(
              currentProgressRef.current * (TOTAL_FRAMES - 1)
            );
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

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      ANCHOR_FRAMES.map((n) =>
        cancelled ? Promise.resolve() : loadSingleFrame(n)
      )
    ).then(() => {
      if (!cancelled) {
        drawFrameIndex(
          Math.round(currentProgressRef.current * (TOTAL_FRAMES - 1))
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadSingleFrame, drawFrameIndex]);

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
        await Promise.all(
          queue.slice(i, i + BATCH).map((n) => loadSingleFrame(n))
        );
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

  const jumpToStage = (stage: BuildStage, idx: number) => {
    if (reducedMotion) {
      setActiveStageIdx(idx);
      const frameIdx = Math.round(stage.jumpProgress * (TOTAL_FRAMES - 1));
      currentProgressRef.current = stage.jumpProgress;
      targetProgressRef.current = stage.jumpProgress;
      drawFrameIndex(frameIdx);
      return;
    }
    const el = sectionRef.current;
    if (!el) return;
    const sectionTop = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: sectionTop + stage.jumpProgress * scrollable,
      behavior: "smooth",
    });
  };

  const activeStage = STAGES[activeStageIdx] ?? STAGES[0];
  const progressWidth = Math.max(
    4,
    reducedMotion ? ((activeStageIdx + 1) / STAGES.length) * 100 : displayPct
  );

  return (
    <section
      id="build-process"
      ref={sectionRef}
      aria-label="Ground-Up Build Process"
      className={
        reducedMotion
          ? "relative border-t border-champagne/15 bg-obsidian"
          : "relative h-[340vh] border-t border-white/[0.08] bg-obsidian"
      }
    >
      <div
        className={
          reducedMotion
            ? "relative min-h-[82vh] w-full overflow-hidden"
            : "sticky top-0 h-[100svh] w-full overflow-hidden"
        }
      >
        {/* Full-bleed construction frame canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full bg-obsidian"
        />

        {/* Editorial architectural scrims: clear center for footage, deep legible bands top & bottom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(11,15,20,0.86) 0%, rgba(11,15,20,0.34) 24%, rgba(11,15,20,0.08) 46%, rgba(11,15,20,0.58) 72%, rgba(11,15,20,0.96) 100%)",
          }}
        />

        {/* Foreground layout */}
        <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-between px-4 pb-6 pt-20 sm:px-6 sm:pb-8 sm:pt-24 lg:px-8">
          {/* Minimal editorial top header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-amberGlow">
                <span className="inline-block h-px w-6 bg-amberForge" />
                Ground-Up Build Process
              </p>
              <h2 className="mt-2 max-w-2xl font-serif text-3xl font-semibold leading-[1.08] tracking-tight text-white drop-shadow sm:text-4xl lg:text-[2.6rem]">
                From Raw Site to Turnkey Campus
              </h2>
            </div>

            <div className="flex items-center gap-4 text-right font-mono text-[11px] uppercase tracking-[0.16em] text-slate-300/90">
              <span className="text-white/65">Illustrative Build Sequence</span>
              <span className="h-3 w-px bg-white/20" />
              <span className="font-semibold text-amberGlow">
                {activeStage.num} / 04
              </span>
            </div>
          </div>

          {/* Sleek low-profile bottom HUD so footage commands the viewport */}
          <div className="mt-auto">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-xl">
                <div className="flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-amberGlow">
                  <span>Phase {activeStage.num}</span>
                  <span className="text-white/35">·</span>
                  <span className="text-slate-300">{activeStage.sheet}</span>
                </div>
                <h3 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-white sm:text-3xl">
                  {activeStage.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-200/90 sm:text-[15px]">
                  {activeStage.summary}
                </p>
              </div>

              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={onRequestBid}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-amberForge px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-obsidian shadow-lg shadow-amberForge/15 transition hover:bg-amberGlow"
                >
                  <span>Start a Ground-Up Bid</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Clean architectural 4-stage timeline rail */}
            <div className="mt-6">
              <div className="h-[2px] w-full overflow-hidden bg-white/15">
                <div
                  className="h-full bg-gradient-to-r from-amberForge to-amberGlow transition-[width] duration-75"
                  style={{ width: `${progressWidth}%` }}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
                {STAGES.map((stage, idx) => {
                  const isActive = idx === activeStageIdx;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => jumpToStage(stage, idx)}
                      aria-current={isActive ? "step" : undefined}
                      className={[
                        "group flex items-center gap-2.5 border-t pt-2.5 text-left transition",
                        isActive
                          ? "border-amberGlow text-white"
                          : "border-transparent text-slate-400 hover:border-white/25 hover:text-slate-200",
                      ].join(" ")}
                    >
                      <span
                        className={[
                          "font-mono text-[11px] font-semibold",
                          isActive ? "text-amberGlow" : "text-slate-500 group-hover:text-slate-300",
                        ].join(" ")}
                      >
                        {stage.num}
                      </span>
                      <span className="truncate text-xs font-medium sm:text-[13px]">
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
