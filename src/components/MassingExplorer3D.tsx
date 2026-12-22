import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Compass,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
} from "lucide-react";
import {
  GARDNER_PROJECTS,
  MASSING_STUDIES,
  TRADE_LAYERS,
  type BuildingMass,
  type GardnerProject,
  type MassingLayout,
  type TradeLayerId,
} from "../data/projects";

interface ExplorerProject extends GardnerProject {
  massing: MassingLayout;
  exampleSpecs: { clearHeight: string; loadingConfig: string; structuralSystem: string };
}

const EXPLORER_PROJECTS: ExplorerProject[] = MASSING_STUDIES.map((study) => {
  const base = GARDNER_PROJECTS.find((p) => p.id === study.projectId) ?? GARDNER_PROJECTS[0];
  return { ...base, massing: study.massing, exampleSpecs: study.exampleSpecs };
});

interface MassingExplorer3DProps {
  selectedProjectId: string;
  onSelectProject: (id: string) => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Vec2 {
  x: number;
  y: number;
  depth: number;
}

interface FacePoly {
  points: Vec2[];
  depth: number;
  fill: string;
  stroke: string;
  lineWidth?: number;
}

type CameraPreset = "iso" | "plan" | "elevation" | "cutaway";

const ALL_LAYERS_ON: Record<TradeLayerId, boolean> = {
  site: true,
  concrete: true,
  steel: true,
  shell: true,
  roofMep: true,
};

export const MassingExplorer3D: React.FC<MassingExplorer3DProps> = ({
  selectedProjectId,
  onSelectProject,
}) => {
  const project: ExplorerProject =
    EXPLORER_PROJECTS.find((p) => p.id === selectedProjectId) ?? EXPLORER_PROJECTS[0];

  const [layers, setLayers] = useState<Record<TradeLayerId, boolean>>({ ...ALL_LAYERS_ON });
  const [yaw, setYaw] = useState<number>(0.68);
  const [pitch, setPitch] = useState<number>(0.52);
  const [zoom, setZoom] = useState<number>(1.02);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>("iso");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const toggleLayer = (id: TradeLayerId) => {
    setLayers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const applyPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    setAutoRotate(false);
    if (preset === "iso") {
      setYaw(0.68);
      setPitch(0.52);
      setZoom(1.02);
      setLayers({ ...ALL_LAYERS_ON });
    } else if (preset === "plan") {
      setYaw(0.0);
      setPitch(1.38);
      setZoom(1.05);
      setLayers({ ...ALL_LAYERS_ON });
    } else if (preset === "elevation") {
      setYaw(0.16);
      setPitch(0.16);
      setZoom(1.1);
      setLayers({ ...ALL_LAYERS_ON });
    } else if (preset === "cutaway") {
      setYaw(0.76);
      setPitch(0.5);
      setZoom(1.08);
      setLayers({
        site: true,
        concrete: true,
        steel: true,
        shell: false,
        roofMep: true,
      });
    }
  };

  useEffect(() => {
    if (!autoRotate) return;
    let frameId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setYaw((prev) => prev + dt * 0.24);
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [autoRotate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Luxury dark architectural drafting-studio backdrop
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      20,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    );
    bgGrad.addColorStop(0, "#151D2B");
    bgGrad.addColorStop(0.52, "#0C111A");
    bgGrad.addColorStop(1, "#06080C");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle champagne architectural studio glow
    const spotGrad = ctx.createRadialGradient(
      width * 0.28,
      height * 0.2,
      10,
      width * 0.28,
      height * 0.2,
      width * 0.52
    );
    spotGrad.addColorStop(0, "rgba(229, 196, 141, 0.08)");
    spotGrad.addColorStop(1, "rgba(229, 196, 141, 0)");
    ctx.fillStyle = spotGrad;
    ctx.fillRect(0, 0, width, height);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const baseScale = Math.min(width, height) * 0.0255 * zoom;
    const centerX = width * 0.5;
    const centerY = height * 0.57;

    const projectPt = (p: Vec3): Vec2 => {
      const rx = p.x * cosY - p.z * sinY;
      const rz = p.x * sinY + p.z * cosY;
      const ry = p.y * cosP - rz * sinP;
      const rz2 = p.y * sinP + rz * cosP;
      const persp = 1 / (1 + rz2 * 0.0085);
      return {
        x: centerX + rx * baseScale * persp,
        y: centerY - ry * baseScale * persp,
        depth: rz2,
      };
    };

    const drawLine3D = (a: Vec3, b: Vec3, stroke: string, lineWidth = 1) => {
      const pa = projectPt(a);
      const pb = projectPt(b);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };

    const drawPoly = (poly: FacePoly) => {
      if (poly.points.length < 3) return;
      ctx.beginPath();
      ctx.moveTo(poly.points[0].x, poly.points[0].y);
      for (let i = 1; i < poly.points.length; i++) {
        ctx.lineTo(poly.points[i].x, poly.points[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = poly.fill;
      ctx.fill();
      ctx.strokeStyle = poly.stroke;
      ctx.lineWidth = poly.lineWidth ?? 1;
      ctx.stroke();
    };

    // Architectural blueprint horizon grid
    const gridExtent = 26;
    const gridStep = 2.6;
    for (let g = -gridExtent; g <= gridExtent; g += gridStep) {
      const major = Math.abs(Math.round(g / gridStep)) % 2 === 0;
      const stroke = major
        ? "rgba(229, 196, 141, 0.085)"
        : "rgba(148, 163, 184, 0.045)";
      drawLine3D({ x: g, y: -0.08, z: -gridExtent }, { x: g, y: -0.08, z: gridExtent }, stroke, major ? 1 : 0.7);
      drawLine3D({ x: -gridExtent, y: -0.08, z: g }, { x: gridExtent, y: -0.08, z: g }, stroke, major ? 1 : 0.7);
    }

    const { siteWidth, siteDepth, buildings } = project.massing;
    const hw = siteWidth / 2;
    const hd = siteDepth / 2;

    // LAYER 1: SITE PAD (grading, asphalt drive aisles, curb & parking layout)
    if (layers.site) {
      const padCorners: Vec3[] = [
        { x: -hw, y: 0, z: -hd },
        { x: hw, y: 0, z: -hd },
        { x: hw, y: 0, z: hd },
        { x: -hw, y: 0, z: hd },
      ];
      drawPoly({
        points: padCorners.map(projectPt),
        depth: 0,
        fill: "rgba(24, 33, 48, 0.92)",
        stroke: "rgba(229, 196, 141, 0.42)",
        lineWidth: 1.4,
      });

      // Perimeter curb inset & asphalt drive lane
      const inset = 1.05;
      const driveCorners: Vec3[] = [
        { x: -hw + inset, y: 0.03, z: -hd + inset },
        { x: hw - inset, y: 0.03, z: -hd + inset },
        { x: hw - inset, y: 0.03, z: hd - inset },
        { x: -hw + inset, y: 0.03, z: hd - inset },
      ];
      drawPoly({
        points: driveCorners.map(projectPt),
        depth: 0,
        fill: "rgba(15, 21, 31, 0.85)",
        stroke: "rgba(148, 163, 184, 0.2)",
        lineWidth: 0.9,
      });

      // Parking striping along front apron
      for (let px = -hw + 2.2; px <= hw - 2.2; px += 1.55) {
        drawLine3D(
          { x: px, y: 0.05, z: hd - 2.0 },
          { x: px, y: 0.05, z: hd - 0.95 },
          "rgba(229, 196, 141, 0.38)",
          1
        );
      }
    }

    const faces: FacePoly[] = [];

    const pushBox = (
      cx: number,
      cy: number,
      cz: number,
      w: number,
      h: number,
      d: number,
      colors: { top: string; left: string; right: string; front: string; back: string; stroke: string },
      lineWidth = 1
    ) => {
      const x0 = cx - w / 2;
      const x1 = cx + w / 2;
      const y0 = cy;
      const y1 = cy + h;
      const z0 = cz - d / 2;
      const z1 = cz + d / 2;

      const v: Vec3[] = [
        { x: x0, y: y0, z: z0 },
        { x: x1, y: y0, z: z0 },
        { x: x1, y: y0, z: z1 },
        { x: x0, y: y0, z: z1 },
        { x: x0, y: y1, z: z0 },
        { x: x1, y: y1, z: z0 },
        { x: x1, y: y1, z: z1 },
        { x: x0, y: y1, z: z1 },
      ];
      const p = v.map(projectPt);

      const defs: { idx: number[]; fill: string }[] = [
        { idx: [4, 5, 6, 7], fill: colors.top },
        { idx: [3, 2, 6, 7], fill: colors.front },
        { idx: [0, 1, 5, 4], fill: colors.back },
        { idx: [1, 2, 6, 5], fill: colors.right },
        { idx: [0, 3, 7, 4], fill: colors.left },
      ];

      for (const def of defs) {
        const pts = def.idx.map((i) => p[i]);
        const avgDepth = pts.reduce((acc, q) => acc + q.depth, 0) / pts.length;
        faces.push({
          points: pts,
          depth: avgDepth,
          fill: def.fill,
          stroke: colors.stroke,
          lineWidth,
        });
      }
    };

    const drawBuildingConcrete = (b: BuildingMass) => {
      // Raised reinforced concrete slab plinth + loading apron
      pushBox(
        b.x,
        0.04,
        b.z,
        b.width + 0.55,
        0.28,
        b.depth + 0.55,
        {
          top: "rgba(182, 168, 149, 0.32)",
          front: "rgba(164, 150, 132, 0.42)",
          back: "rgba(130, 118, 102, 0.36)",
          right: "rgba(148, 134, 116, 0.38)",
          left: "rgba(176, 162, 142, 0.44)",
          stroke: "rgba(218, 205, 186, 0.58)",
        },
        1.0
      );

      // Concrete tilt-wall corner & bay piers
      const bx0 = b.x - b.width / 2;
      const bx1 = b.x + b.width / 2;
      const bz0 = b.z - b.depth / 2;
      const bz1 = b.z + b.depth / 2;
      const pierH = b.height * 0.42;
      const piers: [number, number][] = [
        [bx0 + 0.25, bz0 + 0.25],
        [bx1 - 0.25, bz0 + 0.25],
        [bx0 + 0.25, bz1 - 0.25],
        [bx1 - 0.25, bz1 - 0.25],
      ];
      for (const [px, pz] of piers) {
        pushBox(
          px,
          0.32,
          pz,
          0.42,
          pierH,
          0.42,
          {
            top: "rgba(196, 184, 168, 0.52)",
            front: "rgba(174, 160, 142, 0.55)",
            back: "rgba(140, 128, 112, 0.45)",
            right: "rgba(156, 142, 124, 0.5)",
            left: "rgba(186, 172, 154, 0.56)",
            stroke: "rgba(229, 214, 194, 0.65)",
          },
          0.8
        );
      }
    };

    const drawBuildingSteel = (b: BuildingMass) => {
      const bx0 = b.x - b.width / 2;
      const bx1 = b.x + b.width / 2;
      const bz0 = b.z - b.depth / 2;
      const bz1 = b.z + b.depth / 2;
      const colStroke = "rgba(229, 196, 141, 0.88)";
      const joistStroke = "rgba(200, 149, 70, 0.56)";
      const baseY = layers.concrete ? 0.32 : 0.04;

      for (let ix = 0; ix <= b.baysX; ix++) {
        const cx = bx0 + (b.width * ix) / b.baysX;
        for (let iz = 0; iz <= b.baysZ; iz++) {
          const cz = bz0 + (b.depth * iz) / b.baysZ;
          const isEdge = ix === 0 || ix === b.baysX || iz === 0 || iz === b.baysZ;
          drawLine3D(
            { x: cx, y: baseY, z: cz },
            { x: cx, y: b.height, z: cz },
            isEdge ? colStroke : "rgba(229, 196, 141, 0.46)",
            isEdge ? 1.7 : 1.0
          );
        }
      }

      for (let ix = 0; ix <= b.baysX; ix++) {
        const cx = bx0 + (b.width * ix) / b.baysX;
        drawLine3D(
          { x: cx, y: b.height, z: bz0 },
          { x: cx, y: b.height, z: bz1 },
          joistStroke,
          1.2
        );
      }
      for (let iz = 0; iz <= b.baysZ; iz++) {
        const cz = bz0 + (b.depth * iz) / b.baysZ;
        drawLine3D(
          { x: bx0, y: b.height, z: cz },
          { x: bx1, y: b.height, z: cz },
          colStroke,
          1.3
        );
      }
    };

    const drawBuildingShell = (b: BuildingMass) => {
      const baseY = layers.concrete ? 0.32 : 0.05;
      const shellH = Math.max(0.8, b.height - baseY);
      pushBox(
        b.x,
        baseY,
        b.z,
        b.width,
        shellH,
        b.depth,
        {
          top: "rgba(38, 50, 70, 0.72)",
          front: "rgba(52, 67, 92, 0.84)",
          back: "rgba(30, 40, 56, 0.82)",
          right: "rgba(38, 50, 68, 0.84)",
          left: "rgba(62, 78, 104, 0.84)",
          stroke: "rgba(229, 196, 141, 0.35)",
        },
        1.1
      );

      // Architectural storefront glass ribbon + dock-high overhead doors on front elevation
      const frontZ = b.z + b.depth / 2 + 0.03;
      const doorCount = Math.max(2, b.dockDoors);
      const spacing = b.width / (doorCount + 1);
      for (let i = 1; i <= doorCount; i++) {
        const dx = b.x - b.width / 2 + spacing * i;
        const dw = Math.min(0.92, spacing * 0.56);
        const dh = Math.min(1.18, b.height * 0.44);
        const isStorefront = i === 1 || i === doorCount;
        const pts: Vec3[] = [
          { x: dx - dw / 2, y: baseY + 0.06, z: frontZ },
          { x: dx + dw / 2, y: baseY + 0.06, z: frontZ },
          { x: dx + dw / 2, y: baseY + dh, z: frontZ },
          { x: dx - dw / 2, y: baseY + dh, z: frontZ },
        ].map((q) => q);
        const proj = pts.map(projectPt);
        const avgD = proj.reduce((a, q) => a + q.depth, 0) / proj.length - 0.15;
        faces.push({
          points: proj,
          depth: avgD,
          fill: isStorefront ? "rgba(103, 183, 220, 0.38)" : "rgba(229, 196, 141, 0.24)",
          stroke: isStorefront ? "rgba(147, 212, 240, 0.85)" : "rgba(229, 196, 141, 0.72)",
          lineWidth: 1,
        });
      }
    };

    const drawBuildingRoofMep = (b: BuildingMass) => {
      // TPO roof membrane + architectural parapet coping
      pushBox(
        b.x,
        b.height,
        b.z,
        b.width + 0.22,
        0.24,
        b.depth + 0.22,
        {
          top: "rgba(203, 213, 225, 0.24)",
          front: "rgba(229, 196, 141, 0.48)",
          back: "rgba(180, 131, 66, 0.38)",
          right: "rgba(200, 149, 70, 0.42)",
          left: "rgba(229, 196, 141, 0.52)",
          stroke: "rgba(229, 196, 141, 0.78)",
        },
        1.0
      );

      // Rooftop mechanical units (RTUs)
      const count = Math.max(1, b.rtuCount);
      for (let i = 0; i < count; i++) {
        const rx = b.x - b.width * 0.3 + (b.width * 0.6 * (i + 0.5)) / count;
        const rz = b.z - b.depth * 0.1;
        pushBox(
          rx,
          b.height + 0.24,
          rz,
          0.95,
          0.44,
          0.85,
          {
            top: "rgba(103, 183, 220, 0.56)",
            front: "rgba(56, 152, 196, 0.5)",
            back: "rgba(38, 112, 148, 0.46)",
            right: "rgba(44, 130, 170, 0.48)",
            left: "rgba(103, 183, 220, 0.54)",
            stroke: "rgba(165, 226, 250, 0.85)",
          },
          0.9
        );
      }
    };

    // Collect polygon faces for Concrete, Shell, and Roof & MEP
    for (const b of buildings) {
      if (layers.concrete) drawBuildingConcrete(b);
      if (layers.shell) drawBuildingShell(b);
      if (layers.roofMep) drawBuildingRoofMep(b);
    }

    // Painter's algorithm sort (far -> near)
    faces.sort((a, b) => b.depth - a.depth);
    for (const face of faces) {
      drawPoly(face);
    }

    // Draw structural steel on top when shell is hidden (cutaway), or cleanly integrated
    if (layers.steel) {
      for (const b of buildings) {
        drawBuildingSteel(b);
      }
    }

    // Subtle building architectural callouts
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    for (const b of buildings) {
      const labelPt = projectPt({ x: b.x, y: b.height + 1.05, z: b.z });
      const text = b.label.toUpperCase();
      const tw = ctx.measureText(text).width + 14;
      ctx.fillStyle = "rgba(7, 9, 13, 0.78)";
      ctx.strokeStyle = "rgba(229, 196, 141, 0.36)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(labelPt.x - tw / 2, labelPt.y - 10, tw, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F4EFE6";
      ctx.fillText(text, labelPt.x, labelPt.y + 2.5);
    }
  }, [project, layers, yaw, pitch, zoom]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setAutoRotate(false);
    draggingRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    const dy = e.clientY - draggingRef.current.lastY;
    draggingRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    setYaw((prev) => prev + dx * 0.008);
    setPitch((prev) => Math.max(0.12, Math.min(1.42, prev + dy * 0.007)));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const totalSqFtFact = project.publishedFacts.find((f) =>
    f.label.toLowerCase().includes("area")
  );
  const siteFact = project.publishedFacts.find((f) =>
    f.label.toLowerCase().includes("site")
  );

  return (
    <section
      id="explorer"
      className="relative border-t border-champagne/15 bg-obsidian py-24 sm:py-32"
    >
      <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-45" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Luxury editorial header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-champagne">
              <span className="inline-block h-px w-7 bg-bronze" />
              Architectural 3D Studio
            </p>
            <h2 className="mt-4 font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-alabaster sm:text-5xl">
              Inspect Every Structural Layer{" "}
              <span className="italic text-champagne">Before You Break Ground.</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-steelText sm:text-[15px]">
              Orbit, slice, and isolate site pads, concrete &amp; tilt-wall foundations, structural
              steel, exterior shell, and rooftop MEP systems across our featured North Texas
              commercial layouts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-champagne/25 bg-slateCard/80 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-champagne">
              <Box className="h-3.5 w-3.5" />
              Illustrative 3D Massing Study
            </span>
          </div>
        </div>

        {/* Project selector strip */}
        <div className="mt-8 flex flex-wrap gap-2">
          {EXPLORER_PROJECTS.map((item) => {
            const selected = item.id === project.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProject(item.id)}
                className={
                  "rounded-lg border px-4 py-2 text-xs font-medium transition " +
                  (selected
                    ? "border-champagne/70 bg-champagne/15 text-alabaster shadow-sm"
                    : "border-white/[0.08] bg-obsidianSoft/80 text-steelText hover:border-champagne/35 hover:text-alabaster")
                }
              >
                {item.canonicalName}
              </button>
            );
          })}
        </div>

        {/* Studio viewport + right architectural control rail */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 3D Drafting Studio Canvas */}
          <div className="overflow-hidden rounded-2xl border border-champagne/20 bg-obsidianSoft shadow-studio lg:col-span-8">
            {/* Top studio bar: presets + orbit tools */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-obsidian/90 px-4 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "iso", label: "Isometric" },
                    { id: "plan", label: "Site Plan" },
                    { id: "elevation", label: "Elevation" },
                    { id: "cutaway", label: "Cutaway" },
                  ] as { id: CameraPreset; label: string }[]
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={
                      "rounded-md px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition " +
                      (activePreset === preset.id
                        ? "bg-amberForge font-semibold text-obsidian"
                        : "border border-white/[0.08] bg-white/[0.02] text-slate-300 hover:border-champagne/40 hover:text-alabaster")
                    }
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={
                    "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition " +
                    (autoRotate
                      ? "border-champagne/60 bg-champagne/15 text-champagne"
                      : "border-white/[0.08] bg-white/[0.02] text-slate-300 hover:border-champagne/35 hover:text-alabaster")
                  }
                >
                  <Compass className="h-3.5 w-3.5" />
                  Orbit
                </button>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.12).toFixed(2))))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.02] text-slate-300 transition hover:border-champagne/40 hover:text-alabaster"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.12).toFixed(2))))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.02] text-slate-300 transition hover:border-champagne/40 hover:text-alabaster"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Reset camera"
                  onClick={() => applyPreset("iso")}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.02] text-slate-300 transition hover:border-champagne/40 hover:text-alabaster"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive canvas */}
            <div className="relative h-[360px] w-full sm:h-[440px]">
              <canvas
                ref={canvasRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
              />
              <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md border border-white/10 bg-obsidian/75 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-alabasterMuted backdrop-blur-md">
                  Drag to Orbit · {project.massing.buildings.length} Building
                  {project.massing.buildings.length === 1 ? "" : "s"}
                </span>
                <span className="rounded-md border border-champagne/20 bg-obsidian/75 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-champagne backdrop-blur-md">
                  {Object.values(layers).filter(Boolean).length} / 5 Layers Active
                </span>
              </div>
            </div>

            {/* Bottom verified architectural readout */}
            <div className="grid grid-cols-2 gap-3 border-t border-white/[0.08] bg-obsidian/90 px-5 py-4 sm:grid-cols-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-steelText">
                  Published Area
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-alabaster">
                  {totalSqFtFact?.value ?? "See Brief"}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-steelText">
                  Site / Sector
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-alabaster">
                  {siteFact?.value ?? project.category}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-steelText">
                  Location
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-alabaster">
                  {project.locationLabel}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-steelText">
                  Project Type
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-champagne">
                  {project.category}
                </p>
              </div>
            </div>
          </div>

          {/* Right rail: 5 Trade Layers + Project Brief */}
          <div className="flex flex-col gap-5 lg:col-span-4">
            <div className="glass-studio rounded-2xl border border-champagne/20 p-5 shadow-architectural">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-champagne" />
                  <h3 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-alabaster">
                    Structural Layers
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLayers({ ...ALL_LAYERS_ON })}
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-champagne hover:underline"
                >
                  Show All
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {TRADE_LAYERS.map((layer) => {
                  const active = layers[layer.id];
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      onClick={() => toggleLayer(layer.id)}
                      className={
                        "flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left transition " +
                        (active
                          ? "border-champagne/35 bg-obsidian/85 text-alabaster"
                          : "border-white/[0.06] bg-obsidian/35 text-steelText opacity-65 hover:opacity-100")
                      }
                    >
                      <span
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: active ? layer.color : "transparent",
                          border: `1.5px solid ${layer.color}`,
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold">{layer.label}</span>
                          <Eye
                            className={
                              "h-3.5 w-3.5 " +
                              (active ? "text-champagne" : "text-slate-600")
                            }
                          />
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-steelText">
                          {layer.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected project verified card */}
            <div className="rounded-2xl border border-white/[0.08] bg-obsidianSoft/90 p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-champagne">
                Selected Portfolio Reference
              </p>
              <h4 className="mt-1.5 font-serif text-2xl font-semibold text-alabaster">
                {project.canonicalName}
              </h4>
              <p className="mt-1 text-xs text-steelText">{project.statusLabel}</p>
              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                {project.summary}
              </p>
              <div className="mt-4 border-t border-white/[0.08] pt-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-steelText">
                  Illustrative Massing Note
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-alabasterMuted">
                  3D massing geometry and layer envelopes are illustrative architectural studies
                  paired with Gardner Construction&apos;s published project facts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
