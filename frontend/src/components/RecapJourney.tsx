import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertCircle, Loader2, X, Play, Clock, Sparkles, BookOpen, Target, ChevronRight } from "lucide-react";
import { resolveRecapPlaybackUrl } from "../services/recapService";
import type { LessonRecapRecord } from "../services/wsService";

interface RecapJourneyProps {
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

export function RecapJourney({
  recaps,
  isLoadingRecaps,
  recapStatus,
  onClose,
}: RecapJourneyProps) {
  const [selectedRecapId, setSelectedRecapId] = useState<string | null>(null);

  const selectedRecap = recaps.find(r => r.id === selectedRecapId);
  const playbackUrl = selectedRecap ? resolveRecapPlaybackUrl(selectedRecap) : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-[#060812]/80 backdrop-blur-2xl overflow-y-auto no-scrollbar"
    >
      {/* Background decoration */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-[var(--color-accent)]/5 blur-[140px] rounded-full" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-blue-500/5 blur-[120px] rounded-full" />
      </div>

      <div className="relative min-h-screen flex flex-col items-center py-12 px-6 md:px-12 w-full max-w-7xl mx-auto">
        {/* Header */}
        <header className="w-full flex justify-between items-end mb-16">
          <div className="space-y-2">
            <motion.div 
               initial={{ opacity: 0, x: -20 }}
               animate={{ opacity: 1, x: 0 }}
               className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--color-accent)]/20 bg-[var(--color-accent)]/5 mb-2"
            >
              <Sparkles className="w-3 h-3 text-[var(--color-accent)]" />
              <span className="text-[10px] uppercase tracking-[0.2em] text-[var(--color-accent)] font-bold">Your Learning Odyssey</span>
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl md:text-6xl font-serif italic text-white"
            >
              The Recap Gallery
            </motion.h2>
          </div>
          
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="w-14 h-14 rounded-2xl glass-panel-strong flex items-center justify-center text-white/40 hover:text-white hover:border-white/20 transition-all"
          >
            <X className="w-6 h-6" />
          </motion.button>
        </header>

        {/* Current generation status banner */}
        <AnimatePresence>
          {recapStatus.status === "generating" && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full glass-panel-strong border-[var(--color-accent)]/20 bg-[var(--color-accent)]/5 p-6 rounded-3xl mb-12 flex flex-col md:flex-row items-center gap-6"
            >
              <div className="w-12 h-12 rounded-2xl bg-[var(--color-accent)]/10 flex items-center justify-center flex-shrink-0 animate-pulse">
                <Loader2 className="w-6 h-6 text-[var(--color-accent)] animate-spin" />
              </div>
              <div className="flex-1 text-center md:text-left">
                <h4 className="text-white font-medium mb-1">Iris is creating a new recap...</h4>
                <p className="text-white/40 text-sm tracking-wide">{recapStatus.message || "Synthesizing your session highlights into a personalized video."}</p>
              </div>
              <div className="px-5 py-2 rounded-full border border-white/10 bg-white/5 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold">
                In Progress
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Gallery Content */}
        <div className="w-full">
          {isLoadingRecaps ? (
            <div className="flex flex-col items-center justify-center py-32 space-y-4">
              <Loader2 className="w-10 h-10 text-white/10 animate-spin" />
              <p className="text-white/20 text-sm tracking-widest uppercase">Consulting the archives...</p>
            </div>
          ) : recaps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 space-y-6 text-center">
              <div className="w-24 h-24 rounded-3xl bg-white/[0.02] border border-white/[0.05] flex items-center justify-center">
                <BookOpen className="w-10 h-10 text-white/10" />
              </div>
              <div>
                <h3 className="text-2xl font-serif italic text-white/40 mb-2">A blank page in your story</h3>
                <p className="text-white/20 text-sm max-w-xs mx-auto">Complete your first lesson with Iris to generate a personalized video recap.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {recaps.map((recap, idx) => (
                <RecapCard 
                  key={recap.id} 
                  recap={recap} 
                  index={idx}
                  onClick={() => setSelectedRecapId(recap.id)} 
                />
              ))}
            </div>
          )}
        </div>

        {/* Video Player Modal Overlay */}
        <AnimatePresence>
          {selectedRecapId && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-12"
            >
              <div 
                className="absolute inset-0 bg-[#060812]/95 backdrop-blur-md" 
                onClick={() => setSelectedRecapId(null)}
              />
              
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="relative w-full max-w-5xl glass-panel-strong overflow-hidden rounded-[2.5rem] bg-[#0b0f24] shadow-2xl"
              >
                <div className="flex flex-col h-full">
                  <div className="flex justify-between items-center px-8 py-6 border-b border-white/5">
                    <div>
                      <h3 className="text-2xl font-serif italic text-white mb-1">{selectedRecap?.topic}</h3>
                      <div className="text-[10px] uppercase tracking-widest text-white/30 font-bold">
                        <span className="text-[var(--color-accent)]">Personalized Session Recap</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setSelectedRecapId(null)}
                      className="p-3 rounded-xl hover:bg-white/5 text-white/30 hover:text-white transition-all"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <div className="aspect-video bg-black relative">
                    {playbackUrl ? (
                      <video 
                        src={playbackUrl} 
                        controls 
                        autoPlay 
                        className="w-full h-full"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 text-white/20">
                         <AlertCircle className="w-12 h-12" />
                         <p className="text-sm tracking-widest uppercase">Video context unavailable</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="p-8 bg-white/5 grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                       <h5 className="text-[10px] uppercase tracking-[0.2em] text-white/25 font-bold">Focus Area</h5>
                       <p className="text-white/80 font-medium">{selectedRecap?.topic}</p>
                    </div>
                    <div className="space-y-2">
                       <h5 className="text-[10px] uppercase tracking-[0.2em] text-white/25 font-bold">Learner Snapshot</h5>
                       <p className="text-white/80 font-medium">
                         {selectedRecap?.summary?.reviewed?.subtopics?.length ?? 0} concepts thoroughly explored
                       </p>
                    </div>
                    <div className="space-y-2">
                       <h5 className="text-[10px] uppercase tracking-[0.2em] text-white/25 font-bold">Clarity Milestones</h5>
                       <p className="text-white/80 font-medium">
                         {selectedRecap?.summary?.quiz?.incorrectAttempts ?? 0} sticking points clarified by Iris
                       </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function RecapCard({ recap, index, onClick }: { recap: LessonRecapRecord; index: number; onClick: () => void }) {
  const incorrect = recap.summary?.quiz?.incorrectAttempts ?? 0;
  const reviewed = recap.summary?.reviewed?.subtopics?.length ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 * (index % 5), duration: 0.5 }}
      whileHover={{ y: -8 }}
      className="group relative cursor-pointer"
      onClick={onClick}
    >
      <div className="absolute -inset-1 bg-gradient-to-br from-[var(--color-accent)]/20 to-blue-500/0 rounded-[2rem] blur opacity-0 group-hover:opacity-100 transition-duration-500" />
      
      <div className="relative glass-panel-strong p-6 bg-[#121629]/40 border-white/5 rounded-[2rem] overflow-hidden flex flex-col h-full h-[420px]">
        {/* Thumbnail area */}
        <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#080A18] mb-6 shadow-inner">
           {recap.status === "ready" ? (
             <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[var(--color-accent)]/10 to-[#080A18]">
                <div className="w-16 h-16 rounded-full glass-panel-strong flex items-center justify-center text-white group-hover:scale-110 transition-transform duration-500">
                  <Play className="w-6 h-6 fill-current ml-1" />
                </div>
             </div>
           ) : (
             <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3 bg-[#080A18]">
                <Loader2 className="w-8 h-8 text-white/5 animate-spin" />
                <span className="text-[9px] uppercase tracking-[0.2em] text-white/20 font-bold">{recap.status}</span>
             </div>
           )}
           
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col">
          <div className="mb-4">
             <h4 className="text-xl font-serif italic text-white mb-2 group-hover:text-[var(--color-accent)] transition-colors">{recap.topic}</h4>
             <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold">
               <Clock className="w-3 h-3" />
               <span>Personalized Journey</span>
             </div>
          </div>

          <div className="mt-auto space-y-3 pt-6 border-t border-white/5">
             <div className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2 text-white/40 font-medium">
                   <Target className="w-3.5 h-3.5 text-emerald-400/60" />
                   <span>Clarified</span>
                </div>
                <span className="text-white/80 font-mono">{incorrect} mistakes</span>
             </div>
             <div className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2 text-white/40 font-medium">
                   <Sparkles className="w-3.5 h-3.5 text-blue-400/60" />
                   <span>Explored</span>
                </div>
                <span className="text-white/80 font-mono">{reviewed} concepts</span>
             </div>
          </div>
        </div>

        {/* Interaction hint */}
        <div className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-2 group-hover:translate-x-0 transition-transform">
           <ChevronRight className="w-5 h-5 text-[var(--color-accent)]" />
        </div>
      </div>
    </motion.div>
  );
}
