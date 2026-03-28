import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { AlertCircle, Award, Clapperboard, Loader2, Star } from "lucide-react";

interface LessonCompleteProps {
  topicLabel: string;
  totalSteps: number;
  irisText: string;
  isSpeaking: boolean;
  isGeneratingBadge: boolean;
  recapStatus: "idle" | "generating" | "ready" | "failed";
  recapMessage?: string;
  recapError?: string | null;
  onOpenJourney: () => void;
  onClaim: () => void;
}

export function LessonComplete({
  topicLabel,
  totalSteps,
  irisText,
  isSpeaking,
  isGeneratingBadge,
  recapStatus,
  recapMessage,
  recapError,
  onOpenJourney,
  onClaim,
}: LessonCompleteProps) {
  const confettiRef = useRef(false);

  useEffect(() => {
    if (confettiRef.current) return;
    confettiRef.current = true;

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
      transition={{ duration: 0.4 }}
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#080A18]/85 backdrop-blur-xl"
    >
      {/* Glow background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[var(--color-accent)]/20 blur-[120px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center px-8 max-w-md w-full">
        {/* Stars animation */}
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 }}
          className="relative mb-6"
        >
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[var(--color-accent)] to-blue-500 flex items-center justify-center shadow-[0_0_60px_rgba(139,123,247,0.5)]">
            <Star className="w-12 h-12 text-white fill-white" />
          </div>
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.08, type: "spring", stiffness: 300 }}
              className="absolute w-3 h-3 rounded-full bg-amber-400"
              style={{
                top: `${50 + 52 * Math.sin((i / 5) * Math.PI * 2)}%`,
                left: `${50 + 52 * Math.cos((i / 5) * Math.PI * 2)}%`,
                transform: "translate(-50%, -50%)",
              }}
            />
          ))}
        </motion.div>

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <p className="text-[11px] uppercase tracking-[0.3em] text-[var(--color-accent)] font-semibold mb-2">
            Lesson Complete
          </p>
          <h1 className="text-3xl md:text-4xl font-serif italic text-white/95 leading-tight mb-1">
            You did it!
          </h1>
          <p className="text-[13px] text-white/40 font-light">
            {topicLabel} — {totalSteps} {totalSteps === 1 ? "step" : "steps"} mastered
          </p>
        </motion.div>

        {/* Iris quote */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="mt-7 mb-8 px-6 py-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] w-full"
        >
          <div className="flex items-center gap-2 mb-2">
            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isSpeaking ? "bg-emerald-400 animate-pulse" : "bg-[var(--color-accent)]/60"}`} />
            <span className="text-[10px] uppercase tracking-widest text-white/25 font-medium">Iris</span>
          </div>
          <p className="text-[14px] font-serif italic text-white/70 leading-relaxed text-left">
            {irisText || "You've done an incredible job today — I'm so proud of you! 🌟"}
          </p>
        </motion.div>

        {/* CTA */}
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          onClick={onClaim}
          disabled={isGeneratingBadge}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="flex items-center gap-2.5 px-8 py-3.5 rounded-xl text-sm font-semibold tracking-wide bg-[var(--color-accent)] hover:opacity-90 shadow-lg shadow-[var(--color-accent)]/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          {isGeneratingBadge ? (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
              />
              Generating badge...
            </>
          ) : (
            <>
              <Award className="w-4 h-4" />
              Claim your badge
            </>
          )}
        </motion.button>

        {recapStatus === "generating" && (
          <div className="mt-4 text-[12px] text-white/45 flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{recapMessage || "Creating your recap video..."}</span>
          </div>
        )}

        {recapStatus === "failed" && (
          <div className="mt-4 text-[12px] text-red-200/85 flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{recapError || "Recap video generation failed."}</span>
          </div>
        )}

        {recapStatus === "ready" && (
          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75 }}
            onClick={onOpenJourney}
            className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] text-[12px] tracking-wide hover:bg-white/[0.08] transition-colors"
          >
            <Clapperboard className="w-4 h-4" />
            View Recap Video
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
