import { useState, useRef, useEffect, useCallback } from "react";
import { Mic, MicOff, Video, VideoOff } from "lucide-react";

const CAPTURE_INTERVAL_MS = 1000;
const CAPTURE_WIDTH = 512;
const JPEG_QUALITY = 0.6;

interface CameraFeedProps {
  onVideoFrame?: (base64Jpeg: string) => void;
  isMicMuted?: boolean;
  onMicMuteToggle?: () => void;
}

export function CameraFeed({
  onVideoFrame,
  isMicMuted = false,
  onMicMuteToggle,
}: CameraFeedProps) {
  const [isCameraOn, setIsCameraOn] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onVideoFrameRef = useRef(onVideoFrame);
  onVideoFrameRef.current = onVideoFrame;

  const stopCapture = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startCapture = useCallback(() => {
    stopCapture();
    intervalRef.current = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || !onVideoFrameRef.current) return;

      const aspect = video.videoHeight / video.videoWidth;
      canvas.width = CAPTURE_WIDTH;
      canvas.height = Math.round(CAPTURE_WIDTH * aspect);

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
      const base64 = dataUrl.split(",")[1];
      if (base64) {
        onVideoFrameRef.current(base64);
      }
    }, CAPTURE_INTERVAL_MS);
  }, [stopCapture]);

  useEffect(() => {
    if (isCameraOn) {
      navigator.mediaDevices
        .getUserMedia({ video: true })
        .then((stream) => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            startCapture();
          }
        })
        .catch((err) => console.error("Camera error:", err));
    } else {
      stopCapture();
      const stream = videoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    }
    return () => stopCapture();
  }, [isCameraOn, startCapture, stopCapture]);

  return (
    <div className="h-full flex flex-col">
      <canvas ref={canvasRef} className="hidden" />

      {/* Header */}
      <div className="px-5 py-2.5 border-t border-white/[0.04] flex items-center justify-between flex-shrink-0">
        <span className="text-[10px] uppercase tracking-widest text-white/22">
          Student View
        </span>
        <span className="text-[10px] font-medium text-white/25 italic">
          Iris is watching
        </span>
      </div>

      {/* Video */}
      <div className="flex-1 relative overflow-hidden mx-4 rounded-xl bg-black/20">
        {isCameraOn ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover brightness-[0.82] saturate-[0.6]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/10">
            <VideoOff className="w-6 h-6" />
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="px-4 py-3 flex items-center justify-center gap-1.5 flex-shrink-0">
        <button
          onClick={onMicMuteToggle}
          className="w-8 h-8 glass-panel flex items-center justify-center hover:bg-white/[0.06] transition-colors"
          title={isMicMuted ? "Unmute mic" : "Mute mic"}
        >
          {isMicMuted ? (
            <MicOff className="w-3.5 h-3.5 text-red-400" />
          ) : (
            <Mic className="w-3.5 h-3.5" />
          )}
        </button>
        <button
          onClick={() => setIsCameraOn(!isCameraOn)}
          className="w-8 h-8 glass-panel flex items-center justify-center hover:bg-white/[0.06] transition-colors"
          title={isCameraOn ? "Stop video" : "Start video"}
        >
          {isCameraOn ? (
            <Video className="w-3.5 h-3.5" />
          ) : (
            <VideoOff className="w-3.5 h-3.5 text-red-400" />
          )}
        </button>
      </div>
    </div>
  );
}
