import { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import { cn } from "@/src/lib/utils";
import { Iridescence } from "./Iridescence";

interface BreathingOrbProps {
  isListening?: boolean;
  isSpeaking?: boolean;
  className?: string;
  onClick?: () => void;
}

function useAudioLevel() {
  const levelRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    ctxRef.current?.close();
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  const start = useCallback(async () => {
    stop();
    try {
      const ctx = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
      ctxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      analyserRef.current = analyser;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b) / data.length;
        const norm = Math.min(1, Math.max(0, (avg - 16) / 90));
        levelRef.current += (norm - levelRef.current) * 0.15;
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
      setReady(true);
    } catch (err: any) {
      setError(err.message);
    }
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { levelRef, ready, error, start };
}

export function BreathingOrb({
  isListening,
  isSpeaking,
  className,
  onClick,
}: BreathingOrbProps) {
  const { levelRef, ready, error, start } = useAudioLevel();
  const [level, setLevel] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      setLevel((prev) => prev + (levelRef.current - prev) * 0.25);
      raf = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(raf);
  }, [levelRef]);

  const amplitude = 0.18 + level * 1.7;
  const speed = 0.75 + level * 0.5;
  const scale = 1 + level * 0.35;
  const glowOpacity = 0.15 + level * 1.8;

  const handleClick = () => {
    if (!ready) {
      start();
    }
    if (onClick) onClick();
  };

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center",
        className
      )}
    >
      <div
        onClick={handleClick}
        className="relative w-full max-w-[220px] md:max-w-[260px] aspect-square cursor-pointer group"
      >
        {/* Outer Glow */}
        <div
          className="absolute inset-[-20%] rounded-full bg-[var(--color-accent)] blur-[100px] transition-opacity duration-700"
          style={{ opacity: glowOpacity }}
        />

        {/* Orb Body */}
        <div
          className="relative h-full w-full rounded-full overflow-hidden shadow-[0_0_80px_rgba(120,100,240,0.2)] border border-white/[0.08]"
          style={{
            transform: `scale(${scale})`,
            transition: "transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)",
          }}
        >
          <Iridescence
            amplitude={amplitude}
            speed={speed}
            color={[0.45, 0.35, 1.0]}
          />

          <div className="absolute inset-0 bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.1),transparent)] pointer-events-none" />
        </div>

        {/* Hover Prompt */}
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[3px] rounded-full opacity-0 group-hover:opacity-100 transition-all duration-500">
            <div className="flex flex-col items-center gap-2">
              <span className="text-[10px] uppercase tracking-[0.35em] font-semibold text-white/90">
                Activate Iris
              </span>
              <div className="w-6 h-px bg-white/25" />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-8 flex flex-col items-center gap-4">
          <div className="px-4 py-2 glass-panel border-red-500/20 bg-red-500/5">
            <p className="text-red-400 text-[10px] font-mono uppercase tracking-[0.15em]">
              {error.includes("Permission denied")
                ? "Microphone Access Required"
                : `Audio Error: ${error}`}
            </p>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              start();
            }}
            className="text-[10px] uppercase tracking-widest text-white/35 hover:text-white/80 underline underline-offset-8 transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Listening Indicator */}
      {ready && (
        <div className="mt-8 flex gap-[3px]">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              animate={{ height: [3, 14, 3] }}
              transition={{
                duration: 0.6,
                repeat: Infinity,
                delay: i * 0.12,
              }}
              className="w-[3px] bg-[var(--color-accent)] rounded-full"
              style={{ height: 3 + level * 18 }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
