import React, { useState } from "react";
import { ArrowUpRight, Menu, Plug, X } from "lucide-react";
import { XvosMark } from "./BrandIcons";
import type { IntakeTrackId } from "../data/projects";
import { assetUrl } from "../lib/assetUrl";

interface NavbarProps {
  onSelectTrack: (track: IntakeTrackId) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onSelectTrack }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleJumpIntake = (track: IntakeTrackId) => {
    onSelectTrack(track);
    setMobileOpen(false);
    const el = document.getElementById("intake");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slateBorder/80 bg-obsidian/90 backdrop-blur-md">
      {/* XCLUSIV Construction XVOS universal system strip */}
      <div className="border-b border-slateBorder/60 bg-[#07090c]" data-testid="xvos-system-strip">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <XvosMark className="h-4 w-4 shrink-0" />
            <span className="truncate font-mono text-[10px] uppercase tracking-[0.18em] text-slate-200">
              XCLUSIV Construction XVOS
            </span>
            <span className="hidden text-slate-600 sm:inline">·</span>
            <span className="hidden truncate text-[11px] text-steelText sm:inline">Gardner Construction client workspace</span>
          </div>
          <a
            href="#xvos-connect"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amberForge/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amberGlow hover:text-white"
          >
            <Plug className="h-3 w-3" /> System Setup
          </a>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <a href="#top" className="group flex items-center gap-3">
          <img
            src={assetUrl("/brand/gardner-logo-white.png")}
            alt="Gardner Construction"
            className="h-9 w-auto sm:h-10"
            width={1024}
            height={284}
          />
        </a>

        <nav className="hidden items-center gap-5 text-sm font-medium text-slate-300 lg:flex xl:gap-7">
          <a href="#projects" className="transition hover:text-white">
            Projects
          </a>
          <a href="#explorer" className="transition hover:text-white">
            3D Explorer
          </a>
          <a href="#capabilities" className="transition hover:text-white">
            Services
          </a>
          <a href="#team" className="transition hover:text-white">
            Team
          </a>
          <a href="#contact" className="transition hover:text-white">
            Contact
          </a>
          <a href="#contex-bridge" className="transition hover:text-white">
            ConTex Partnership
          </a>
          <a
            href="#xvos-connect"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amberForge/40 bg-slateDeep px-2.5 py-1.5 text-amberGlow transition hover:text-white"
          >
            <Plug className="h-3.5 w-3.5" /> XVOS Connect
          </a>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={() => handleJumpIntake("contex-lease")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slateBorder bg-slateDeep px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-amberForge/60 hover:text-white"
          >
            <span>Lease via ConTex</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-amberGlow" />
          </button>
          <button
            type="button"
            onClick={() => handleJumpIntake("gc-bid")}
            className="rounded-lg bg-amberForge px-4 py-2 text-xs font-semibold text-obsidian transition hover:bg-amberGlow"
          >
            Request GC Bid
          </button>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg border border-slateBorder p-2 text-slate-300 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slateBorder bg-slateDeep px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium text-slate-200">
            <a href="#projects" onClick={() => setMobileOpen(false)} className="py-1">
              Projects
            </a>
            <a href="#explorer" onClick={() => setMobileOpen(false)} className="py-1">
              3D Explorer
            </a>
            <a href="#capabilities" onClick={() => setMobileOpen(false)} className="py-1">
              Capabilities
            </a>
            <a href="#contex-bridge" onClick={() => setMobileOpen(false)} className="py-1">
              ConTex Partnership
            </a>
            <a href="#team" onClick={() => setMobileOpen(false)} className="py-1">
              Team
            </a>
            <a href="#contact" onClick={() => setMobileOpen(false)} className="py-1">
              Contact
            </a>
            <a
              href="#xvos-connect"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 py-1 text-amberGlow"
            >
              <Plug className="h-4 w-4" /> XVOS Connect · System Setup
            </a>
            <div className="mt-2 flex flex-col gap-2 border-t border-slateBorder pt-3">
              <button
                type="button"
                onClick={() => handleJumpIntake("contex-lease")}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slateBorder bg-obsidian px-4 py-2.5 text-xs font-semibold text-slate-200"
              >
                <span>Lease via ConTex</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-amberGlow" />
              </button>
              <button
                type="button"
                onClick={() => handleJumpIntake("gc-bid")}
                className="rounded-lg bg-amberForge px-4 py-2.5 text-xs font-semibold text-obsidian"
              >
                Request GC Bid / Upload Plans
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
