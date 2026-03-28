import { motion } from "motion/react";
import { Award, Download, Share2 } from "lucide-react";

interface Badge {
  id: string;
  title: string;
  imageUrl: string;
  date: string;
}

interface BadgeGalleryProps {
  badges: Badge[];
  onClose: () => void;
}

export function BadgeGallery({ badges, onClose }: BadgeGalleryProps) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/60 backdrop-blur-md"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="w-full max-w-5xl glass-panel p-12 relative overflow-hidden"
      >
        {/* Background Glow */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-orange-500/10 blur-[120px] rounded-full" />
        
        <div className="flex justify-between items-start mb-12">
          <div>
            <h2 className="text-4xl font-serif italic mb-2">Your Learning Journey</h2>
            <p className="text-sm uppercase tracking-widest text-white/40">Achievement Postcards</p>
          </div>
          <button 
            onClick={onClose}
            className="w-12 h-12 glass-panel flex items-center justify-center hover:bg-white/10 transition-colors"
          >
            <Award className="w-6 h-6" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {badges.map((badge) => (
            <motion.div 
              key={badge.id}
              whileHover={{ y: -8 }}
              className="group"
            >
              <div className="aspect-[4/3] glass-panel overflow-hidden relative mb-4">
                <img 
                  src={badge.imageUrl} 
                  alt={badge.title}
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4 gap-2">
                  <button className="flex-1 py-2 glass-panel text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-white/20">
                    <Download className="w-3 h-3" /> Save
                  </button>
                  <button className="flex-1 py-2 glass-panel text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-white/20">
                    <Share2 className="w-3 h-3" /> Share
                  </button>
                </div>
              </div>
              <h3 className="font-serif italic text-lg">{badge.title}</h3>
              <p className="text-[10px] uppercase tracking-widest text-white/30">{badge.date}</p>
            </motion.div>
          ))}
          
          {badges.length === 0 && (
            <div className="col-span-full py-20 flex flex-col items-center justify-center text-center opacity-20">
              <Award className="w-16 h-16 mb-4 stroke-1" />
              <p className="font-serif italic text-xl">Complete your first lesson to earn a badge</p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
