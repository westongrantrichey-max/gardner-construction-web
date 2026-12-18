import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { assetUrl } from "../lib/assetUrl";

// Scroll-driven film hero, adapted from ConTex's ScrollFilm.jsx
// (Base44 app 6a2b6909418f51513e3c58c6, read-only copy taken Dec 18, 2026).
// The scroll bar plays one film: the picture glides toward the scroll position,
// a hard flick is speed-capped so footage is not skipped, clips are primed for
// iOS, later files stream in ahead of their transition, and chapter beats fade
// in and out with scroll progress.
//
// Gardner difference: the film is a slow pan/crossfade sequence built locally
// from real project photos published on gardner-construction.com (no generated
// footage). Reduced-motion visitors get the static hero passed as fallback.

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const ease = (t: number) => t * t * (3 - 2 * t);

const FILM = {
  desktop: assetUrl("/film/gardner-scroll-desktop.mp4"),
  mobile: assetUrl("/film/gardner-scroll-mobile.mp4"),
  poster: assetUrl("/film/gardner-scroll-poster.webp"),
  posterSmall: assetUrl("/film/gardner-scroll-poster-960.webp"),
  duration: 20.5,
};

// Eight photos, 3 s each with 0.5 s crossfades. Beat windows follow the photo order.
const BEATS: { id: string; label: string; a: number; b: number; title: string; copy: string }[] = [
  { id: "open", label: "Open", a: 0, b: 0.05, title: "", copy: "" },
  {
    id: "scaleup",
    label: "ScaleUp Rockwall",
    a: 0.05,
    b: 0.15,
    title: "It starts with the structure.",
    copy: "ScaleUp Business Park – Rockwall: 53,700 sq. ft. of commercial flex space on five acres, with 30 units from 1,500 to 3,000 sq. ft.",
  },
  {
    id: "chisholm",
    label: "Chisholm Square",
    a: 0.15,
    b: 0.27,
    title: "Framing the storefronts.",
    copy: "Chisholm Square: a 54,000 sq. ft. mixed-use development on State Highway 205 in McLendon-Chisholm, across an 8-building complex.",
  },
  {
    id: "nabors",
    label: "Nabors Forney",
    a: 0.27,
    b: 0.39,
    title: "Flex space, delivered in phases.",
    copy: "Nabors Business Park, Forney: 75,000 sq. ft. of flex commercial and industrial space on 8.39 acres. Phase 1 completed May 2026.",
  },
  {
    id: "terrell",
    label: "Terrell Flex",
    a: 0.39,
    b: 0.51,
    title: "Ten buildings in Terrell.",
    copy: "Terrell Flex Space: a 60,000 sq. ft. flex space center with 10 commercial and light industrial buildings. Phase 1 complete, Phase 2 in progress.",
  },
  {
    id: "ikea",
    label: "IKEA / Ikano",
    a: 0.51,
    b: 0.63,
    title: "Built for global brands.",
    copy: "IKEA/Ikano Manufacturing Facility, Dallas: a 200,000 sq. ft. industrial/manufacturing facility.",
  },
  {
    id: "royse",
    label: "Royse City",
    a: 0.63,
    b: 0.75,
    title: "Business parks for growing cities.",
    copy: "The Reserve at Royse City: a 50,000 sq. ft. light commercial business park next to Hunt Regional Medical Center.",
  },
  {
    id: "krugerville",
    label: "Krugerville",
    a: 0.75,
    b: 0.87,
    title: "Storefronts, offices and warehouse space.",
    copy: "The Reserve at Krugerville: over 58,000 sq. ft. of flex space off Highway 377.",
  },
  {
    id: "providence",
    label: "Providence Academy",
    a: 0.87,
    b: 1,
    title: "Commercial construction, start to finish.",
    copy: "Providence Academy: a 52,000 sq. ft. education facility, completed Q1 2026.",
  },
];

const FLICK_SECONDS = 6; // most film seconds the picture may travel per real second
const LEAP_SECONDS = 8; // a jump further than this (chapter click) goes straight there
const FADE = 0.02;

const prime = (el: HTMLVideoElement | null, then?: () => void) => {
  if (!el || el.dataset.primed) return;
  el.dataset.primed = "1";
  const playing = el.play();
  if (playing && playing.then) {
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

interface ScrollFilmProps {
  fallback: React.ReactNode;
  onPrimaryCta: () => void;
}

export const ScrollFilm: React.FC<ScrollFilmProps> = ({ fallback, onPrimaryCta }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stillRef = useRef<HTMLImageElement | null>(null);
  const blocks = useRef<(HTMLDivElement | null)[]>([]);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const hintRef = useRef<HTMLSpanElement | null>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const [beat, setBeat] = useState(0);
  const [motion, setMotion] = useState<boolean | null>(null);
  const [mobile, setMobile] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const still = motion === false || failed;

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 767px)");
    const short = window.matchMedia("(max-width: 767px) and (max-height: 600px), (max-height: 480px)");
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const saver = Boolean(conn && conn.saveData);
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
    let readyAt = 0;
    let loadedNow = false;

    const span = () => Math.max(1, section.offsetHeight - window.innerHeight);
    const measure = () => {
      target = clamp(-section.getBoundingClientRect().top / span());
    };
    const filmTime = (p: number) => clamp(p) * (FILM.duration - 0.08);

    const park = (v: HTMLVideoElement | null, time: number) => {
      if (!v || v.readyState < 1 || v.seeking) return;
      if (Math.abs(v.currentTime - time) > 0.02) {
        try {
          v.currentTime = time;
        } catch {
          /* not seekable yet */
        }
      }
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (shown < 0) shown = target;
      else {
        let next = shown + (target - shown) * (1 - Math.exp(-dt / 0.14));
        if (Math.abs(filmTime(target) - filmTime(shown)) < LEAP_SECONDS) {
          const moved = Math.abs(filmTime(next) - filmTime(shown));
          const cap = FLICK_SECONDS * Math.max(dt, 0.001);
          if (moved > cap && moved > 0) next = shown + (next - shown) * (cap / moved);
        }
        shown = next;
      }
      if (Math.abs(target - shown) < 0.0002) shown = target;
      const p = shown;
      const v = videoRef.current;
      park(v, filmTime(p));

      let gate = 0;
      if (v) {
        if (!readyAt && v.readyState >= 2) readyAt = now - 16;
        if (readyAt) gate = clamp((now - readyAt) / 450);
      }
      if (gate > 0 && !loadedNow) {
        loadedNow = true;
        setLoaded(true);
      }
      if (stillRef.current) stillRef.current.style.opacity = String(1 - gate * ease(clamp(p / 0.03 + 0.35)));

      let active = 0;
      BEATS.forEach((b, i) => {
        const edge = Math.min(FADE, (b.b - b.a) * 0.3);
        if (p >= b.a) active = i;
        const el = blocks.current[i];
        if (el) {
          const fin = i === 0 ? 1 : ease(clamp((p - b.a) / edge));
          const fout = i === BEATS.length - 1 ? 1 : 1 - ease(clamp((p - (b.b - edge)) / edge));
          const o = fin * fout;
          el.style.opacity = String(o);
          el.style.transform = "translate3d(0," + ((1 - fin) * 18 - (1 - fout) * 12).toFixed(1) + "px,0)";
          el.style.visibility = o < 0.01 ? "hidden" : "visible";
          el.style.pointerEvents = o > 0.6 ? "auto" : "none";
        }
        const fill = fills.current[i];
        if (fill) fill.style.transform = "scaleX(" + clamp((p - b.a) / (b.b - b.a)).toFixed(4) + ")";
      });
      if (hintRef.current) hintRef.current.style.opacity = String(1 - ease(clamp(p / 0.035)));
      if (active !== beatNow) {
        beatNow = active;
        setBeat(active);
      }

      const busy = Boolean(v && v.seeking) || (gate > 0 && gate < 1);
      if (shown !== target || busy) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    wakeRef.current = wake;
    const onScroll = () => {
      measure();
      wake();
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      wakeRef.current = null;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [motion, failed, mobile]);

  const scrollToShare = (share: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top;
    window.scrollTo({ top: top + share * (el.offsetHeight - window.innerHeight), behavior: "smooth" });
  };
  const jump = (index: number) => scrollToShare(BEATS[index].a + 0.012);
  const skip = () => {
    const el = sectionRef.current;
    if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().bottom, behavior: "smooth" });
  };

  if (motion === null) return <>{fallback}</>;
  if (still) return <>{fallback}</>;

  return (
    <section
      ref={sectionRef}
      id="top"
      className="gardner-scroll relative bg-obsidian"
      aria-label="Scroll through photos of Gardner Construction projects"
      data-scroll-beat={BEATS[beat].id}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-obsidian text-white">
        <div className="absolute inset-0">
          <video
            ref={videoRef}
            src={mobile ? FILM.mobile : FILM.desktop}
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            tabIndex={-1}
            aria-hidden="true"
            onLoadedMetadata={(e) => prime(e.currentTarget, () => wakeRef.current?.())}
            onLoadedData={() => wakeRef.current?.()}
            onSeeked={() => wakeRef.current?.()}
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <img
            ref={stillRef}
            src={FILM.poster}
            srcSet={FILM.posterSmall + " 960w, " + FILM.poster + " 1600w"}
            sizes="100vw"
            alt="ScaleUp Business Park in Rockwall under construction, photographed for Gardner Construction"
            fetchPriority="high"
            decoding="sync"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/45 to-obsidian/30" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-obsidian/70 via-transparent to-transparent" />
        </div>

        <div className="absolute bottom-[118px] left-5 right-5 md:bottom-[128px] md:left-10 md:right-10">
          <div className="relative mx-auto h-[300px] max-w-7xl sm:h-[260px]">
            {BEATS.map((b, i) => (
              <div
                key={b.id}
                ref={(el) => {
                  blocks.current[i] = el;
                }}
                className="absolute bottom-0 left-0 w-full max-w-3xl will-change-transform"
                style={i === 0 ? { opacity: 1 } : { opacity: 0, visibility: "hidden", pointerEvents: "none" }}
                aria-hidden={i !== beat}
              >
                {i === 0 ? (
                  <>
                    <div className="inline-flex items-center gap-2 rounded-full border border-amberForge/50 bg-obsidian/70 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-amberGlow backdrop-blur">
                      Commercial &amp; Industrial Construction · Dallas–Fort Worth, TX
                    </div>
                    <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] tracking-tight text-white drop-shadow sm:text-5xl lg:text-6xl">
                      Built Across North Texas,{" "}
                      <span className="text-amberGlow">From the Ground Up.</span>
                    </h1>
                    <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
                      Gardner Construction builds commercial, industrial, flex, educational and medical
                      projects across Dallas–Fort Worth. Scroll to move through real project photos.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={onPrimaryCta}
                        className="inline-flex items-center gap-2 rounded-xl bg-amberForge px-6 py-3 text-sm font-semibold text-obsidian transition hover:bg-amberGlow"
                      >
                        Request a GC Bid <ArrowRight className="h-4 w-4" />
                      </button>
                      <a
                        href="#projects"
                        className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-obsidian/40 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:border-white"
                      >
                        View 14 Projects
                      </a>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="mb-3 font-mono text-[11px] font-medium uppercase tracking-[0.25em] text-white/85">
                      <span className="text-amberGlow">{String(i).padStart(2, "0")}</span> · {b.label}
                    </p>
                    <h2 className="max-w-[20ch] font-display text-[clamp(2rem,4.2vw,3.6rem)] font-bold leading-[1.04] tracking-tight text-white">
                      {b.title}
                    </h2>
                    <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/90">{b.copy}</p>
                    {i === BEATS.length - 1 && (
                      <a
                        href="#projects"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amberForge px-5 py-2.5 text-sm font-semibold text-obsidian hover:bg-amberGlow"
                      >
                        See the full portfolio <ArrowRight className="h-4 w-4" />
                      </a>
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
                    aria-label={"Go to " + b.label}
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
                      className={
                        "hidden truncate text-[10px] font-medium uppercase tracking-[.14em] lg:block " +
                        (i === beat ? "text-white" : "text-white/55")
                      }
                    >
                      {b.label}
                    </span>
                  </button>
                )
              )}
            </div>
            <div className="mt-1 flex items-center justify-between gap-3 text-[11px] text-white/70">
              <span
                ref={hintRef}
                className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[.12em] text-white sm:text-[11px]"
              >
                <ArrowDown className={"h-3.5 w-3.5 text-amberGlow " + (loaded ? "animate-bounce" : "opacity-40")} />
                {loaded ? "Scroll to move through the projects" : "Loading project film…"}
              </span>
              <button onClick={skip} type="button" className="min-h-[36px] flex-shrink-0 text-white underline underline-offset-4">
                Skip
              </button>
            </div>
            <p className="text-[10px] text-white/50">Project photos from gardner-construction.com</p>
          </div>
        </div>
      </div>
    </section>
  );
};
