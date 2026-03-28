import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertCircle, Clapperboard, Loader2, Star, CheckCircle2, Sparkles, BookOpen } from "lucide-react";

interface LessonCompleteProps {
  topicLabel: string;
  totalSteps: number;
  irisText: string;
  isSpeaking: boolean;
  recapStatus: "idle" | "generating" | "ready" | "failed";
  recapMessage?: string;
  recapError?: string | null;
  onOpenJourney: () => void;
  onFinish: () => void;
}

export function LessonComplete({
  topicLabel,
  totalSteps,
  irisText,
  isSpeaking,
  recapStatus,
  recapMessage,
  recapError,
  onOpenJourney,
  onFinish,
}: LessonCompleteProps) {
  const confettiRef = useRef(false);
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    if (confettiRef.current) return;
    confettiRef.current = true;

    // Show stats after a short delay
    setTimeout(() => setShowStats(true), 800);

    import("canvas-confetti").then(({ default: confetti }) => {
      const fire = (angle: number, origin: { x: number; y: number }) =>
        confetti({
          particleCount: 80,
          angle,
          spread: 55,
          origin,
          colors: ["#8B7CF7", "#60A5FA", "#34D399", "#F59E0B", "#ffffff"],
        });

      setTimeout(() => {
        fire(60, { x: 0, y: 0.65 });
        fire(120, { x: 1, y: 0.65 });
      }, 200);
      setTimeout(() => {
        fire(75, { x: 0.2, y: 0.5 });
        fire(105, { x: 0.8, y: 0.5 });
      }, 500);
      setTimeout(() => {
        confetti({
          particleCount: 120,
          spread: 100,
          origin: { x: 0.5, y: 0.4 },
          colors: ["#8B7CF7", "#F59E0B", "#ffffff", "#60A5FA"],
        });
      }, 900);
    });
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#060812]/90 backdrop-blur-2xl overflow-hidden"
    >
      {/* Dynamic ambient background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.15, 0.25, 0.15] 
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-[var(--color-accent)]/20 blur-[130px] rounded-full" 
        />
        <motion.div 
          animate={{ 
            scale: [1.2, 1, 1.2],
            opacity: [0.1, 0.2, 0.1] 
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-400/10 blur-[120px] rounded-full" 
        />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-2xl w-full">
        {/* Main Badge/Icon */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.1 }}
          className="relative mb-8"
        >
          <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-[var(--color-accent)] via-[#9F92FF] to-blue-500 flex items-center justify-center shadow-[0_0_80px_rgba(139,123,247,0.4)] rotate-12">
            <Star className="w-14 h-14 text-white fill-white/20" />
          </div>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute -inset-4 border border-white/10 rounded-[2.5rem] pointer-events-none"
          />
          <Sparkles className="absolute -top-4 -right-4 w-8 h-8 text-amber-300 animate-pulse" />
        </motion.div>

        {/* Success Header */}
        <div className="space-y-2 mb-10">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-[10px] uppercase tracking-[0.4em] text-[var(--color-accent)] font-bold"
          >
            Lesson Accomplished
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-4xl md:text-5xl font-serif italic text-white leading-tight"
          >
            Stellar Work!
          </motion.h1>
          <motion.div
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 80 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="h-px bg-white/10 mx-auto mt-4"
          />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-10 w-full max-w-md">
           <AnimatePresence>
            {showStats && (
              <>
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="glass-panel-strong p-4 text-left border-white/5 bg-white/5 rounded-2xl"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-serif italic text-white mb-0.5">{totalSteps}</div>
                  <div className="text-[10px] uppercase tracking-wider text-white/30 font-medium">Concepts Mastered</div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="glass-panel-strong p-4 text-left border-white/5 bg-white/5 rounded-2xl"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3">
                    <BookOpen className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="text-sm font-medium text-white/90 truncate mb-0.5" title={topicLabel}>
                    {topicLabel}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-white/30 font-medium">Journey Topic</div>
                </motion.div>
              </>
            )}
           </AnimatePresence>
        </div>


        {/* Action Section */}
        <div className="flex flex-col items-center gap-5 w-full">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center"
          >
            <motion.button
              whileHover={{ scale: 1.02, backgroundColor: "rgba(139, 123, 247, 0.9)" }}
              whileTap={{ scale: 0.98 }}
              onClick={onFinish}
              className="px-10 py-4 rounded-2xl text-sm font-bold tracking-widest uppercase bg-[var(--color-accent)] text-white shadow-xl shadow-[var(--color-accent)]/25 transition-all w-full sm:w-auto min-w-[200px]"
            >
              Finish Lesson
            </motion.button>

            <AnimatePresence>
              {recapStatus === "ready" && (
                <motion.button
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  whileHover={{ scale: 1.02, backgroundColor: "rgba(255, 255, 255, 0.08)" }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onOpenJourney}
                  className="flex items-center justify-center gap-3 px-8 py-4 rounded-2xl border border-white/15 bg-white/5 text-sm font-bold tracking-widest uppercase text-white/90 transition-all w-full sm:w-auto"
                >
                  <Clapperboard className="w-4 h-4 text-emerald-400" />
                  Watch Recap
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Inline recap status */}
          <AnimatePresence mode="wait">
            {recapStatus === "generating" && (
              <motion.div 
                key="generating"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-3 py-2 px-4 rounded-full bg-white/5 border border-white/5"
              >
                <div className="relative w-4 h-4">
                  <Loader2 className="absolute inset-0 w-4 h-4 animate-spin text-[var(--color-accent)]" />
                </div>
                <span className="text-[11px] font-medium text-white/40 tracking-wider uppercase">
                  {recapMessage || "Crafting your recap video..."}
                </span>
              </motion.div>
            )}

            {recapStatus === "failed" && (
              <motion.div 
                key="failed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2.5 text-red-400/80 px-4 py-2"
              >
                <AlertCircle className="w-4 h-4" />
                <span className="text-[11px] font-medium uppercase tracking-wider">
                  {recapError || "Recap failed to generate"}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
