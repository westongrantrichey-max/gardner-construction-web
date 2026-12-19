import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Compass,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  ShieldAlert,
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

export const MassingExplorer3D: React.FC<MassingExplorer3DProps> = ({
  selectedProjectId,
  onSelectProject,
}) => {
  const project: ExplorerProject =
    EXPLORER_PROJECTS.find((p) => p.id === selectedProjectId) ?? EXPLORER_PROJECTS[0];

  const [layers, setLayers] = useState<Record<TradeLayerId, boolean>>({
    site: true,
    structure: true,
    shell: true,
    roofMep: true,
  });

  const [yaw, setYaw] = useState<number>(0.68);
  const [pitch, setPitch] = useState<number>(0.54);
  const [zoom, setZoom] = useState<number>(1.0);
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
      setPitch(0.54);
      setZoom(1.0);
      setLayers({ site: true, structure: true, shell: true, roofMep: true });
    } else if (preset === "plan") {
      setYaw(0.0);
      setPitch(1.38);
      setZoom(1.05);
      setLayers({ site: true, structure: true, shell: true, roofMep: true });
    } else if (preset === "elevation") {
      setYaw(0.18);
      setPitch(0.16);
      setZoom(1.1);
      setLayers({ site: true, structure: true, shell: true, roofMep: true });
    } else if (preset === "cutaway") {
      setYaw(0.76);
      setPitch(0.52);
      setZoom(1.08);
      setLayers({ site: true, structure: true, shell: false, roofMep: true });
    }
  };

  useEffect(() => {
    if (!autoRotate) return;
    let frameId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setYaw((y) => y + dt * 0.28);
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
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(320, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0D131D");
    bg.addColorStop(1, "#080C12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.05)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 36) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 0; gy < h; gy += 36) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    const scale = Math.min(w, h) * 0.031 * zoom;
    const cx = w * 0.5;
    const cy = h * 0.56;

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const project3D = (v: Vec3): Vec2 => {
      const rx = v.x * cosY - v.z * sinY;
      const rz = v.x * sinY + v.z * cosY;
      const ry = v.y * cosP - rz * sinP;
      const depth = v.y * sinP + rz * cosP;
      return {
        x: cx + rx * scale,
        y: cy - ry * scale,
        depth,
      };
    };

    const drawPoly = (face: FacePoly) => {
      ctx.beginPath();
      face.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();
      if (face.fill) {
        ctx.fillStyle = face.fill;
        ctx.fill();
      }
      if (face.stroke) {
        ctx.strokeStyle = face.stroke;
        ctx.lineWidth = face.lineWidth ?? 1;
        ctx.stroke();
      }
    };

    const drawLine3D = (a: Vec3, b: Vec3, color: string, width = 1) => {
      const pa = project3D(a);
      const pb = project3D(b);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };

    const sw = project.massing.siteWidth / 2;
    const sd = project.massing.siteDepth / 2;

    if (layers.site) {
      const siteCorners: Vec3[] = [
        { x: -sw, y: 0, z: -sd },
        { x: sw, y: 0, z: -sd },
        { x: sw, y: 0, z: sd },
        { x: -sw, y: 0, z: sd },
      ];
      drawPoly({
        points: siteCorners.map(project3D),
        depth: -100,
        fill: "rgba(30, 41, 59, 0.72)",
        stroke: "rgba(148, 163, 184, 0.45)",
        lineWidth: 1.4,
      });

      const padInset = 1.2;
      const fireLane: Vec3[] = [
        { x: -sw + padInset, y: 0.02, z: -sd + padInset },
        { x: sw - padInset, y: 0.02, z: -sd + padInset },
        { x: sw - padInset, y: 0.02, z: sd - padInset },
        { x: -sw + padInset, y: 0.02, z: sd - padInset },
      ];
      drawPoly({
        points: fireLane.map(project3D),
        depth: -95,
        fill: "rgba(51, 65, 85, 0.35)",
        stroke: "rgba(217, 155, 38, 0.32)",
        lineWidth: 1,
      });

      for (let gx = -Math.floor(sw) + 2; gx < sw; gx += 3) {
        drawLine3D(
          { x: gx, y: 0.01, z: -sd + 0.4 },
          { x: gx, y: 0.01, z: sd - 0.4 },
          "rgba(148, 163, 184, 0.12)",
          0.8
        );
      }
      for (let gz = -Math.floor(sd) + 2; gz < sd; gz += 3) {
        drawLine3D(
          { x: -sw + 0.4, y: 0.01, z: gz },
          { x: sw - 0.4, y: 0.01, z: gz },
          "rgba(148, 163, 184, 0.12)",
          0.8
        );
      }

      for (let sx = -sw + 3; sx <= sw - 3; sx += 2.2) {
        drawLine3D(
          { x: sx, y: 0.03, z: sd - 2.3 },
          { x: sx, y: 0.03, z: sd - 1.3 },
          "rgba(242, 184, 75, 0.42)",
          1.1
        );
      }
    }

    const sortedBuildings = [...project.massing.buildings].sort((a, b) => {
      const da = project3D({ x: a.x, y: a.height * 0.5, z: a.z }).depth;
      const db = project3D({ x: b.x, y: b.height * 0.5, z: b.z }).depth;
      return da - db;
    });

    const renderBuilding = (b: BuildingMass) => {
      const x0 = b.x - b.width / 2;
      const x1 = b.x + b.width / 2;
      const z0 = b.z - b.depth / 2;
      const z1 = b.z + b.depth / 2;
      const y0 = 0.05;
      const y1 = b.height;

      if (layers.site) {
        const slab = [
          { x: x0 - 0.25, y: 0.04, z: z0 - 0.25 },
          { x: x1 + 0.25, y: 0.04, z: z0 - 0.25 },
          { x: x1 + 0.25, y: 0.04, z: z1 + 0.25 },
          { x: x0 - 0.25, y: 0.04, z: z1 + 0.25 },
        ].map(project3D);
        drawPoly({
          points: slab,
          depth: 0,
          fill: "rgba(100, 116, 139, 0.38)",
          stroke: "rgba(203, 213, 225, 0.45)",
          lineWidth: 1,
        });
      }

      if (layers.structure) {
        const colColor = layers.shell ? "rgba(56, 189, 248, 0.45)" : "rgba(56, 189, 248, 0.9)";
        const joistColor = layers.shell ? "rgba(56, 189, 248, 0.28)" : "rgba(56, 189, 248, 0.65)";

        for (let ix = 0; ix <= b.baysX; ix++) {
          const cxPos = x0 + (b.width * ix) / b.baysX;
          for (let iz = 0; iz <= b.baysZ; iz++) {
            const czPos = z0 + (b.depth * iz) / b.baysZ;
            drawLine3D(
              { x: cxPos, y: y0, z: czPos },
              { x: cxPos, y: y1, z: czPos },
              colColor,
              layers.shell ? 1 : 1.5
            );
          }
          drawLine3D(
            { x: cxPos, y: y1, z: z0 },
            { x: cxPos, y: y1, z: z1 },
            joistColor,
            1.1
          );
        }
        for (let iz = 0; iz <= b.baysZ; iz++) {
          const czPos = z0 + (b.depth * iz) / b.baysZ;
          drawLine3D(
            { x: x0, y: y1, z: czPos },
            { x: x1, y: y1, z: czPos },
            joistColor,
            1.1
          );
        }
      }

      if (layers.shell) {
        const v000 = { x: x0, y: y0, z: z0 };
        const v100 = { x: x1, y: y0, z: z0 };
        const v101 = { x: x1, y: y0, z: z1 };
        const v001 = { x: x0, y: y0, z: z1 };

        const v010 = { x: x0, y: y1, z: z0 };
        const v110 = { x: x1, y: y1, z: z0 };
        const v111 = { x: x1, y: y1, z: z1 };
        const v011 = { x: x0, y: y1, z: z1 };

        const wallDefs = [
          {
            id: "front",
            verts: [v001, v101, v111, v011],
            fill: "rgba(30, 41, 59, 0.88)",
            stroke: "rgba(217, 155, 38, 0.72)",
            hasDoors: true,
          },
          {
            id: "back",
            verts: [v100, v000, v010, v110],
            fill: "rgba(22, 31, 44, 0.86)",
            stroke: "rgba(148, 163, 184, 0.45)",
            hasDoors: false,
          },
          {
            id: "right",
            verts: [v101, v100, v110, v111],
            fill: "rgba(25, 36, 51, 0.88)",
            stroke: "rgba(217, 155, 38, 0.55)",
            hasDoors: false,
          },
          {
            id: "left",
            verts: [v000, v001, v011, v010],
            fill: "rgba(20, 29, 41, 0.88)",
            stroke: "rgba(148, 163, 184, 0.5)",
            hasDoors: false,
          },
        ];

        const projectedWalls = wallDefs
          .map((wd) => {
            const pts = wd.verts.map(project3D);
            const avgDepth = pts.reduce((acc, p) => acc + p.depth, 0) / pts.length;
            return { ...wd, pts, avgDepth };
          })
          .sort((a, b) => a.avgDepth - b.avgDepth);

        for (const wall of projectedWalls) {
          drawPoly({
            points: wall.pts,
            depth: wall.avgDepth,
            fill: wall.fill,
            stroke: wall.stroke,
            lineWidth: 1.25,
          });

          if (wall.hasDoors) {
            for (let i = 1; i < b.baysX; i++) {
              const jx = x0 + (b.width * i) / b.baysX;
              drawLine3D(
                { x: jx, y: y0, z: z1 + 0.01 },
                { x: jx, y: y1, z: z1 + 0.01 },
                "rgba(148, 163, 184, 0.22)",
                0.8
              );
            }
            drawLine3D(
              { x: x0 + 0.1, y: y1 - 0.35, z: z1 + 0.02 },
              { x: x1 - 0.1, y: y1 - 0.35, z: z1 + 0.02 },
              "rgba(242, 184, 75, 0.8)",
              1.6
            );
            const doorCount = Math.min(b.dockDoors, b.baysX);
            const seg = b.width / doorCount;
            for (let d = 0; d < doorCount; d++) {
              const dx0 = x0 + d * seg + seg * 0.22;
              const dx1 = x0 + (d + 1) * seg - seg * 0.22;
              const dh = Math.min(1.55, b.height * 0.52);
              const doorPts = [
                { x: dx0, y: y0 + 0.05, z: z1 + 0.02 },
                { x: dx1, y: y0 + 0.05, z: z1 + 0.02 },
                { x: dx1, y: dh, z: z1 + 0.02 },
                { x: dx0, y: dh, z: z1 + 0.02 },
              ].map(project3D);
              drawPoly({
                points: doorPts,
                depth: wall.avgDepth + 0.1,
                fill: "rgba(11, 15, 20, 0.88)",
                stroke: "rgba(217, 155, 38, 0.65)",
                lineWidth: 0.9,
              });
            }
          }
        }
      }

      if (layers.roofMep) {
        const roofVerts = [
          { x: x0, y: y1 + 0.03, z: z0 },
          { x: x1, y: y1 + 0.03, z: z0 },
          { x: x1, y: y1 + 0.03, z: z1 },
          { x: x0, y: y1 + 0.03, z: z1 },
        ].map(project3D);

        drawPoly({
          points: roofVerts,
          depth: 50,
          fill: layers.shell ? "rgba(51, 65, 85, 0.72)" : "rgba(52, 211, 153, 0.12)",
          stroke: "rgba(52, 211, 153, 0.78)",
          lineWidth: 1.3,
        });

        drawLine3D(
          { x: x0 + 0.8, y: y1 + 0.08, z: b.z },
          { x: x1 - 0.8, y: y1 + 0.08, z: b.z },
          "rgba(52, 211, 153, 0.65)",
          1.4
        );

        const rtuSlots = Math.max(2, Math.min(6, Math.round(b.rtuCount / 1.2)));
        for (let r = 0; r < rtuSlots; r++) {
          const rx = x0 + ((r + 0.5) * b.width) / rtuSlots;
          const rz = b.z + (r % 2 === 0 ? -0.55 : 0.55);
          const rw = 0.65;
          const rd = 0.55;
          const rh = 0.42;
          const topFace = [
            { x: rx - rw / 2, y: y1 + rh, z: rz - rd / 2 },
            { x: rx + rw / 2, y: y1 + rh, z: rz - rd / 2 },
            { x: rx + rw / 2, y: y1 + rh, z: rz + rd / 2 },
            { x: rx - rw / 2, y: y1 + rh, z: rz + rd / 2 },
          ].map(project3D);
          drawPoly({
            points: topFace,
            depth: 60,
            fill: "rgba(16, 185, 129, 0.42)",
            stroke: "rgba(52, 211, 153, 0.95)",
            lineWidth: 1,
          });
        }
      }

      const labelPos = project3D({ x: b.x, y: y1 + 0.85, z: b.z });
      ctx.font = "600 11px 'JetBrains Mono', monospace";
      const textW = ctx.measureText(b.label).width;
      ctx.fillStyle = "rgba(11, 15, 20, 0.85)";
      ctx.strokeStyle = "rgba(217, 155, 38, 0.65)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(labelPos.x - textW / 2 - 7, labelPos.y - 10, textW + 14, 20, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F8FAFC";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(b.label, labelPos.x, labelPos.y);
    };

    for (const b of sortedBuildings) {
      renderBuilding(b);
    }

    const compX = w - 42;
    const compY = 42;
    ctx.beginPath();
    ctx.arc(compX, compY, 20, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(11, 15, 20, 0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const nx = compX - Math.sin(yaw) * 13;
    const ny = compY - Math.cos(yaw) * 13;
    ctx.beginPath();
    ctx.moveTo(compX, compY);
    ctx.lineTo(nx, ny);
    ctx.strokeStyle = "#F2B84B";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#F2B84B";
    ctx.font = "700 9px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", nx + (nx - compX) * 0.42, ny + (ny - compY) * 0.42);

    ctx.restore();
  }, [project, layers, yaw, pitch, zoom]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setAutoRotate(false);
    draggingRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    const dy = e.clientY - draggingRef.current.lastY;
    draggingRef.current.lastX = e.clientX;
    draggingRef.current.lastY = e.clientY;
    setYaw((prev) => prev + dx * 0.0085);
    setPitch((prev) => Math.max(0.12, Math.min(1.42, prev + dy * 0.007)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const presets: { id: CameraPreset; label: string }[] = [
    { id: "iso", label: "Isometric" },
    { id: "cutaway", label: "Cutaway" },
    { id: "plan", label: "Site Plan" },
    { id: "elevation", label: "Elevation" },
  ];
  return (
    <section id="explorer" className="border-t border-white/[0.08] bg-obsidian py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Clean editorial header */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-amberGlow">
              <span className="inline-block h-px w-6 bg-amberForge" />
              Interactive 3D Site &amp; Building Explorer
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Inspect Project Massing &amp; Trade Layers
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-steelText sm:text-base">
              Orbit 360°, switch architectural views, and isolate site concrete, steel structure,
              exterior shell, and roof/MEP layers across all {EXPLORER_PROJECTS.length} Gardner projects.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
            <Box className="h-3.5 w-3.5 text-amberGlow" />
            <span>Illustrative Schematic Massing</span>
          </div>
        </div>

        {/* Compact project selector: native select on mobile so canvas is immediately visible, sleek horizontal strip on desktop */}
        <div className="mt-7">
          <div className="sm:hidden">
            <label htmlFor="explorer-project-select" className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
              Select Project ({EXPLORER_PROJECTS.length})
            </label>
            <select
              id="explorer-project-select"
              value={project.id}
              onChange={(e) => onSelectProject(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slateDeep px-3.5 py-3 text-sm font-medium text-white outline-none focus:border-amberGlow"
            >
              {EXPLORER_PROJECTS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} — {item.locationLabel}
                </option>
              ))}
            </select>
          </div>

          <div
            role="tablist"
            aria-label="Select project to inspect in 3D"
            className="scrollbar-none hidden gap-2 overflow-x-auto pb-2 sm:flex"
          >
            {EXPLORER_PROJECTS.map((item) => {
              const active = item.id === project.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectProject(item.id)}
                  data-explorer-project={item.id}
                  className={[
                    "shrink-0 rounded-lg border px-3.5 py-2 text-left transition",
                    active
                      ? "border-amberForge bg-amberForge/15 text-white"
                      : "border-white/[0.08] bg-slateDeep/70 text-slate-300 hover:border-white/25 hover:text-white",
                  ].join(" ")}
                >
                  <div className="whitespace-nowrap font-display text-xs font-semibold">
                    {item.name}
                  </div>
                  <div className="mt-0.5 whitespace-nowrap font-mono text-[10px] text-slate-400">
                    {item.locationLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Explorer stage + sidebar */}
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 3D Canvas Stage */}
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#090d12] shadow-architectural lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-slateDeep/80 px-4 py-3">
              <div className="flex items-center gap-2.5 text-xs text-slate-200">
                <Compass className="h-4 w-4 text-amberGlow" />
                <span className="font-display font-semibold text-white">{project.name}</span>
                <span className="hidden text-slate-500 sm:inline">·</span>
                <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">
                  Drag to orbit 360°
                </span>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-obsidian/90 p-1">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={[
                      "whitespace-nowrap rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition",
                      activePreset === preset.id
                        ? "bg-amberForge text-obsidian font-semibold"
                        : "text-slate-300 hover:bg-white/[0.06] hover:text-white",
                    ].join(" ")}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative h-[380px] w-full select-none sm:h-[490px]">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
              />

              <div className="absolute bottom-3.5 left-3.5 flex items-center gap-1 rounded-lg border border-white/10 bg-obsidian/90 p-1.5 backdrop-blur-md">
                <button
                  type="button"
                  title="Zoom in"
                  onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.12).toFixed(2))))}
                  className="rounded p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Zoom out"
                  onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.12).toFixed(2))))}
                  className="rounded p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Reset view"
                  onClick={() => applyPreset("iso")}
                  className="rounded p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <div className="mx-0.5 h-4 w-px bg-white/10" />
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={[
                    "rounded px-2.5 py-1 font-mono text-[11px] font-medium transition",
                    autoRotate
                      ? "bg-amberForge/20 text-amberGlow"
                      : "text-slate-300 hover:bg-white/10 hover:text-white",
                  ].join(" ")}
                >
                  {autoRotate ? "Orbiting" : "Auto-Orbit"}
                </button>
              </div>

              <div className="pointer-events-none absolute bottom-3.5 right-3.5 hidden rounded-md border border-white/[0.08] bg-obsidian/80 px-2.5 py-1 font-mono text-[10px] text-slate-400 backdrop-blur sm:block">
                Illustrative schematic · Not engineering drawings
              </div>
            </div>
          </div>

          {/* Right Sidebar: Trade Layers + Published Project Facts */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            <div className="rounded-2xl border border-white/[0.08] bg-slateDeep/70 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-wider text-white">
                  <Layers className="h-4 w-4 text-amberGlow" />
                  <span>Trade Layers</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {Object.values(layers).filter(Boolean).length} / 4 active
                </span>
              </div>

              <div className="mt-3.5 space-y-2">
                {TRADE_LAYERS.map((layer) => {
                  const enabled = layers[layer.id];
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      onClick={() => toggleLayer(layer.id)}
                      className={[
                        "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition",
                        enabled
                          ? "border-white/15 bg-obsidian/85 text-white"
                          : "border-white/[0.05] bg-obsidian/35 text-slate-500 hover:border-white/10",
                      ].join(" ")}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: enabled ? layer.colorHex : "#475569",
                          }}
                        />
                        <div>
                          <div className="text-xs font-semibold">{layer.label}</div>
                          <div className="mt-0.5 text-[11px] leading-snug text-slate-400">
                            {layer.shortDesc}
                          </div>
                        </div>
                      </div>
                      <Eye
                        className={[
                          "h-4 w-4 shrink-0",
                          enabled ? "text-amberGlow" : "text-slate-600",
                        ].join(" ")}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 rounded-2xl border border-white/[0.08] bg-slateDeep/70 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-white">
                  {project.name}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-amberGlow">
                  {project.category}
                </span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-400">
                {project.addressPublished ?? project.locationLabel}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/[0.08] pt-4 text-xs">
                {project.publishedFacts.slice(0, 4).map((f) => (
                  <div key={f.label}>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      {f.label}
                    </dt>
                    <dd className="mt-0.5 font-medium text-white">{f.value}</dd>
                  </div>
                ))}
              </dl>

              <p className="mt-4 border-t border-white/[0.06] pt-3 text-[11px] leading-relaxed text-slate-400">
                3D massing shapes are illustrative placeholders (not CAD or as-built dimensions).
              </p>

              <a
                href={project.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-amberGlow transition hover:text-white"
              >
                <span>Published Project Sheet</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
