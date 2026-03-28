import { motion, AnimatePresence } from "motion/react";
import { Maximize2, Share2, Download } from "lucide-react";

interface Diagram {
  id: string;
  title: string;
  imageUrl: string;
  timestamp: string;
}

interface DiagramPanelProps {
  diagrams: Diagram[];
}

export function DiagramPanel({ diagrams }: DiagramPanelProps) {
  return (
    <div className="h-full flex flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif italic text-3xl text-white/90">Visual Insights</h2>
          <p className="text-xs uppercase tracking-[0.2em] text-white/40 mt-1">Real-time generated aids</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-4 space-y-8 custom-scrollbar">
        <AnimatePresence mode="popLayout">
          {diagrams.map((diagram, index) => (
            <motion.div
              key={diagram.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: index * 0.1 }}
              className="group"
            >
              <div className="relative aspect-video glass-panel overflow-hidden group-hover:border-orange-500/30 transition-colors">
                <img 
                  src={diagram.imageUrl} 
                  alt={diagram.title}
                  className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                  referrerPolicy="no-referrer"
                />
                
                {/* Overlay Controls */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{diagram.title}</span>
                    <div className="flex gap-2">
                      <button className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"><Maximize2 className="w-4 h-4" /></button>
                      <button className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"><Share2 className="w-4 h-4" /></button>
                      <button className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"><Download className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex justify-between items-center px-1">
                <span className="text-[10px] uppercase tracking-widest text-white/30">{diagram.timestamp}</span>
                <span className="text-[10px] text-orange-400 italic">Generated for clarification</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {diagrams.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-20 py-20">
            <div className="w-16 h-16 border border-dashed border-white rounded-full mb-4 flex items-center justify-center">
              <div className="w-8 h-8 bg-white/20 rounded-full animate-pulse" />
            </div>
            <p className="text-sm italic font-serif">Awaiting student interaction...</p>
          </div>
        )}
      </div>
    </div>
  );
}
