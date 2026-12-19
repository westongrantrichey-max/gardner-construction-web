import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, Play, X } from "lucide-react";
import { filmMedia, type FilmSourceId } from "../data/heroFilm";

// Scroll-driven hero film (exact MAKE READY / ConTex engine):
// One cohesive commercial campus film split into three 24fps keyframed files that the scroll bar scrubs
// in both directions, with automatic speed-ramped camera moves (carry zones) between architectural stops.

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const ease = (t: number) => t * t * (3 - 2 * t);

const FPS = 24;
const S = filmMedia.site.cuts.map((f) => f / FPS);
const A = filmMedia.tour1.cuts.map((f) => f / FPS);
const B = filmMedia.tour2.cuts.map((f) => f / FPS);
const TAIL = 1.5 / FPS; // never park on the very last frame of a file

interface PartDef {
  id: string;
  src?: FilmSourceId;
  from?: number;
  to?: number;
  w: number;
  auto?: boolean;
}

interface TrackPart extends PartDef {
  start: number;
  end: number;
}

const PARTS: PartDef[] = [
  { id: "open", w: 1.0 },
  { id: "build", src: "site", from: 0.05, to: S[2] - TAIL, w: 12.0 },
  { id: "dive", src: "tour1", from: A[0], to: A[1], w: 1.7, auto: true },
  { id: "storefront", src: "tour1", from: A[1], to: A[2], w: 4.5 },
  { id: "toBay", src: "tour1", from: A[2], to: A[3], w: 1.5, auto: true },
  { id: "bay", src: "tour1", from: A[3], to: A[4] - TAIL, w: 4.5 },
  { id: "toInterior", src: "tour2", from: B[0], to: B[1], w: 1.6, auto: true },
  { id: "rise", src: "tour2", from: B[1], to: B[1] + 3.6, w: 1.8, auto: true },
  { id: "dusk", src: "tour2", from: B[1] + 3.6, to: B[2] - TAIL, w: 4.0 },
  { id: "end", w: 1.8 },
];

const TOTAL = PARTS.reduce((n, s) => n + s.w, 0);
const TRACK: TrackPart[] = (() => {
  let acc = 0;
  return PARTS.map((s) => {
    const start = acc / TOTAL;
    acc += s.w;
    return { ...s, start, end: acc / TOTAL };
  });
})();

const P: Record<string, TrackPart> = Object.fromEntries(TRACK.map((s) => [s.id, s]));
const SOURCES: readonly FilmSourceId[] = ["site", "tour1", "tour2"];
const BY_SRC: Record<FilmSourceId, TrackPart[]> = {
  site: TRACK.filter((s) => s.src === "site"),
  tour1: TRACK.filter((s) => s.src === "tour1"),
  tour2: TRACK.filter((s) => s.src === "tour2"),
};

const FILM = (() => {
  let acc = 0;
  return TRACK.map((s) => {
    const atSec = acc;
    const len = s.src && s.from !== undefined && s.to !== undefined ? s.to - s.from : 0;
    acc += len;
    return { start: s.start, end: s.end, at: atSec, len };
  });
})();

const filmAt = (p: number) => {
  for (const s of FILM) {
    if (p < s.end) return s.at + clamp((p - s.start) / (s.end - s.start)) * s.len;
  }
  const end = FILM[FILM.length - 1];
  return end.at + end.len;
};

const FLICK = 12; // max film seconds traveled per real second during a fast wheel flick
const LEAP = 14;  // chapter-bar jumps beyond this leap directly

const timeOf = (src: FilmSourceId, p: number) => {
  const parts = BY_SRC[src];
  if (p <= parts[0].start) return parts[0].from ?? 0;
  for (const s of parts) {
    if (p < s.end) {
      const from = s.from ?? 0;
      const to = s.to ?? 0;
      return from + ((p - s.start) / (s.end - s.start)) * (to - from);
    }
  }
  return parts[parts.length - 1].to ?? 0;
};

const at = (part: TrackPart, time: number) => {
  const from = part.from ?? 0;
  const to = part.to ?? 1;
  return part.start + ((time - from) / (to - from)) * (part.end - part.start);
};

interface CarryZone {
  a: number;
  b: number;
  film: number;
  ms: number;
}

const ZONES: CarryZone[] = TRACK.reduce<{ a: number; b: number; film: number }[]>((list, s) => {
  if (!s.auto || s.from === undefined || s.to === undefined) return list;
  const last = list[list.length - 1];
  if (last && Math.abs(last.b - s.start) < 1e-9) {
    last.b = s.end;
    last.film += s.to - s.from;
  } else {
    list.push({ a: s.start, b: s.end, film: s.to - s.from });
  }
  return list;
}, []).map((z) => ({ ...z, ms: clamp(z.film * 210, 900, 1900) }));

const EDGE = 0.0009;
const DISSOLVE = 0.016;
const JOIN = 0.004;
const FADE = 0.012;
const READY_MS = 450;

interface BeatDef {
  id: string;
  label?: string;
  a: number;
  b: number;
  lead?: boolean;
  trail?: boolean;
  title?: string;
  copy?: string;
}

const BEATS: BeatDef[] = [
  { id: "open", a: 0, b: P.open.end },
  {
    id: "site",
    label: "Site & Slabs",
    a: P.build.start,
    b: at(P.build, 2.4),
    title: "It starts with the ground.",
    copy: "Pads graded, underground utilities set, commercial foundation slabs poured.",
  },
  {
    id: "structure",
    label: "Steel & Tilt-Wall",
    a: at(P.build, 2.4),
    b: at(P.build, 7.6),
    title: "Steel and tilt-wall rise.",
    copy: "Structural frames, roof joists, and concrete panels set the footprint for every bay.",
  },
  {
    id: "shell",
    label: "Campus Shell",
    a: at(P.build, 7.6),
    b: P.build.end,
    trail: true,
    title: "Then the campus closes in.",
    copy: "Metal fascia, Texas limestone, brick, roofing, and concrete paving bring the site together.",
  },
  {
    id: "storefront",
    label: "Storefronts",
    a: P.storefront.start,
    b: P.storefront.end,
    lead: true,
    trail: true,
    title: "Built for curb appeal.",
    copy: "Steel canopies, stone piers, and bronze storefront glass give every tenant a flagship entry.",
  },
  {
    id: "bay",
    label: "Drive Aisle",
    a: P.bay.start,
    b: P.bay.end,
    lead: true,
    trail: true,
    title: "Engineered to work.",
    copy: "Wide concrete drive aisles and overhead loading bays built for daily commercial operations.",
  },
  {
    id: "dusk",
    label: "Turnkey Delivery",
    a: P.dusk.start,
    b: 1,
    lead: true,
    title: "Gardner Construction.",
    copy: "Commercial & industrial general contracting across North Texas — from bare ground to turnkey handoff.",
  },
];

const prime = (el: HTMLVideoElement | null, then?: () => void) => {
  if (!el || el.dataset.primed) return;
  el.dataset.primed = "1";
  const playing = el.play();
  if (playing && typeof playing.then === "function") {
    playing
      .then(() => {
        el.pause();
        if (then) then();
      })
      .catch(() => {
        delete el.dataset.primed;
      });
  }
};

export interface ScrollFilmProps {
  fallback?: React.ReactNode;
  onPrimaryCta?: () => void;
}

export const ScrollFilm: React.FC<ScrollFilmProps> = ({ fallback = null, onPrimaryCta }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videos = useRef<Partial<Record<FilmSourceId, HTMLVideoElement | null>>>({});
  const stillRef = useRef<HTMLImageElement | null>(null);
  const blocks = useRef<(HTMLDivElement | null)[]>([]);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const hintRef = useRef<HTMLSpanElement | null>(null);

  const [beat, setBeat] = useState(0);
  const [motion, setMotion] = useState<boolean | null>(null);
  const [mobile, setMobile] = useState(false);
  const [failed, setFailed] = useState(false);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [reelOpen, setReelOpen] = useState(false);

  const asked = useRef<Record<string, boolean>>({});
  const wakeRef = useRef<(() => void) | null>(null);
  const wantRef = useRef<(id: FilmSourceId) => void>(() => {});

  const still = motion === false || failed;
  const size: "mobile" | "desktop" = mobile ? "mobile" : "desktop";

  const want = (id: FilmSourceId) => {
    const key = id + size;
    if (asked.current[key]) return;
    asked.current[key] = true;
    setUrls((all) => ({ ...all, [key]: filmMedia[id][size] }));
  };
  wantRef.current = want;

  useEffect(() => {
    if (motion && !failed) wantRef.current("site");
  }, [motion, failed, size]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 767px)");
    const short = window.matchMedia(
      "(max-width: 767px) and (max-height: 600px), (max-height: 480px)"
    );
    const navConn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const saver = Boolean(navConn && navConn.saveData);
    const sync = () => {
      setMotion(!reduce.matches && !short.matches && !saver);
      setMobile(phone.matches);
    };
    sync();
    reduce.addEventListener("change", sync);
    phone.addEventListener("change", sync);
    short.addEventListener("change", sync);
    return () => {
      reduce.removeEventListener("change", sync);
      phone.removeEventListener("change", sync);
      short.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!motion || failed) return undefined;
    const section = sectionRef.current;
    if (!section) return undefined;

    let raf = 0;
    let last = performance.now();
    let target = 0;
    let shown = -1;
    let beatNow = -1;
    let dir = 1;
    let lastY = window.scrollY;
    let idle: ReturnType<typeof setTimeout> | undefined;
    let tween = 0;
    let touching = false;
    const since: Partial<Record<FilmSourceId, number>> = {};
    let loadedNow = false;

    const span = () => Math.max(1, section.offsetHeight - window.innerHeight);
    const measure = () => {
      target = clamp(-section.getBoundingClientRect().top / span());
    };

    const park = (v: HTMLVideoElement | null | undefined, time: number) => {
      if (!v || v.readyState < 1 || v.seeking) return;
      if (Math.abs(v.currentTime - time) > 0.02) {
        try {
          v.currentTime = time;
        } catch {
          /* not seekable yet */
        }
      }
    };

    const gate = (src: FilmSourceId, now: number) => {
      const v = videos.current[src];
      if (!v) return 0;
      if (!since[src]) {
        if (v.readyState < 2) return 0;
        since[src] = now - 16;
      }
      return clamp((now - since[src]!) / READY_MS);
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      if (shown < 0) {
        shown = target;
      } else {
        let next = shown + (target - shown) * (1 - Math.exp(-dt / 0.14));
        if (Math.abs(filmAt(target) - filmAt(shown)) < LEAP) {
          const moved = Math.abs(filmAt(next) - filmAt(shown));
          const cap = FLICK * Math.max(dt, 0.001);
          if (moved > cap && moved > 0) next = shown + (next - shown) * (cap / moved);
        }
        shown = next;
      }
      if (Math.abs(target - shown) < 0.0002) shown = target;
      const p = shown;
      const v = videos.current;

      SOURCES.forEach((src) => park(v[src], timeOf(src, p)));
      const g = {
        site: gate("site", now),
        tour1: gate("tour1", now),
        tour2: gate("tour2", now),
      };
      if (g.site > 0 && !loadedNow) {
        loadedNow = true;
        setLoaded(true);
      }

      if (
        !asked.current["tour1" + size] &&
        Math.max(target, p) > P.dive.start * 0.35 &&
        section.getBoundingClientRect().bottom > 0
      ) {
        wantRef.current("tour1");
      }
      if (
        !asked.current["tour2" + size] &&
        Math.max(target, p) > P.dive.start &&
        section.getBoundingClientRect().bottom > 0
      ) {
        wantRef.current("tour2");
      }

      if (stillRef.current) {
        stillRef.current.style.opacity = String(
          1 - g.site * ease(clamp((p - (P.open.end - DISSOLVE)) / DISSOLVE))
        );
      }
      if (v.tour1) {
        v.tour1.style.opacity = String(
          g.tour1 * ease(clamp((p - (P.dive.start - JOIN / 2)) / JOIN))
        );
      }
      if (v.tour2) {
        v.tour2.style.opacity = String(
          g.tour2 * ease(clamp((p - (P.toInterior.start - JOIN / 2)) / JOIN))
        );
      }

      let active = 0;
      BEATS.forEach((b, i) => {
        const edge = Math.min(FADE, (b.b - b.a) * 0.3);
        if (p >= (b.lead ? b.a - edge : b.a)) active = i;
        const el = blocks.current[i];
        if (el) {
          const fin = i === 0 ? 1 : ease(clamp((p - (b.lead ? b.a - edge : b.a)) / edge));
          const fout =
            i === BEATS.length - 1
              ? 1
              : 1 - ease(clamp((p - (b.trail ? b.b : b.b - edge)) / edge));
          const o = fin * fout;
          el.style.opacity = String(o);
          el.style.transform = `translate3d(0,${((1 - fin) * 18 - (1 - fout) * 12).toFixed(1)}px,0)`;
          el.style.visibility = o < 0.01 ? "hidden" : "visible";
          el.style.pointerEvents = o > 0.6 ? "auto" : "none";
        }
        const fill = fills.current[i];
        if (fill) {
          fill.style.transform = `scaleX(${clamp((p - b.a) / (b.b - b.a)).toFixed(4)})`;
        }
      });

      if (hintRef.current) {
        hintRef.current.style.opacity = String(1 - ease(clamp(p / (P.open.end * 0.7))));
      }
      if (active !== beatNow) {
        beatNow = active;
        setBeat(active);
      }

      const busy = SOURCES.some(
        (src) => (v[src] && v[src]!.seeking) || (g[src] > 0 && g[src] < 1)
      );
      if (shown !== target || busy) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    wakeRef.current = wake;

    const halt = () => {
      if (tween) {
        cancelAnimationFrame(tween);
        tween = 0;
      }
    };

    const carry = (dest: number, ms: number) => {
      const from = window.scrollY;
      const to = from + section.getBoundingClientRect().top + dest * span();
      if (Math.abs(to - from) < 2) return;
      const t0 = performance.now();
      const step = (now: number) => {
        const k = clamp((now - t0) / ms);
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        window.scrollTo({ top: from + (to - from) * e, behavior: "instant" as ScrollBehavior });
        tween = k < 1 ? requestAnimationFrame(step) : 0;
      };
      tween = requestAnimationFrame(step);
    };

    const settle = () => {
      if (tween || touching) return;
      measure();
      const z = ZONES.find((zone) => target > zone.a + EDGE && target < zone.b - EDGE);
      if (!z) return;
      const dest = dir > 0 ? z.b : z.a;
      carry(dest, Math.max(480, z.ms * (Math.abs(dest - target) / (z.b - z.a))));
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (!tween && y !== lastY) dir = y > lastY ? 1 : -1;
      lastY = y;
      measure();
      wake();
      if (idle) clearTimeout(idle);
      if (!tween) idle = setTimeout(settle, 150);
    };

    const onWheel = (e: WheelEvent) => {
      if (!tween || !e.deltaY) return;
      if (Math.sign(e.deltaY) === dir) {
        e.preventDefault();
        return;
      }
      halt();
      dir = Math.sign(e.deltaY);
    };

    const onTouchStart = () => {
      touching = true;
      halt();
    };
    const onTouchEnd = () => {
      touching = false;
      if (idle) clearTimeout(idle);
      idle = setTimeout(settle, 220);
      Object.values(videos.current).forEach((el) => {
        if (el && el.readyState >= 1) prime(el, wake);
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    section.addEventListener("wheel", onWheel, { passive: false });
    section.addEventListener("touchstart", onTouchStart, { passive: true });
    section.addEventListener("touchend", onTouchEnd, { passive: true });
    section.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      wakeRef.current = null;
      cancelAnimationFrame(raf);
      halt();
      if (idle) clearTimeout(idle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      section.removeEventListener("wheel", onWheel);
      section.removeEventListener("touchstart", onTouchStart);
      section.removeEventListener("touchend", onTouchEnd);
      section.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [motion, failed, mobile, size]);

  const scrollToShare = (share: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top;
    window.scrollTo({
      top: top + share * (el.offsetHeight - window.innerHeight),
      behavior: "smooth",
    });
  };

  const jump = (index: number) => {
    const b = BEATS[index];
    scrollToShare(b.a + (b.lead ? 0.0015 : Math.min(0.02, (b.b - b.a) * 0.3) * 1.3));
  };

  const skip = () => {
    const el = sectionRef.current;
    if (el) {
      window.scrollTo({
        top: window.scrollY + el.getBoundingClientRect().bottom - 60,
        behavior: "smooth",
      });
    }
  };

  const ctas = (
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={onPrimaryCta}
        className="group inline-flex items-center justify-center gap-2 rounded-lg bg-amberForge px-5 py-3 text-[11px] font-bold uppercase tracking-[.18em] text-obsidian transition-colors duration-200 hover:bg-amberGlow"
      >
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        Request a GC Bid
      </button>
      <button
        type="button"
        onClick={() => setReelOpen(true)}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/35 bg-obsidian/45 px-5 py-3 text-[11px] font-semibold uppercase tracking-[.18em] text-white backdrop-blur-sm transition-colors duration-200 hover:border-amberGlow hover:bg-white/10"
      >
        <Play className="h-3.5 w-3.5 fill-amberGlow text-amberGlow" />
        Play Hype Reel
      </button>
    </div>
  );

  if (still) return <>{fallback}</>;

  return (
    <section
      id="top"
      ref={sectionRef}
      className="build-scroll relative bg-[#0b0f14]"
      aria-label="Scroll through a Gardner Construction commercial campus being built from bare ground to turnkey dusk delivery"
    >
      <div
        className="build-stage sticky top-16 h-[calc(100svh-4rem)] overflow-hidden bg-[#0b0f14] text-white"
        data-build-beat={BEATS[beat].id}
      >
        <div className="build-picture absolute inset-0">
          {motion &&
            SOURCES.map((id) =>
              urls[id + size] ? (
                <video
                  key={id + size}
                  ref={(el) => {
                    videos.current[id] = el;
                  }}
                  src={urls[id + size]}
                  muted
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  tabIndex={-1}
                  aria-hidden="true"
                  onLoadedMetadata={(e) => prime(e.currentTarget, () => wakeRef.current?.())}
                  onLoadedData={() => wakeRef.current?.()}
                  onSeeked={() => wakeRef.current?.()}
                  onError={() => {
                    if (id === "site") setFailed(true);
                  }}
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ opacity: id === "site" ? 1 : 0 }}
                />
              ) : null
            )}
          <img
            ref={stillRef}
            src={filmMedia.open.large}
            srcSet={`${filmMedia.open.small} 960w, ${filmMedia.open.large} 1600w`}
            sizes="(max-width: 767px) 150vw, 100vw"
            alt="North Texas commercial construction site with freshly poured concrete foundation slabs"
            fetchPriority="high"
            decoding="sync"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>

        <div className="build-shade pointer-events-none absolute inset-0" />

        <div className="build-copy">
          <div className="relative mx-auto max-w-7xl">
            {BEATS.map((b, i) => (
              <div
                key={b.id}
                ref={(el) => {
                  blocks.current[i] = el;
                }}
                className={i === 0 ? "build-block build-first" : "build-block"}
                style={
                  i === 0
                    ? { opacity: 1 }
                    : { opacity: 0, visibility: "hidden", pointerEvents: "none" }
                }
                aria-hidden={i !== beat}
              >
                {i === 0 ? (
                  <div className="build-open">
                    <div>
                      <p className="mb-3 flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[.22em] text-amberGlow">
                        <span className="inline-block h-px w-6 flex-shrink-0 bg-amberForge" />
                        Commercial General Contractor · North Texas
                      </p>
                      <h1 className="build-h1 font-display font-bold tracking-tight text-white">
                        Built From the Ground Up{" "}
                        <span className="text-amberGlow">Across Dallas–Fort Worth</span>
                      </h1>
                    </div>
                    <div className="build-open-side">
                      <p className="build-sub text-[15px] leading-relaxed text-slate-200">
                        Ground-up industrial, flex, commercial retail, and turnkey tenant builds
                        delivered with disciplined North Texas field execution.
                      </p>
                      <div className="build-ctas">{ctas}</div>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mb-3 font-mono text-[11px] font-medium uppercase tracking-[.22em] text-white/85">
                      <span className="text-amberGlow">{String(i).padStart(2, "0")}</span> ·{" "}
                      {b.label}
                    </p>
                    <h2 className="max-w-[18ch] font-display text-[clamp(2rem,4.2vw,3.8rem)] font-bold leading-[1.04] tracking-tight text-white">
                      {b.title}
                    </h2>
                    <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-200">
                      {b.copy}
                    </p>
                    {i === BEATS.length - 1 && (
                      <div className="mt-6">
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amberForge/45 bg-obsidian/70 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[.2em] text-amberGlow">
                          Gardner Construction · Est. North Texas
                        </div>
                        <div className="build-ctas">{ctas}</div>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 px-5 pb-4 md:px-10">
          <div className="mx-auto max-w-7xl">
            <div className="flex gap-1.5 md:gap-2">
              {BEATS.map((b, i) =>
                i === 0 ? null : (
                  <button
                    key={b.id}
                    onClick={() => jump(i)}
                    type="button"
                    aria-label={`Go to ${b.label}`}
                    aria-current={i === beat ? "step" : undefined}
                    className="flex min-h-[40px] min-w-0 flex-1 flex-col justify-center gap-2 text-left"
                  >
                    <span className="block h-[2px] w-full overflow-hidden bg-white/25">
                      <span
                        ref={(el) => {
                          fills.current[i] = el;
                        }}
                        className="block h-full w-full origin-left bg-amberForge"
                        style={{ transform: "scaleX(0)" }}
                      />
                    </span>
                    <span
                      className={`hidden truncate font-mono text-[10px] font-medium uppercase tracking-[.14em] lg:block ${
                        i === beat ? "text-white" : "text-white/55"
                      }`}
                    >
                      {b.label}
                    </span>
                  </button>
                )
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] text-white/75 sm:flex-nowrap">
              <span
                ref={hintRef}
                className="flex items-center gap-2 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[.12em] text-white sm:text-[11px] sm:tracking-[.16em]"
                aria-live="polite"
              >
                <ArrowDown
                  className={`h-3.5 w-3.5 text-amberGlow ${
                    loaded ? "animate-bounce" : "opacity-40"
                  }`}
                />
                {loaded ? "Scroll to watch it built" : "Loading the film…"}
              </span>
              <div className="flex items-center gap-4 max-sm:ml-auto">
                <button
                  onClick={() => setReelOpen(true)}
                  type="button"
                  className="min-h-[36px] flex-shrink-0 font-mono text-[10px] uppercase tracking-[.14em] text-amberGlow underline underline-offset-4 hover:text-white"
                >
                  Watch Hype Reel
                </button>
                <button
                  onClick={skip}
                  type="button"
                  className="min-h-[36px] flex-shrink-0 text-white underline underline-offset-4 hover:text-amberGlow"
                >
                  Skip the film
                </button>
              </div>
            </div>
            <p className="text-[10px] text-white/50">
              Illustrative commercial build sequence · Gardner Construction GC showcase
            </p>
          </div>
        </div>
      </div>

      {reelOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Gardner Construction Make Ready Hype Reel"
          onClick={() => setReelOpen(false)}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-slateBorder bg-obsidian shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slateBorder px-4 py-3">
              <div className="font-mono text-xs uppercase tracking-[.18em] text-amberGlow">
                Gardner Construction · Ground-Up Hype Reel
              </div>
              <button
                type="button"
                onClick={() => setReelOpen(false)}
                aria-label="Close hype reel"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slateBorder text-slate-300 hover:border-amberGlow hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <video
              src={filmMedia.hypeReel}
              controls
              autoPlay
              playsInline
              className="aspect-video w-full bg-black"
            />
          </div>
        </div>
      )}
    </section>
  );
};

export default ScrollFilm;
