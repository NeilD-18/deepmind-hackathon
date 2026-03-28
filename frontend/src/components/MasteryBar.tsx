import { motion } from "motion/react";
import type { Topic, MasteryMap } from "../types";

function barColor(pct: number) {
  if (pct >= 70) return "bg-emerald-400";
  if (pct >= 40) return "bg-[var(--color-accent)]";
  return "bg-[var(--color-accent)]/40";
}

function ConceptRow({ concept, value }: { concept: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-baseline">
        <span className="text-[11px] text-white/45 font-light truncate pr-2">
          {concept}
        </span>
        <span className="text-[10px] text-white/22 tabular-nums font-mono flex-shrink-0">
          {pct}%
        </span>
      </div>
      <div className="h-px bg-white/[0.05] rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className={`h-full rounded-full ${barColor(pct)}`}
        />
      </div>
    </div>
  );
}

interface MasteryBarProps {
  topic: Topic;
  mastery: MasteryMap;
}

export function MasteryBar({ topic, mastery }: MasteryBarProps) {
  const values = topic.concepts.map((c) => mastery[c] ?? 0.15);
  const overall = values.reduce((s, v) => s + v, 0) / Math.max(values.length, 1);
  const overallPct = Math.round(overall * 100);

  return (
    <div className="flex flex-col p-5 h-full">
      <div className="mb-5 flex-shrink-0">
        <p className="text-[10px] uppercase tracking-widest text-white/22 mb-0.5">
          Knowledge State
        </p>
        <h3 className="font-serif italic text-base text-white/65 leading-tight">
          {topic.label}
        </h3>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto no-scrollbar">
        {topic.concepts.map((concept) => (
          <ConceptRow
            key={concept}
            concept={concept}
            value={mastery[concept] ?? 0.15}
          />
        ))}
      </div>

      {/* Overall */}
      <div className="mt-5 pt-4 border-t border-white/[0.04] flex-shrink-0">
        <div className="flex justify-between items-baseline mb-1.5">
          <span className="text-[10px] uppercase tracking-widest text-white/20">
            Overall
          </span>
          <span className="text-sm font-light tabular-nums text-white/60">
            {overallPct}%
          </span>
        </div>
        <div className="h-1 bg-white/[0.05] rounded-full overflow-hidden">
          <motion.div
            animate={{ width: `${overallPct}%` }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className={`h-full rounded-full ${barColor(overallPct)}`}
          />
        </div>
      </div>
    </div>
  );
}
