import React, { useState, useMemo, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, XCircle, Sparkles, ArrowRight, Layers, LayoutGrid, List } from "lucide-react";
import type { DiagramScene, DiagramNode, QuizData } from "../services/wsService";
import { PlanetSorter } from "./PlanetSorter";

// ─── Constants & Utils ───────────────────────────────────────────────────────

const SPRING_CONFIG = { type: "spring", stiffness: 300, damping: 30 };

// ─── Top-level component ──────────────────────────────────────────────────────

interface IrisCanvasProps {
  kind: "diagram" | "quiz";
  diagram?: DiagramScene;
  quiz?: QuizData;
  conceptId?: string | null;
  irisText?: string;
  onNodeClick?: (node: DiagramNode) => void;
  onAnswer?: (result: Record<string, unknown>) => void;
  key?: any;
}

export function IrisCanvas(props: IrisCanvasProps) {
  const title =
    props.kind === "diagram"
      ? (props.diagram?.title ?? "")
      : (props.quiz?.title ?? "Quick Check!");
  const panelLabel = props.kind === "diagram" ? "Interactive Diagram" : "Knowledge Check";
  const panelHint = props.kind === "diagram"
    ? "Tap nodes to explore details"
    : "Choose one answer to continue";

  useEffect(() => {
    console.log("[IrisCanvas] Mounted —", props.kind, props.kind === "diagram" ? props.diagram?.layout : "quiz");
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.98 }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
      className="canvas-shell w-full relative group"
    >
      {/* Decorative background glow */}
      <div className="absolute -top-20 -right-20 w-56 h-56 bg-[var(--color-accent)]/15 blur-[84px] pointer-events-none group-hover:bg-[var(--color-accent)]/25 transition-colors duration-700" />
      <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-cyan-300/10 blur-[72px] pointer-events-none" />

      {/* Header */}
      <div className="flex items-start justify-between px-6 md:px-7 py-5 border-b border-white/[0.08] relative z-10">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-white/[0.12] bg-white/[0.02] mb-2">
            <Sparkles className="w-3.5 h-3.5 text-cyan-200/85" />
            <span className="text-[9px] uppercase tracking-[0.22em] text-white/45 font-semibold">
              {panelLabel}
            </span>
          </div>
          <h3 className="font-serif italic text-xl md:text-2xl text-white/90 leading-tight truncate">
            {title}
          </h3>
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/35 mt-1">
            {panelHint}
          </p>
        </div>
        {props.kind === "diagram" && props.diagram && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.12] shadow-[inset_0_0_12px_rgba(255,255,255,0.03)]">
            <LayoutTypeIcon layout={props.diagram.layout} className="w-3.5 h-3.5 text-cyan-100/75" />
            <span className="text-[10px] font-semibold text-white/55 uppercase tracking-widest">
              {props.diagram.layout}
            </span>
          </div>
        )}
      </div>

      {/* Body — sorter gets no padding so it fills the card edge-to-edge */}
      <div className={`relative z-10 ${props.kind === "diagram" && props.diagram?.layout === "sorter" ? "" : "p-6 md:p-7"}`}>
        {props.kind === "diagram" && props.diagram && (
          <DiagramRenderer diagram={props.diagram} onNodeClick={props.onNodeClick} />
        )}
        {props.kind === "quiz" && props.quiz && (
          <QuizRenderer
            quiz={props.quiz}
            conceptId={props.conceptId ?? null}
            irisText={props.irisText}
            onAnswer={props.onAnswer}
          />
        )}
      </div>
    </motion.div>
  );
}

function LayoutTypeIcon({ layout, className = "" }: { layout: string; className?: string }) {
  const iconCls = className || "w-3 h-3 text-white/30";
  switch (layout) {
    case "orbital": return <Sparkles className={iconCls} />;
    case "flow": return <ArrowRight className={iconCls} />;
    case "grid": return <LayoutGrid className={iconCls} />;
    case "list": return <List className={iconCls} />;
    default: return <Layers className={iconCls} />;
  }
}

// ─── Diagram dispatcher ───────────────────────────────────────────────────────

function DiagramRenderer({
  diagram,
  onNodeClick,
}: {
  diagram: DiagramScene;
  onNodeClick?: (node: DiagramNode) => void;
}) {
  // Planet Sorter: skip the motion wrapper so Konva owns the full container
  if (diagram.layout === "sorter") {
    return (
      <PlanetSorter
        embedded
        onComplete={() =>
          onNodeClick?.({
            id: "sorter_complete",
            label: "Completed the Planet Sorter!",
            sublabel: "All 8 planets placed in the correct orbits",
          })
        }
      />
    );
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={diagram.layout}
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -10 }}
        transition={{ duration: 0.3 }}
      >
        {diagram.layout === "orbital" && <OrbitalDiagram nodes={diagram.nodes} onNodeClick={onNodeClick} />}
        {diagram.layout === "flow" && <FlowDiagram nodes={diagram.nodes} onNodeClick={onNodeClick} />}
        {diagram.layout === "grid" && <GridDiagram nodes={diagram.nodes} onNodeClick={onNodeClick} />}
        {diagram.layout === "list" && <ListDiagram nodes={diagram.nodes} onNodeClick={onNodeClick} />}
        {!diagram.layout && <ListDiagram nodes={diagram.nodes} onNodeClick={onNodeClick} />}
      </motion.div>
    </AnimatePresence>
  );
}


// ─── Animated Solar System Orbital Diagram ────────────────────────────────────

// Color palette derived from planet name heuristics
const PLANET_COLORS: Record<string, string> = {
  sun: "#FF9500", mercury: "#A5A5A5", venus: "#E3BB76", earth: "#2271B3",
  mars: "#E27B58", jupiter: "#D39C7E", saturn: "#C5AB6E", uranus: "#BBE1E4",
  neptune: "#6081FF",
};

function getPlanetColor(node: DiagramNode, index: number): string {
  const key = node.id?.toLowerCase() ?? node.label?.toLowerCase() ?? "";
  for (const [k, v] of Object.entries(PLANET_COLORS)) {
    if (key.includes(k)) return v;
  }
  // Fallback palette by position
  const fallbacks = ["#8B7CF7","#60A5FA","#34D399","#F59E0B","#EF4444","#A78BFA","#38BDF8","#4ADE80"];
  return fallbacks[index % fallbacks.length];
}

function getPlanetSize(node: DiagramNode, index: number, total: number): number {
  // Center node is bigger; outer nodes gradually shrink slightly
  if (node.role === "center") return 22;
  const base = 10;
  const shrink = Math.max(0, (index - 3)) * 0.5;
  return Math.max(6, base - shrink);
}

function getOrbitRadius(distance: number, total: number): number {
  const base = 68;
  const step = Math.min(38, 240 / Math.max(total, 1));
  return base + (distance - 1) * step;
}

function getOrbitSpeed(distance: number): number {
  // Inner planets faster, outer slower
  const speeds = [0.009, 0.006, 0.004, 0.003, 0.002, 0.0015, 0.001, 0.0008];
  return speeds[Math.min(distance - 1, speeds.length - 1)];
}

function OrbitalDiagram({
  nodes,
  onNodeClick,
}: {
  nodes: DiagramNode[];
  onNodeClick?: (node: DiagramNode) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const anglesRef = useRef<number[]>([]);
  const [selected, setSelected] = useState<DiagramNode | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const positionsRef = useRef<{ x: number; y: number; node: DiagramNode; r: number }[]>([]);

  const centerNode = nodes.find((n) => n.role === "center") ?? nodes[0];
  const orbitNodes = useMemo(() =>
    [...nodes.filter((n) => n.id !== centerNode?.id)]
      .sort((a, b) => (a.distance ?? 1) - (b.distance ?? 1)),
    [nodes, centerNode]
  );

  // Init random starting angles
  useEffect(() => {
    anglesRef.current = orbitNodes.map(() => Math.random() * Math.PI * 2);
  }, [orbitNodes.length]);

  // Stars (stable across renders)
  const stars = useMemo(() => Array.from({ length: 120 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.2 + 0.2,
    o: Math.random() * 0.6 + 0.2,
  })), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;

    const draw = () => {
      const W = canvas.offsetWidth;
      const H = canvas.offsetHeight;
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      const ctx = canvas.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const CX = W / 2;
      const CY = H / 2;

      // ── stars ──
      stars.forEach(s => {
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${s.o})`;
        ctx.fill();
      });

      // ── orbit rings ──
      orbitNodes.forEach((node, i) => {
        const dist = node.distance ?? (i + 1);
        const r = getOrbitRadius(dist, orbitNodes.length);
        ctx.beginPath();
        ctx.arc(CX, CY, r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.07)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // ── sun glow ──
      const sunGlow = ctx.createRadialGradient(CX, CY, 0, CX, CY, 56);
      sunGlow.addColorStop(0, "rgba(255,220,50,0.5)");
      sunGlow.addColorStop(0.5, "rgba(255,120,20,0.25)");
      sunGlow.addColorStop(1, "rgba(255,60,0,0)");
      ctx.beginPath();
      ctx.arc(CX, CY, 56, 0, Math.PI * 2);
      ctx.fillStyle = sunGlow;
      ctx.fill();

      // ── sun body ──
      const sunR = 22;
      const sunBody = ctx.createRadialGradient(CX - 6, CY - 6, 0, CX, CY, sunR);
      sunBody.addColorStop(0, "#FFF700");
      sunBody.addColorStop(0.5, "#FF9500");
      sunBody.addColorStop(1, "#FF4500");
      ctx.beginPath();
      ctx.arc(CX, CY, sunR, 0, Math.PI * 2);
      ctx.fillStyle = sunBody;
      ctx.shadowBlur = 20;
      ctx.shadowColor = "#FF6622";
      ctx.fill();
      ctx.shadowBlur = 0;

      // ── sun label ──
      ctx.font = "bold 10px sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.textAlign = "center";
      ctx.fillText((centerNode?.emoji ?? "☀️") + " " + (centerNode?.label?.toUpperCase() ?? "SUN"), CX, CY + sunR + 14);

      // ── advance angles ──
      const newPositions: typeof positionsRef.current = [];

      orbitNodes.forEach((node, i) => {
        const dist = node.distance ?? (i + 1);
        const orbitR = getOrbitRadius(dist, orbitNodes.length);
        const speed = getOrbitSpeed(dist);
        anglesRef.current[i] = ((anglesRef.current[i] ?? 0) + speed) % (Math.PI * 2);
        const angle = anglesRef.current[i];
        const px = CX + Math.cos(angle) * orbitR;
        const py = CY + Math.sin(angle) * orbitR;
        const pR = getPlanetSize(node, i, orbitNodes.length);
        const color = getPlanetColor(node, i);
        const isHov = hoveredId === node.id;
        const isSel = selected?.id === node.id;

        newPositions.push({ x: px, y: py, node, r: pR + 6 });

        // planet glow (if selected/hovered)
        if (isSel || isHov) {
          ctx.beginPath();
          ctx.arc(px, py, pR + 8, 0, Math.PI * 2);
          ctx.fillStyle = color + "33";
          ctx.fill();
        }

        // planet body
        const grad = ctx.createRadialGradient(px - pR * 0.3, py - pR * 0.3, 0, px, py, pR);
        grad.addColorStop(0, "#fff");
        grad.addColorStop(0.2, color);
        grad.addColorStop(1, color + "99");
        ctx.beginPath();
        ctx.arc(px, py, pR, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.shadowBlur = isSel ? 18 : 8;
        ctx.shadowColor = color;
        ctx.fill();
        ctx.shadowBlur = 0;

        // selected ring
        if (isSel) {
          ctx.beginPath();
          ctx.arc(px, py, pR + 5, 0, Math.PI * 2);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // saturn rings
        if (node.label?.toLowerCase().includes("saturn") || node.id?.toLowerCase().includes("saturn")) {
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, 0.35);
          ctx.beginPath();
          ctx.arc(0, 0, pR + 9, 0, Math.PI * 2);
          ctx.arc(0, 0, pR + 3, 0, Math.PI * 2, true);
          ctx.fillStyle = "rgba(197,171,110,0.5)";
          ctx.fill();
          ctx.restore();
        }

        // emoji
        ctx.font = `${pR * 1.4}px serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(0,0,0,0)";
        ctx.fillText(node.emoji ?? "●", px, py);

        // label
        ctx.font = `bold 9px sans-serif`;
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = isSel ? color : "rgba(255,255,255,0.55)";
        ctx.textAlign = "center";
        ctx.fillText(node.label.toUpperCase(), px, py + pR + 12);
      });

      positionsRef.current = newPositions;
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [stars, orbitNodes, centerNode, selected, hoveredId]);

  // ── Mouse interaction ──
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let found: string | null = null;
    for (const p of positionsRef.current) {
      const dist = Math.hypot(mx - p.x, my - p.y);
      if (dist <= p.r + 4) { found = p.node.id; break; }
    }
    setHoveredId(found);
    (e.target as HTMLCanvasElement).style.cursor = found ? "pointer" : "default";
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    for (const p of positionsRef.current) {
      if (Math.hypot(mx - p.x, my - p.y) <= p.r + 4) {
        setSelected(p.node);
        onNodeClick?.(p.node);
        // Confetti burst
        import("canvas-confetti").then(({ default: confetti }) => {
          const color = getPlanetColor(p.node, 0);
          confetti({
            particleCount: 60,
            spread: 55,
            origin: {
              x: (rect.left + mx) / window.innerWidth,
              y: (rect.top + my) / window.innerHeight,
            },
            colors: [color, "#ffffff", "#ffd700"],
          });
        });
        break;
      }
    }
  };

  return (
    <div className="relative w-full" style={{ height: "clamp(340px, 58vh, 500px)" }}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredId(null)}
        onClick={handleClick}
      />

      {/* Info card */}
      <AnimatePresence mode="wait">
        {selected ? (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[90%] max-w-sm px-5 py-4 rounded-2xl border shadow-2xl backdrop-blur-xl z-10"
            style={{
              background: `linear-gradient(135deg, ${getPlanetColor(selected, 0)}18, rgba(10,12,28,0.9))`,
              borderColor: `${getPlanetColor(selected, 0)}40`,
            }}
          >
            <button
              className="absolute top-3 right-3 text-white/30 hover:text-white/80 transition-colors text-lg leading-none"
              onClick={() => setSelected(null)}
            >
              ×
            </button>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">{selected.emoji}</span>
              <span className="text-[16px] font-bold text-white tracking-tight">{selected.label}</span>
            </div>
            {selected.sublabel && (
              <p className="text-[12px] text-white/55 leading-relaxed font-medium italic">
                "{selected.sublabel}"
              </p>
            )}
          </motion.div>
        ) : (
          <motion.p
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] text-white/28 tracking-[0.22em] uppercase font-semibold whitespace-nowrap"
          >
            Tap a planet to inspect its details
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Diagram Tile Component ──────────────────────────────────────────────────

interface DiagramTileProps {
  node: DiagramNode;
  isSelected: boolean;
  onClick: () => void;
  layoutId: string;
  className?: string;
  key?: string | number;
}

function DiagramTile({
  node,
  isSelected,
  onClick,
  layoutId,
  className = "",
}: DiagramTileProps) {
  return (
    <motion.button
      layoutId={layoutId}
      onClick={onClick}
      className={`relative group/tile flex flex-col items-center gap-3 p-5 rounded-2xl border transition-all duration-300 ${
        isSelected
          ? "border-[var(--color-accent)]/40 bg-[var(--color-accent)]/15 shadow-[0_0_20px_rgba(139,123,247,0.15)]"
          : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.15] hover:bg-white/[0.04]"
      } ${className}`}
    >
      {isSelected && (
        <motion.div
          layoutId={`${layoutId}-glow`}
          className="absolute inset-0 rounded-2xl bg-[var(--color-accent)]/5 blur-xl -z-10"
        />
      )}
      <div className="relative">
        <span className="text-4xl leading-none transition-transform group-hover/tile:scale-110 duration-300 block">
          {node.emoji}
        </span>
        {isSelected && (
          <motion.div
            layoutId={`${layoutId}-active-dot`}
            className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[var(--color-accent)] rounded-full border border-white shadow-sm"
          />
        )}
      </div>
      <div className="flex flex-col items-center gap-1 min-w-0">
        <span className="text-[14px] font-bold text-white/90 text-center leading-tight tracking-tight">
          {node.label}
        </span>
        {node.sublabel && (
          <span
            className={`text-[11px] text-center leading-relaxed transition-colors line-clamp-2 italic px-2 ${
              isSelected ? "text-[var(--color-accent)] font-medium" : "text-white/30 group-hover/tile:text-white/40"
            }`}
          >
            {node.sublabel}
          </span>
        )}
      </div>
    </motion.button>
  );
}

// ─── Flow layout ──────────────────────────────────────────────────────────────

function FlowDiagram({
  nodes,
  onNodeClick,
}: {
  nodes: DiagramNode[];
  onNodeClick?: (node: DiagramNode) => void;
}) {
  const [selected, setSelected] = useState<DiagramNode | null>(null);
  const sorted = [...nodes].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div className="py-4 px-2 overflow-x-auto no-scrollbar">
      <div className="flex items-center justify-center gap-4 min-w-max mx-auto">
        {sorted.map((node, i) => {
          const isSelected = selected?.id === node.id;
          return (
            <div key={node.id} className="flex items-center gap-4">
              <DiagramTile
                layoutId={`tile-${node.id}`}
                node={node}
                isSelected={isSelected}
                onClick={() => {
                  setSelected(node);
                  onNodeClick?.(node);
                }}
                className="w-40"
              />
              {i < sorted.length - 1 && (
                <div className="flex-shrink-0 flex items-center justify-center w-8 group">
                  <ArrowRight className="w-5 h-5 text-white/10 group-hover:text-[var(--color-accent)]/30 transition-colors duration-500" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── List layout ──────────────────────────────────────────────────────────────

function ListDiagram({
  nodes,
  onNodeClick,
}: {
  nodes: DiagramNode[];
  onNodeClick?: (node: DiagramNode) => void;
}) {
  const [selected, setSelected] = useState<DiagramNode | null>(null);

  return (
    <div className="flex flex-col gap-3 py-2 max-w-xl mx-auto">
      {nodes.map((node) => {
        const isSelected = selected?.id === node.id;
        return (
          <motion.button
            key={node.id}
            layoutId={`tile-${node.id}`}
            onClick={() => {
              setSelected(node);
              onNodeClick?.(node);
            }}
            className={`flex items-center gap-5 px-6 py-5 rounded-2xl border text-left transition-all duration-300 group ${
              isSelected
                ? "border-[var(--color-accent)]/40 bg-[var(--color-accent)]/10 shadow-[inner_0_0_20px_rgba(139,123,247,0.05)]"
                : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12] hover:bg-white/[0.04]"
            }`}
          >
            <div className="w-14 h-14 rounded-xl bg-white/[0.03] flex items-center justify-center text-3xl group-hover:scale-110 transition-transform duration-300 border border-white/[0.05]">
              {node.emoji}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[16px] font-bold text-white/90 tracking-tight">{node.label}</div>
              {node.sublabel && (
                <div
                  className={`text-[12px] mt-1 leading-snug transition-colors line-clamp-2 ${
                    isSelected ? "text-[var(--color-accent)]/80 italic" : "text-white/35"
                  }`}
                >
                  {node.sublabel}
                </div>
              )}
            </div>
            {isSelected && (
              <motion.div
                layoutId="active-check"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-6 h-6 rounded-full bg-[var(--color-accent)] flex items-center justify-center shadow-lg"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-white" />
              </motion.div>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

// ─── Grid layout ──────────────────────────────────────────────────────────────

function GridDiagram({
  nodes,
  onNodeClick,
}: {
  nodes: DiagramNode[];
  onNodeClick?: (node: DiagramNode) => void;
}) {
  const [selected, setSelected] = useState<DiagramNode | null>(null);
  const cols = nodes.length <= 4 ? 2 : 3;

  return (
    <div
      className="grid gap-4 py-2"
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {nodes.map((node) => {
        const isSelected = selected?.id === node.id;
        return (
          <DiagramTile
            key={node.id}
            layoutId={`tile-${node.id}`}
            node={node}
            isSelected={isSelected}
            onClick={() => {
              setSelected(node);
              onNodeClick?.(node);
            }}
          />
        );
      })}
    </div>
  );
}

// ─── Quiz renderer ────────────────────────────────────────────────────────────

function QuizRenderer({
  quiz,
  conceptId,
  irisText,
  onAnswer,
}: {
  quiz: QuizData;
  conceptId: string | null;
  irisText?: string;
  onAnswer?: (result: Record<string, unknown>) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const isCorrect = answered && selected === quiz.correctIndex;

  const handleSelect = (i: number) => {
    if (answered) return;
    setSelected(i);
    onAnswer?.({
      selectedIndex: i,
      correct: i === quiz.correctIndex,
      conceptId: conceptId ?? null,
    });
  };

  const handleRetry = () => {
    setSelected(null);
  };

  return (
    <div className="max-w-xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl border border-white/[0.12] bg-white/[0.03] px-5 py-4 shadow-[inset_0_0_24px_rgba(255,255,255,0.02)]"
      >
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/35 mb-2">
          Question
        </p>
        <p className="text-white/90 text-[18px] font-semibold tracking-tight leading-relaxed">
          {quiz.question}
        </p>
      </motion.div>

      <div className="flex flex-col gap-3">
        {quiz.options.map((opt, i) => {
          let cls =
            "border-white/[0.12] bg-white/[0.03] text-white/80 hover:border-cyan-200/35 hover:bg-cyan-200/[0.05] cursor-pointer";
          if (answered) {
            if (i === quiz.correctIndex && isCorrect) {
              cls = "border-emerald-400/45 bg-emerald-500/12 text-emerald-200 shadow-[0_0_28px_rgba(16,185,129,0.14)]";
            } else if (i === selected && !isCorrect) {
              cls = "border-rose-400/45 bg-rose-500/10 text-rose-200";
            } else {
              cls = "border-white/[0.04] bg-transparent text-white/20 cursor-default";
            }
          }
          return (
            <motion.button
              key={i}
              whileHover={!answered ? { x: 4 } : {}}
              onClick={() => handleSelect(i)}
              disabled={answered}
              className={`w-full text-left px-5 py-4 rounded-2xl border transition-all duration-300 group relative overflow-hidden ${cls}`}
            >
              <div className="flex items-center gap-4 relative z-10">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold border transition-colors flex-shrink-0 ${
                  answered && i === quiz.correctIndex && isCorrect
                    ? "bg-emerald-500/25 border-emerald-400/50 text-emerald-100"
                    : answered && i === selected && !isCorrect
                      ? "bg-rose-500/20 border-rose-400/50 text-rose-100"
                      : "bg-white/[0.05] border-white/15 text-white/80"
                }`}>
                  {String.fromCharCode(65 + i)}
                </div>
                <span className="text-[15px] font-medium flex-1 tracking-tight leading-snug">{opt}</span>
                {answered && i === quiz.correctIndex && isCorrect && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="p-1 rounded-full bg-emerald-500/20 flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  </motion.div>
                )}
                {answered && i === selected && !isCorrect && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="p-1 rounded-full bg-red-500/20 flex-shrink-0">
                    <XCircle className="w-5 h-5 text-red-400" />
                  </motion.div>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {answered && (
          <motion.div
            key={isCorrect ? "correct" : "wrong"}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className={`mt-5 p-4 rounded-2xl border shadow-2xl relative overflow-hidden backdrop-blur-xl ${
              isCorrect ? "border-emerald-400/30 bg-emerald-500/[0.08]" : "border-amber-400/35 bg-amber-500/[0.08]"
            }`}
          >
            <div className="relative z-10 flex items-start gap-3">
              <span className="text-xl flex-shrink-0 mt-0.5">{isCorrect ? "🎉" : "💡"}</span>
              <div className="flex-1 min-w-0">
                <AnimatePresence mode="wait">
                  {irisText ? (
                    <motion.p
                      key={irisText}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`text-[14px] font-medium leading-relaxed italic ${
                        isCorrect ? "text-emerald-300" : "text-amber-300"
                      }`}
                    >
                      "{irisText}"
                    </motion.p>
                  ) : (
                    <motion.p
                      key="default"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`text-[14px] font-medium leading-relaxed ${
                        isCorrect ? "text-emerald-300" : "text-amber-300/80"
                      }`}
                    >
                      {isCorrect ? "Amazing! That's exactly right." : "Iris is thinking of a hint..."}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {!isCorrect && (
              <motion.button
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                onClick={handleRetry}
                className="mt-3 w-full py-2.5 rounded-xl border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] text-[13px] font-semibold text-white/70 transition-all tracking-wide"
              >
                Try Again
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
