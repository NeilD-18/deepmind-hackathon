import React, { useState } from "react";
import { motion } from "motion/react";
import { Eye, Globe, Calculator, ArrowRight, Camera, Mic, Award } from "lucide-react";
import { TOPICS } from "../data/topics";
import type { Topic } from "../types";

const TOPIC_ICONS: Record<string, React.ReactNode> = {
  "solar-system": <Globe className="w-4 h-4" />,
  algebra: <Calculator className="w-4 h-4" />,
};

interface StartLessonProps {
  onStart: (topic: Topic) => void;
  onOpenJourney?: () => void;
  key?: any;
}

export function StartLesson({ onStart, onOpenJourney }: StartLessonProps) {
  const [selected, setSelected] = useState<Topic | null>(null);
  const [customTopic, setCustomTopic] = useState("");

  const activeTopic: Topic | null =
    selected ??
    (customTopic.trim()
      ? {
          id: "custom",
          label: customTopic.trim(),
          description: "Custom topic",
          concepts: ["Core Concepts", "Key Principles", "Applications", "Practice"],
          steps: [],
        }
      : null);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4 }}
      className="relative h-screen w-full flex flex-col items-center justify-center overflow-hidden"
    >
      <div className="absolute inset-0 atmosphere pointer-events-none" />

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex items-center gap-2.5 mb-14"
      >
        <div className="w-8 h-8 bg-[var(--color-accent)] rounded-xl flex items-center justify-center shadow-lg shadow-[var(--color-accent)]/20">
          <Eye className="w-4 h-4 text-white" />
        </div>
        <span className="text-lg font-serif italic text-white/70 tracking-wide">Iris</span>
      </motion.div>

      {/* Heading */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="text-center mb-10"
      >
        <h1 className="text-3xl md:text-[2.2rem] font-serif italic text-white/90 mb-3 leading-tight">
          What would you like to explore?
        </h1>
        <p className="text-[13px] text-white/25 font-light">
          Choose a topic to begin your interactive session with Iris
        </p>
        {onOpenJourney && (
          <button
            onClick={onOpenJourney}
            className="mt-4 inline-flex items-center gap-2 text-[11px] uppercase tracking-widest text-white/45 hover:text-white/75 transition-colors"
          >
            <Award className="w-3.5 h-3.5" />
            Open Learning Journey
          </button>
        )}
      </motion.div>

      {/* Topic Cards */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.22 }}
        className="flex flex-col sm:flex-row gap-3 mb-5"
      >
        {TOPICS.map((topic) => {
          const isActive = selected?.id === topic.id;
          return (
            <button
              key={topic.id}
              onClick={() => {
                setSelected(topic);
                setCustomTopic("");
              }}
              className={[
                "w-full sm:w-52 p-5 text-left rounded-2xl border transition-all duration-200",
                "hover:bg-white/[0.06]",
                isActive
                  ? "border-[var(--color-accent)]/40 bg-[var(--color-accent)]/[0.07]"
                  : "border-white/[0.07] bg-white/[0.02]",
              ].join(" ")}
            >
              <div
                className={[
                  "w-8 h-8 rounded-lg flex items-center justify-center mb-3 transition-colors",
                  isActive
                    ? "bg-[var(--color-accent)]/20 text-[var(--color-accent)]"
                    : "bg-white/5 text-white/35",
                ].join(" ")}
              >
                {TOPIC_ICONS[topic.id]}
              </div>
              <h3 className="font-medium text-[13px] text-white/85 mb-1">
                {topic.label}
              </h3>
              <p className="text-[11px] text-white/28 leading-relaxed">
                {topic.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1">
                {topic.concepts.slice(0, 3).map((c) => (
                  <span
                    key={c}
                    className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-white/25 uppercase tracking-wide"
                  >
                    {c}
                  </span>
                ))}
                {topic.concepts.length > 3 && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-white/20">
                    +{topic.concepts.length - 3}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </motion.div>

      {/* Custom topic input */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28 }}
        className="w-full max-w-[432px] mb-8 px-4 sm:px-0"
      >
        <input
          type="text"
          placeholder="Or enter a custom topic..."
          value={customTopic}
          onChange={(e) => {
            setCustomTopic(e.target.value);
            setSelected(null);
          }}
          className={[
            "w-full px-4 py-3 rounded-2xl border text-[13px] text-white/80",
            "placeholder:text-white/20 bg-white/[0.02] outline-none transition-colors",
            customTopic
              ? "border-[var(--color-accent)]/30"
              : "border-white/[0.07] focus:border-white/[0.14]",
          ].join(" ")}
        />
      </motion.div>

      {/* Begin button */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.33 }}
      >
        <button
          onClick={() => activeTopic && onStart(activeTopic)}
          disabled={!activeTopic}
          className={[
            "flex items-center gap-2.5 px-8 py-3 rounded-xl text-sm font-medium tracking-wide transition-all",
            "bg-[var(--color-accent)] hover:opacity-90 active:scale-[0.98]",
            "shadow-lg shadow-[var(--color-accent)]/20",
            "disabled:opacity-20 disabled:cursor-not-allowed disabled:shadow-none",
          ].join(" ")}
        >
          Begin Session
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.div>

      {/* Status strip */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55 }}
        className="absolute bottom-8 flex items-center gap-6 text-[10px] uppercase tracking-widest text-white/18"
      >
        <span className="flex items-center gap-1.5">
          <Camera className="w-3 h-3" />
          Camera ready
        </span>
        <span className="flex items-center gap-1.5">
          <Mic className="w-3 h-3" />
          Microphone ready
        </span>
      </motion.div>
    </motion.div>
  );
}
