import { motion } from "motion/react";
import { AlertCircle, Award, Download, Loader2, Share2, X } from "lucide-react";
import { resolveRecapPlaybackUrl } from "../services/recapService";
import type { LessonRecapRecord } from "../services/wsService";

interface Badge {
  id: string;
  title: string;
  imageUrl: string;
  date: string;
}

interface BadgeGalleryProps {
  badges: Badge[];
  recaps: LessonRecapRecord[];
  isLoadingRecaps: boolean;
  recapStatus: {
    status: "idle" | "generating" | "ready" | "failed";
    message: string;
    recapId: string | null;
    error: string | null;
  };
  onClose: () => void;
}

export function BadgeGallery({
  badges,
  recaps,
  isLoadingRecaps,
  recapStatus,
  onClose,
}: BadgeGalleryProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/60 backdrop-blur-lg"
    >
      <motion.div
        initial={{ scale: 0.95, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        className="w-full max-w-5xl glass-panel-strong p-10 md:p-12 relative overflow-hidden"
      >
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-[var(--color-accent)]/5 blur-[120px] rounded-full pointer-events-none" />

        <div className="flex justify-between items-start mb-10">
          <div>
            <h2 className="text-3xl md:text-4xl font-serif italic mb-2">
              Your Learning Journey
            </h2>
            <p className="text-[11px] uppercase tracking-widest text-white/30">
              Achievement Postcards
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 glass-panel flex items-center justify-center hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {recapStatus.status === "generating" && (
          <div className="mb-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 flex items-center gap-3 text-white/70">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent)]" />
            <span className="text-[12px]">{recapStatus.message || "Generating recap video..."}</span>
          </div>
        )}
        {recapStatus.status === "failed" && recapStatus.error && (
          <div className="mb-6 rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 flex items-center gap-3 text-red-200">
            <AlertCircle className="w-4 h-4" />
            <span className="text-[12px]">{recapStatus.error}</span>
          </div>
        )}

        <div className="mb-8">
          <h3 className="text-lg font-serif italic mb-1">Lesson Recap Videos</h3>
          <p className="text-[11px] uppercase tracking-widest text-white/25 mb-4">
            Tailored Veo summaries of what the learner explored and fixed
          </p>
          {isLoadingRecaps ? (
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 text-[12px] text-white/35 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading recap history...
            </div>
          ) : recaps.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 text-[12px] text-white/30">
              No recap videos yet. Finish a lesson and Iris will generate one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {recaps.map((recap) => {
                const playbackUrl = resolveRecapPlaybackUrl(recap);
                const created = new Date(recap.createdAt).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });
                const incorrectCount = recap.summary?.quiz?.incorrectAttempts ?? 0;
                const reviewedCount = recap.summary?.reviewed?.subtopics?.length ?? 0;

                return (
                  <div
                    key={recap.id}
                    className="rounded-2xl border border-white/[0.08] bg-white/[0.02] overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-medium text-white/85">{recap.topic}</h4>
                        <p className="text-[10px] uppercase tracking-widest text-white/30">{created}</p>
                      </div>
                      <span className="text-[10px] uppercase tracking-widest px-2 py-1 rounded bg-white/5 text-white/40">
                        {recap.status}
                      </span>
                    </div>

                    {recap.status === "ready" && playbackUrl ? (
                      <video
                        controls
                        preload="metadata"
                        className="w-full aspect-video bg-black"
                        src={playbackUrl}
                      />
                    ) : (
                      <div className="w-full aspect-video bg-black/40 flex items-center justify-center text-[12px] text-white/35 px-4 text-center">
                        {recap.status === "generating" && "Generating recap video..."}
                        {recap.status === "failed" && (recap.error || "Recap generation failed")}
                        {recap.status === "ready" && !playbackUrl && "Video ready but no playable URL was returned."}
                      </div>
                    )}

                    <div className="px-4 py-3 flex items-center gap-3 text-[11px] text-white/45">
                      <span>{incorrectCount} incorrect attempts reviewed</span>
                      <span>•</span>
                      <span>{reviewedCount} subtopics covered</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <h3 className="text-lg font-serif italic mb-1">Achievement Postcards</h3>
        <p className="text-[11px] uppercase tracking-widest text-white/25 mb-4">
          Badges and celebration art
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {badges.map((badge) => (
            <motion.div
              key={badge.id}
              whileHover={{ y: -6 }}
              className="group"
            >
              <div className="aspect-[4/3] glass-panel overflow-hidden relative mb-3">
                <img
                  src={badge.imageUrl}
                  alt={badge.title}
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 gap-2">
                  <button className="flex-1 py-2 glass-panel text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-white/15">
                    <Download className="w-3 h-3" /> Save
                  </button>
                  <button className="flex-1 py-2 glass-panel text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-white/15">
                    <Share2 className="w-3 h-3" /> Share
                  </button>
                </div>
              </div>
              <h3 className="font-serif italic text-lg">{badge.title}</h3>
              <p className="text-[10px] uppercase tracking-widest text-white/25">
                {badge.date}
              </p>
            </motion.div>
          ))}

          {badges.length === 0 && (
            <div className="col-span-full py-20 flex flex-col items-center justify-center text-center opacity-20">
              <Award className="w-14 h-14 mb-4 stroke-1" />
              <p className="font-serif italic text-xl">
                Complete your first lesson to earn a badge
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
