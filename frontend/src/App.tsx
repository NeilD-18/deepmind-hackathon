import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { BreathingOrb } from "./components/BreathingOrb";
import { LiveSession } from "./components/LiveSession";
import { DiagramPanel } from "./components/DiagramPanel";
import { BadgeGallery } from "./components/BadgeGallery";
import { geminiService } from "./services/geminiService";
import { Sparkles, BookOpen, History, Settings, Award, Loader2 } from "lucide-react";

export default function App() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showBadges, setShowBadges] = useState(false);
  const [isGeneratingBadge, setIsGeneratingBadge] = useState(false);
  
  const [badges, setBadges] = useState([
    {
      id: "1",
      title: "Master of Quantum Basics",
      imageUrl: "https://picsum.photos/seed/quantum/800/600",
      date: "MARCH 24, 2026"
    }
  ]);

  const [diagrams] = useState([
    {
      id: "1",
      title: "Photosynthesis Cycle",
      imageUrl: "https://images.unsplash.com/photo-1545239351-ef35f43d514b?auto=format&fit=crop&w=800&q=80",
      timestamp: "10:42 AM"
    },
    {
      id: "2",
      title: "Molecular Bond Structure",
      imageUrl: "https://images.unsplash.com/photo-1532187875605-1ef6402393d3?auto=format&fit=crop&w=800&q=80",
      timestamp: "10:45 AM"
    }
  ]);

  const handleCompleteLesson = async () => {
    setIsGeneratingBadge(true);
    const imageUrl = await geminiService.generateCompletionBadge("Quantum Mechanics");
    if (imageUrl) {
      setBadges(prev => [{
        id: Date.now().toString(),
        title: "Quantum Mechanics Explorer",
        imageUrl,
        date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()
      }, ...prev]);
      setShowBadges(true);
    }
    setIsGeneratingBadge(false);
  };

  return (
    <main className="relative h-screen w-full flex overflow-hidden">
      {/* Background Atmosphere */}
      <div className="absolute inset-0 atmosphere pointer-events-none" />
      
      {/* Left Navigation Rail - Hidden on small screens */}
      <nav className="hidden md:flex w-20 h-full glass-panel rounded-none border-y-0 border-l-0 flex-col items-center py-8 gap-8 z-20">
        <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-500/20">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        
        <div className="flex-1 flex flex-col gap-4">
          <button className="w-12 h-12 flex items-center justify-center text-white/40 hover:text-white transition-colors">
            <BookOpen className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setShowBadges(true)}
            className="w-12 h-12 flex items-center justify-center text-white/40 hover:text-white transition-colors"
          >
            <Award className="w-6 h-6" />
          </button>
          <button className="w-12 h-12 flex items-center justify-center text-white/40 hover:text-white transition-colors">
            <History className="w-6 h-6" />
          </button>
        </div>

        <button className="w-12 h-12 flex items-center justify-center text-white/40 hover:text-white transition-colors">
          <Settings className="w-6 h-6" />
        </button>
      </nav>

      {/* Main Content Area */}
      <section className="flex-1 flex flex-col relative z-10 overflow-hidden">
        {/* Header */}
        <header className="h-20 flex items-center justify-between px-6 md:px-12">
          <div className="flex items-center gap-4">
            <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
            <h1 className="text-[10px] md:text-sm font-medium tracking-[0.3em] uppercase opacity-60">Lumina Session Active</h1>
          </div>
          <button 
            onClick={handleCompleteLesson}
            disabled={isGeneratingBadge}
            className="glass-panel px-4 md:px-6 py-2 text-[10px] uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-3 disabled:opacity-50"
          >
            {isGeneratingBadge ? <Loader2 className="w-3 h-3 animate-spin" /> : <Award className="w-3 h-3" />}
            <span className="hidden sm:inline">Complete Lesson</span>
          </button>
        </header>

        {/* Hero Area - The Breathing Orb */}
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-8 md:gap-12 w-full"
          >
            <BreathingOrb 
              isListening={isListening} 
              isSpeaking={isSpeaking} 
              className="cursor-pointer"
              onClick={() => {
                if (!isListening && !isSpeaking) setIsListening(true);
                else if (isListening) { setIsListening(false); setIsSpeaking(true); }
                else setIsSpeaking(false);
              }}
            />
            
            <div className="text-center space-y-4 max-w-md px-4">
              <h2 className="text-2xl md:text-4xl font-serif italic text-white/90">
                {isListening ? "Listening to your thoughts..." : 
                 isSpeaking ? "Explaining the concept..." : 
                 "Ready to begin our lesson?"}
              </h2>
              <p className="text-xs md:text-sm text-white/40 leading-relaxed font-light">
                {isListening ? "I'm analyzing your questions and body language to better assist you." :
                 isSpeaking ? "Focus on the visual aids appearing on your right." :
                 "Click the Lumina orb to start your interactive learning journey."}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Footer Stats */}
        <footer className="h-24 flex items-center px-6 md:px-12 gap-6 md:gap-12 overflow-x-auto no-scrollbar">
          <div className="flex flex-col flex-shrink-0">
            <span className="text-[10px] uppercase tracking-widest opacity-30">Engagement</span>
            <span className="text-lg md:text-xl font-light">84%</span>
          </div>
          <div className="flex flex-col flex-shrink-0">
            <span className="text-[10px] uppercase tracking-widest opacity-30">Confusion Level</span>
            <span className="text-lg md:text-xl font-light text-orange-400">Low</span>
          </div>
          <div className="flex flex-col flex-shrink-0 min-w-[150px]">
            <span className="text-[10px] uppercase tracking-widest opacity-30">Lesson Progress</span>
            <div className="w-full md:w-48 h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: "65%" }}
                className="h-full bg-orange-500"
              />
            </div>
          </div>
        </footer>
      </section>

      {/* Right Sidebar - Diagrams - Hidden on small screens */}
      <aside className="hidden lg:block w-[450px] h-full glass-panel rounded-none border-y-0 border-r-0 z-20">
        <DiagramPanel diagrams={diagrams} />
      </aside>

      {/* Floating Live Session Controls */}
      <LiveSession />

      {/* Overlays */}
      <AnimatePresence>
        {showBadges && (
          <BadgeGallery 
            badges={badges} 
            onClose={() => setShowBadges(false)} 
          />
        )}
      </AnimatePresence>
    </main>
  );
}
