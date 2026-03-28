import { motion } from "motion/react";
import { Camera, Mic, MicOff, Video, VideoOff, X } from "lucide-react";
import { useState, useRef, useEffect } from "react";

export function LiveSession() {
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isCameraOn) {
      navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then(stream => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        })
        .catch(err => console.error("Error accessing media devices:", err));
    } else {
      const stream = videoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    }
  }, [isCameraOn]);

  return (
    <div className="fixed bottom-8 right-8 flex flex-col items-end gap-4 z-50">
      {/* Video Preview */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-48 h-64 glass-panel overflow-hidden relative shadow-2xl"
      >
        {isCameraOn ? (
          <video 
            ref={videoRef} 
            autoPlay 
            muted 
            playsInline 
            className="w-full h-full object-cover grayscale brightness-75 contrast-125"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-black/40">
            <VideoOff className="w-8 h-8 text-white/20" />
          </div>
        )}
        
        {/* Overlay Labels */}
        <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/40 backdrop-blur-md border border-white/10">
          <span className="text-[10px] uppercase tracking-widest font-medium text-white/60">Student View</span>
        </div>
      </motion.div>

      {/* Controls */}
      <div className="flex gap-2">
        <button 
          onClick={() => setIsMicOn(!isMicOn)}
          className="w-12 h-12 glass-panel flex items-center justify-center hover:bg-white/10 transition-colors"
        >
          {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5 text-red-400" />}
        </button>
        <button 
          onClick={() => setIsCameraOn(!isCameraOn)}
          className="w-12 h-12 glass-panel flex items-center justify-center hover:bg-white/10 transition-colors"
        >
          {isCameraOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5 text-red-400" />}
        </button>
        <button className="w-12 h-12 glass-panel flex items-center justify-center hover:bg-red-500/20 transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
