import React, { useState, useEffect, useRef, useMemo } from "react";
import { Stage, Layer, Circle, Ring, Group, Text } from "react-konva";
import { motion, AnimatePresence } from "motion/react";
import { RefreshCw, Trophy } from "lucide-react";
import confetti from "canvas-confetti";
import { PLANETS, type PlanetData } from "../constants";

interface PlacedPlanet extends PlanetData {
  currentOrbitIndex: number | null;
  isCorrect: boolean;
  x: number;
  y: number;
}

interface PlanetSorterProps {
  /** When true: renders inside the IrisCanvas card (no back button, fixed height) */
  embedded?: boolean;
  /** Called when all planets are in the right orbits */
  onComplete?: () => void;
  /** Called when back button is clicked (standalone mode only) */
  onBack?: () => void;
}

const DOCK_HEIGHT = 90;
const SUN_RADIUS = 28;

export const PlanetSorter: React.FC<PlanetSorterProps> = ({
  embedded = false,
  onComplete,
  onBack,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: embedded ? 480 : window.innerHeight });
  const [placedPlanets, setPlacedPlanets] = useState<PlacedPlanet[]>([]);
  const [isComplete, setIsComplete] = useState(false);

  // Center of the orbit system — pushed up to leave room for the dock
  const centerX = dimensions.width / 2;
  const centerY = (dimensions.height - DOCK_HEIGHT) / 2;

  // Compute orbit radii to always fit the available space
  const orbitRadii = useMemo(() => {
    const usableR = Math.min(centerX * 0.9, centerY * 0.88);
    const minR = Math.max(22, usableR * 0.16);
    return PLANETS.map((_, i) =>
      minR + (i * (usableR - minR)) / (PLANETS.length - 1)
    );
  }, [centerX, centerY]);

  // Initialise (or reset) planets in a shuffled dock row
  const initPlanets = (w: number, h: number) => {
    const dockY = h - DOCK_HEIGHT / 2;
    const totalW = PLANETS.length * 52;
    const startX = Math.max(30, (w - totalW) / 2 + 26);
    const shuffled = [...PLANETS].sort(() => Math.random() - 0.5);
    return shuffled.map((p, i) => ({
      ...p,
      currentOrbitIndex: null,
      isCorrect: false,
      x: startX + i * 52,
      y: dockY,
    }));
  };

  useEffect(() => {
    const measure = () => {
      if (containerRef.current) {
        const w = containerRef.current.offsetWidth;
        const h = containerRef.current.offsetHeight;
        setDimensions({ width: w, height: h });
        setPlacedPlanets(initPlanets(w, h));
        setIsComplete(false);
      }
    };
    const ro = new ResizeObserver(measure);
    if (containerRef.current) ro.observe(containerRef.current);
    measure();
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDragEnd = (e: any, planetName: string) => {
    const { x, y } = e.target.position();

    // Find the nearest orbit ring within snap distance
    const SNAP_THRESHOLD = 36;
    let nearestIndex = -1;
    let minDist = SNAP_THRESHOLD;
    const distFromCenter = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);

    orbitRadii.forEach((r, i) => {
      const d = Math.abs(distFromCenter - r);
      if (d < minDist) { minDist = d; nearestIndex = i; }
    });

    setPlacedPlanets((prev) => {
      const next = prev.map((p) => {
        if (p.name !== planetName) return p;

        if (nearestIndex !== -1) {
          // Don't allow two planets on the same orbit
          const occupied = prev.some(
            (o) => o.currentOrbitIndex === nearestIndex && o.name !== planetName
          );
          if (!occupied) {
            const correctIndex = p.order - 1;
            const isCorrect = nearestIndex === correctIndex;
            const angle = Math.atan2(y - centerY, x - centerX);
            const snappedX = centerX + Math.cos(angle) * orbitRadii[nearestIndex];
            const snappedY = centerY + Math.sin(angle) * orbitRadii[nearestIndex];

            if (isCorrect) {
              confetti({
                particleCount: 25,
                spread: 45,
                origin: {
                  x: snappedX / dimensions.width,
                  y: snappedY / dimensions.height,
                },
                colors: [p.color, "#ffffff"],
              });
            }

            return { ...p, currentOrbitIndex: nearestIndex, isCorrect, x: snappedX, y: snappedY };
          }
        }

        // Didn't snap — send back to dock
        const dockY = dimensions.height - DOCK_HEIGHT / 2;
        return { ...p, currentOrbitIndex: null, isCorrect: false, x, y: dockY };
      });

      if (next.every((p) => p.isCorrect) && !isComplete) {
        setIsComplete(true);
        confetti({ particleCount: 200, spread: 160, origin: { y: 0.55 } });
        setTimeout(() => onComplete?.(), 800);
      }

      return next;
    });
  };

  const reset = () => {
    setPlacedPlanets(initPlanets(dimensions.width, dimensions.height));
    setIsComplete(false);
  };

  const containerClass = embedded
    ? "relative w-full bg-[#050510] overflow-hidden rounded-b-3xl"
    : "relative w-full h-screen bg-[#050510] overflow-hidden font-sans";

  const containerStyle = embedded ? { height: 480 } : undefined;

  return (
    <div ref={containerRef} className={containerClass} style={containerStyle}>
      {/* Header (standalone only) */}
      {!embedded && (
        <div className="absolute top-8 left-8 z-10 flex items-center gap-6">
          <button
            onClick={onBack}
            className="p-3 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 text-white transition-all"
          >
            ← Back
          </button>
          <div className="flex flex-col">
            <h1 className="text-3xl font-black text-white tracking-tighter uppercase italic">
              Planet <span className="text-orange-500">Sorter</span>
            </h1>
            <p className="text-[10px] text-white/50 uppercase tracking-[0.2em] font-mono">
              Drag the planets to their correct orbits!
            </p>
          </div>
        </div>
      )}

      {/* Embedded instruction bar */}
      {embedded && (
        <div className="absolute top-3 left-0 right-0 z-10 flex justify-center">
          <span className="text-[11px] font-semibold text-white/40 uppercase tracking-[0.18em]">
            Drag each planet to its correct orbit
          </span>
        </div>
      )}

      {/* Reset button */}
      <button
        onClick={reset}
        className="absolute top-3 right-4 z-10 p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/50 hover:text-white transition-all"
        title="Reset"
      >
        <RefreshCw size={14} />
      </button>

      {/* Konva Stage */}
      <Stage width={dimensions.width} height={dimensions.height}>
        <Layer>
          {/* Orbit rings */}
          {orbitRadii.map((r, i) => {
            const hasCorrect = placedPlanets.some((p) => p.currentOrbitIndex === i && p.isCorrect);
            return (
              <Circle
                key={`orbit-${i}`}
                x={centerX}
                y={centerY}
                radius={r}
                stroke={hasCorrect ? "rgba(74, 222, 128, 0.25)" : "rgba(255,255,255,0.06)"}
                strokeWidth={1.5}
                dash={[8, 5]}
              />
            );
          })}

          {/* Sun */}
          <Circle
            x={centerX}
            y={centerY}
            radius={SUN_RADIUS}
            fillRadialGradientStartRadius={0}
            fillRadialGradientEndRadius={SUN_RADIUS}
            fillRadialGradientStartPoint={{ x: 0, y: 0 }}
            fillRadialGradientEndPoint={{ x: 0, y: 0 }}
            fillRadialGradientColorStops={[0, "#FFF700", 0.5, "#FF9500", 1, "#FF4500"]}
            shadowBlur={18}
            shadowColor="#FF6500"
            shadowOpacity={0.7}
          />
          <Text
            x={centerX - 14}
            y={centerY + SUN_RADIUS + 5}
            text="☀️ SUN"
            fontSize={8}
            fill="rgba(255,200,80,0.6)"
            width={28}
            align="center"
          />

          {/* Orbit number labels */}
          {orbitRadii.map((r, i) => (
            <Text
              key={`label-${i}`}
              x={centerX + r - 6}
              y={centerY - 7}
              text={`${i + 1}`}
              fontSize={7}
              fill="rgba(255,255,255,0.2)"
            />
          ))}

          {/* Planets */}
          {placedPlanets.map((planet) => (
            <Group
              key={planet.name}
              x={planet.x}
              y={planet.y}
              draggable={!planet.isCorrect}
              onDragEnd={(e) => handleDragEnd(e, planet.name)}
            >
              <Circle
                radius={planet.radius}
                fill={planet.color}
                shadowBlur={planet.isCorrect ? 12 : 4}
                shadowColor={planet.color}
                shadowOpacity={planet.isCorrect ? 0.8 : 0.4}
                stroke={planet.isCorrect ? "#4ade80" : "rgba(255,255,255,0.15)"}
                strokeWidth={planet.isCorrect ? 1.5 : 0.5}
              />
              {planet.name === "Saturn" && (
                <Ring
                  innerRadius={planet.radius + 3}
                  outerRadius={planet.radius + 8}
                  fill="rgba(197,171,110,0.45)"
                  rotation={30}
                />
              )}
              <Text
                text={planet.name.toUpperCase()}
                fontSize={7}
                fill="rgba(255,255,255,0.65)"
                y={planet.radius + 5}
                x={-18}
                width={36}
                align="center"
              />
              {planet.isCorrect && (
                <Text
                  text="✓"
                  fontSize={11}
                  fill="#4ade80"
                  y={-planet.radius - 13}
                  x={-5}
                  fontStyle="bold"
                />
              )}
            </Group>
          ))}
        </Layer>
      </Stage>

      {/* Dock separator */}
      <div
        className="absolute left-0 right-0 border-t border-white/[0.06] pointer-events-none"
        style={{ bottom: DOCK_HEIGHT }}
      />

      {/* Win overlay */}
      <AnimatePresence>
        {isComplete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.88, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 22 }}
              className="bg-zinc-900 border border-white/10 rounded-[32px] p-10 max-w-sm w-full text-center flex flex-col gap-6 shadow-2xl"
            >
              <div className="w-20 h-20 bg-orange-500 rounded-full flex items-center justify-center mx-auto shadow-[0_0_40px_rgba(249,115,22,0.5)]">
                <Trophy size={38} className="text-black" />
              </div>
              <div>
                <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">
                  Master <span className="text-orange-500">Astronomer!</span>
                </h2>
                <p className="text-white/50 text-sm mt-2 leading-relaxed">
                  All 8 planets restored to their correct orbits.
                </p>
              </div>
              <button
                onClick={reset}
                className="w-full py-3.5 bg-white/10 hover:bg-white/15 text-white font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 text-sm"
              >
                <RefreshCw size={15} />
                Play Again
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
