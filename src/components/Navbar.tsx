import React, { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { assetUrl } from "../lib/assetUrl";

interface NavbarProps {
  onJumpIntake: (track: "gc-bid" | "contex-lease" | "investor-dev") => void;
}

const CONTEX_URL = "https://captured-contexdevelopmentcom-3e3c58c6.base44.app/";

const NAV_LINKS = [
  { href: "#projects", label: "Projects" },
  { href: "#build-process", label: "Build Process" },
  { href: "#explorer", label: "3D Explorer" },
  { href: "#capabilities", label: "Capabilities" },
  { href: "#contex-bridge", label: "ConTex" },
];

export const Navbar: React.FC<NavbarProps> = ({ onJumpIntake }) => {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-obsidian/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex shrink-0 items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-amberGlow/70 rounded"
        >
          <img
            src={assetUrl("/brand/gardner-logo-white.png")}
            alt="Gardner Construction"
            className="h-8 w-auto sm:h-9"
          />
        </a>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-[13px] font-medium tracking-wide text-slate-300 lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 transition-colors hover:text-white after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-0 after:bg-amberGlow after:transition-all hover:after:w-full"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <a
            href={CONTEX_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium text-slate-300 transition hover:text-amberGlow"
          >
            <span>Lease via ConTex</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-amberGlow" />
          </a>
          <button
            type="button"
            onClick={() => onJumpIntake("gc-bid")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amberForge px-4 py-2 text-[12px] font-semibold tracking-wide text-obsidian transition hover:bg-amberGlow"
          >
            Request GC Bid
          </button>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-200 transition hover:border-amberGlow/50 hover:text-white lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/[0.08] bg-obsidian/98 px-4 py-5 backdrop-blur-xl lg:hidden">
          <div className="flex flex-col gap-1 text-sm font-medium text-slate-200">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 transition hover:bg-white/[0.04] hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 transition hover:bg-white/[0.04] hover:text-white"
            >
              Contact
            </a>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onJumpIntake("gc-bid");
                }}
                className="w-full rounded-lg bg-amberForge px-4 py-3 text-center text-sm font-semibold text-obsidian transition hover:bg-amberGlow"
              >
                Request a GC Bid
              </button>
              <a
                href={CONTEX_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-slate-200"
              >
                <span>Lease Space via ConTex</span>
                <ArrowUpRight className="h-4 w-4 text-amberGlow" />
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
