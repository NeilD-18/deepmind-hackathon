import { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { EventEntry } from "../types";

const TYPE_CONFIG: Record<
  EventEntry["type"],
  { badge: string; badgeBg: string; dot: string }
> = {
  system: {
    badge: "text-white/30",
    badgeBg: "bg-white/5",
    dot: "bg-white/20",
  },
  engage: {
    badge: "text-emerald-400/80",
    badgeBg: "bg-emerald-400/8",
    dot: "bg-emerald-400",
  },
  bkt: {
    badge: "text-[var(--color-accent)]/80",
    badgeBg: "bg-[var(--color-accent)]/8",
    dot: "bg-[var(--color-accent)]",
  },
  tutor: {
    badge: "text-sky-400/80",
    badgeBg: "bg-sky-400/8",
    dot: "bg-sky-400",
  },
  warn: {
    badge: "text-amber-400/80",
    badgeBg: "bg-amber-400/8",
    dot: "bg-amber-400",
  },
};

const TYPE_LABEL: Record<EventEntry["type"], string> = {
  system: "SYS",
  engage: "ENG",
  bkt: "BKT",
  tutor: "AI",
  warn: "WARN",
};

interface EventLogProps {
  events: EventEntry[];
}

export function EventLog({ events }: EventLogProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [events.length]);

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-2 flex items-center justify-between flex-shrink-0">
        <span className="text-[10px] uppercase tracking-widest text-white/20">
          Event Log
        </span>
        <span className="text-[10px] font-mono text-white/12">
          {events.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-2 space-y-px custom-scrollbar">
        <AnimatePresence initial={false}>
          {events.map((event) => {
            const cfg = TYPE_CONFIG[event.type];
            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-center gap-2.5 py-1 group"
              >
                <span className="text-[9px] text-white/15 font-mono tabular-nums flex-shrink-0 w-[52px]">
                  {event.ts}
                </span>
                <span
                  className={`text-[9px] font-semibold font-mono px-1.5 py-0.5 rounded flex-shrink-0 ${cfg.badge} ${cfg.badgeBg}`}
                >
                  {TYPE_LABEL[event.type]}
                </span>
                <span className="text-[11px] text-white/55 truncate">
                  {event.label}
                </span>
                {event.detail && (
                  <span className="text-[11px] text-white/22 flex-shrink-0">
                    {event.detail}
                  </span>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
