import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Eye, Award, Loader2, Wifi, WifiOff } from "lucide-react";
import { BreathingOrb } from "./components/BreathingOrb";
import { StartLesson } from "./components/StartLesson";
import { EventLog } from "./components/EventLog";
import { MasteryBar } from "./components/MasteryBar";
import { CameraFeed } from "./components/CameraFeed";
import { BadgeGallery } from "./components/BadgeGallery";
import { IrisCanvas } from "./components/IrisCanvas";
import { LessonComplete } from "./components/LessonComplete";
import { geminiService } from "./services/geminiService";
import { audioService } from "./services/audioService";
import { useIrisSocket } from "./services/wsService";
import { listLessonRecaps } from "./services/recapService";
import type { Topic, EventEntry, MasteryMap } from "./types";
import type { ServerMessage, DiagramScene, QuizData, LessonRecapRecord } from "./services/wsService";

type ActiveDiagram = { callId: string; diagram: DiagramScene; conceptId: string | null } | null;
type ActiveQuiz = {
  callId: string;
  quiz: QuizData;
  conceptId: string | null;
  sourceTool?: string;
} | null;
type RecapGenerationStatus = "idle" | "generating" | "ready" | "failed";

/** Strip markdown and internal reasoning that Gemini 2.5 Flash sometimes leaks into transcription. */
function cleanIrisText(raw: string): string {
  // If the text starts with a **Header** reasoning block, extract only what comes after it
  const afterHeading = raw.replace(/^\*\*[^*]+\*\*\s*/g, "");

  // Strip remaining bold/italic markers
  let cleaned = afterHeading
    .replace(/\*\*([^*]*)\*\*/g, "$1")
    .replace(/\*([^*]*)\*/g, "$1");

  // If multiple sentences exist and the first looks like internal reasoning
  // (e.g. "I've confirmed…", "I'm now…"), keep only from the first quoted speech
  // or the last coherent sentence the model actually said aloud.
  const sentences = cleaned.split(/(?<=[.!?])\s+/);
  const reasoningStart = /^(I'(ve|m)|Let me|Now I|Since this|The student|I need|I should|I can)/i;
  const firstNonReasoning = sentences.findIndex((s) => !reasoningStart.test(s.trim()));
  if (firstNonReasoning > 0) {
    cleaned = sentences.slice(firstNonReasoning).join(" ");
  }

  return cleaned.trim();
}

function getTs() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function getOrCreateUserId() {
  if (typeof window === "undefined") return "local-user";
  const key = "iris_user_id";
  const existing = window.localStorage.getItem(key);
  if (existing) return existing;
  const generated = `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  window.localStorage.setItem(key, generated);
  return generated;
}

function upsertRecap(list: LessonRecapRecord[], recap: LessonRecapRecord): LessonRecapRecord[] {
  const next = list.filter((item) => item.id !== recap.id);
  next.unshift(recap);
  next.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return next;
}

function useSessionTimer(active: boolean) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!active) {
      setElapsed(0);
      return;
    }
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [active]);
  const m = Math.floor(elapsed / 60).toString().padStart(2, "0");
  const s = (elapsed % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function App() {
  const [userId] = useState(() => getOrCreateUserId());
  const [sessionState, setSessionState] = useState<"idle" | "active">("idle");
  const [topic, setTopic] = useState<Topic | null>(null);
  const [mastery, setMastery] = useState<MasteryMap>({});
  const [events, setEvents] = useState<EventEntry[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [tutorText, setTutorText] = useState("");
  const [quizIrisText, setQuizIrisText] = useState("");
  const [activeDiagram, setActiveDiagram] = useState<ActiveDiagram>(null);
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuiz>(null);
  const [showBadges, setShowBadges] = useState(false);
  const [isGeneratingBadge, setIsGeneratingBadge] = useState(false);
  const [tutorActivated, setTutorActivated] = useState(false);
  const [lessonProgress, setLessonProgress] = useState({ step: 0, total: 0, title: "" });
  const [lessonDone, setLessonDone] = useState(false);
  const [lessonDoneSteps, setLessonDoneSteps] = useState(0);
  const [recaps, setRecaps] = useState<LessonRecapRecord[]>([]);
  const [isLoadingRecaps, setIsLoadingRecaps] = useState(false);
  const [recapStatus, setRecapStatus] = useState<{
    status: RecapGenerationStatus;
    message: string;
    recapId: string | null;
    error: string | null;
  }>({
    status: "idle",
    message: "",
    recapId: null,
    error: null,
  });
  const [badges, setBadges] = useState([
    {
      id: "1",
      title: "Master of Quantum Basics",
      imageUrl: "https://picsum.photos/seed/quantum/800/600",
      date: "MARCH 24, 2026",
    },
  ]);

  const timer = useSessionTimer(sessionState === "active");
  const sendRef = useRef<((msg: any) => void) | null>(null);
  const canvasActive = activeDiagram !== null || activeQuiz !== null;
  const activeQuizRef = useRef<ActiveQuiz>(null);
  const quizAwaitingAnswerRef = useRef(false);
  activeQuizRef.current = activeQuiz;

  const addEvent = useCallback((entry: Omit<EventEntry, "id" | "ts">) => {
    setEvents((prev) => [
      ...prev,
      { ...entry, id: `${Date.now()}-${Math.random()}`, ts: getTs() },
    ]);
  }, []);

  const loadRecaps = useCallback(async () => {
    setIsLoadingRecaps(true);
    try {
      const items = await listLessonRecaps(userId);
      setRecaps(items);
    } catch (err) {
      console.error("[Recaps] Failed to load:", err);
    } finally {
      setIsLoadingRecaps(false);
    }
  }, [userId]);

  useEffect(() => {
    loadRecaps();
  }, [loadRecaps]);

  useEffect(() => {
    if (showBadges) {
      loadRecaps();
    }
  }, [showBadges, loadRecaps]);

  useEffect(() => {
    audioService.setSpeakingCallback((speaking) => {
      setIsSpeaking(speaking);
    });
    return () => {
      audioService.destroy();
    };
  }, []);

  // ── WebSocket message handler ──────────────────────────────────────────────
  const handleServerMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.type) {
        case "audio_chunk":
          if (activeQuizRef.current && quizAwaitingAnswerRef.current) {
            break;
          }
          audioService.playChunk(msg.data);
          break;

        case "tutor_response": {
          const cleaned = cleanIrisText(msg.text);
          if (activeQuizRef.current && quizAwaitingAnswerRef.current) {
            setTutorText(`Quiz time: ${activeQuizRef.current.quiz.question}`);
            break;
          }
          setTutorText(cleaned);
          if (activeQuizRef.current !== null) {
            setQuizIrisText(cleaned);
          }
          break;
        }

        case "turn_complete":
          break;

        case "show_diagram":
          console.log("[Iris App] show_diagram received:", msg.diagram?.title);
          quizAwaitingAnswerRef.current = false;
          setActiveQuiz(null);
          setActiveDiagram({ callId: msg.callId, diagram: msg.diagram, conceptId: msg.conceptId });
          break;

        case "show_quiz":
          console.log("[Iris App] show_quiz received:", msg.quiz?.question);
          quizAwaitingAnswerRef.current = true;
          setActiveDiagram(null);
          setTutorText(`Quiz time: ${msg.quiz.question}`);
          setQuizIrisText(`Let's solve this: ${msg.quiz.question}`);
          setActiveQuiz({
            callId: msg.callId,
            quiz: msg.quiz,
            conceptId: msg.conceptId,
            sourceTool: msg.sourceTool,
          });
          break;

        case "lesson_step":
          setLessonProgress({ step: msg.stepIndex, total: msg.totalSteps, title: msg.stepTitle });
          break;

        case "lesson_complete":
          quizAwaitingAnswerRef.current = false;
          setActiveDiagram(null);
          setActiveQuiz(null);
          setLessonDoneSteps(msg.totalSteps);
          setLessonDone(true);
          setRecapStatus({
            status: "generating",
            message: "Generating your personalized lesson recap video...",
            recapId: null,
            error: null,
          });
          break;

        case "lesson_recap_status":
          setRecapStatus({
            status: msg.status,
            message: msg.message ?? "",
            recapId: msg.recapId ?? null,
            error: msg.error ?? null,
          });
          if (msg.status === "ready") {
            loadRecaps();
          }
          break;

        case "lesson_recap_ready":
          setRecaps((prev) => upsertRecap(prev, msg.recap));
          setRecapStatus({
            status: "ready",
            message: "Your recap video is ready.",
            recapId: msg.recap.id,
            error: null,
          });
          break;

        case "bkt_update":
          setMastery(msg.concepts);
          break;

        case "event_logged":
          setEvents((prev) => [...prev, msg.event]);
          break;

        case "error":
          console.error("[Iris WS]", msg.message);
          setTutorText("Iris live voice is temporarily unavailable. Continuing in fallback lesson mode.");
          setIsListening(false);
          addEvent({ type: "warn", label: "Live mode warning", detail: msg.message });
          break;
      }
    },
    [addEvent, loadRecaps]
  );

  const { send, connectionState } = useIrisSocket({
    onMessage: handleServerMessage,
  });

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  // ── Mic control ─────────────────────────────────────────────────────────────
  const startListening = useCallback(async () => {
    setIsListening(true);
    try {
      await audioService.startMic((base64) => {
        sendRef.current?.({ type: "user_audio", data: base64 });
      });
    } catch (err) {
      console.error("[Mic] Failed to start:", err);
      setIsListening(false);
    }
  }, []);

  const stopListening = useCallback(() => {
    audioService.stopMic();
    setIsListening(false);
    setIsMicMuted(false);
  }, []);

  const toggleMicMute = useCallback(() => {
    setIsMicMuted((prev) => {
      const next = !prev;
      audioService.setMuted(next);
      return next;
    });
  }, []);

  // ── Session lifecycle ──────────────────────────────────────────────────────
  const handleStart = useCallback(
    (selectedTopic: Topic) => {
      setTopic(selectedTopic);
      const initial = Object.fromEntries(
        selectedTopic.concepts.map((c) => [c, 0.15])
      );
      setMastery(initial);
      setTutorText("");
      setQuizIrisText("");
      setIsListening(false);
      setIsSpeaking(false);
      setTutorActivated(false);
      setActiveDiagram(null);
      setActiveQuiz(null);
      quizAwaitingAnswerRef.current = false;
      setLessonDone(false);
      setRecapStatus({
        status: "idle",
        message: "",
        recapId: null,
        error: null,
      });
      setLessonProgress({ step: 0, total: selectedTopic.steps.length, title: selectedTopic.steps[0]?.title ?? "" });
      setEvents([
        {
          id: "init",
          ts: getTs(),
          type: "system",
          label: "Session initialized",
          detail: selectedTopic.label,
        },
      ]);
      setSessionState("active");

      send({
        type: "session_start",
        userId,
        topic: selectedTopic.label,
        concepts: selectedTopic.concepts,
        steps: selectedTopic.steps.map((s) => ({
          id: s.id,
          conceptId: s.conceptId,
          title: s.title,
          objective: s.objective,
          diagram: s.diagram,
          quiz: s.quiz,
        })),
      });
    },
    [send, userId]
  );

  // ── Claim badge (from victory screen) ─────────────────────────────────────
  const handleClaimBadge = async () => {
    stopListening();
    audioService.stopPlayback();
    quizAwaitingAnswerRef.current = false;
    send({ type: "session_end" });
    addEvent({ type: "system", label: "Session ended" });

    setIsGeneratingBadge(true);
    const imageUrl = await geminiService.generateCompletionBadge(
      topic?.label ?? "General"
    );
    if (imageUrl) {
      const date = new Date()
        .toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
        .toUpperCase();
      setBadges((prev) => [
        {
          id: Date.now().toString(),
          title: `${topic?.label ?? "Lesson"} Complete`,
          imageUrl,
          date,
        },
        ...prev,
      ]);
      setShowBadges(true);
    }
    setIsGeneratingBadge(false);
    setLessonDone(false);
    setSessionState("idle");
  };

  const handleEndSession = async () => {
    stopListening();
    audioService.stopPlayback();
    setActiveDiagram(null);
    setActiveQuiz(null);
    quizAwaitingAnswerRef.current = false;
    setQuizIrisText("");
    setLessonDone(false);
    setRecapStatus({
      status: "idle",
      message: "",
      recapId: null,
      error: null,
    });
    send({ type: "session_end" });
    addEvent({ type: "system", label: "Session ended" });
    setSessionState("idle");
  };

  const handleVideoFrame = useCallback(
    (base64Jpeg: string) => {
      sendRef.current?.({ type: "user_video", data: base64Jpeg });
    },
    []
  );

  const handleOrbClick = useCallback(() => {
    if (lessonDone) return;
    if (!tutorActivated) {
      setTutorActivated(true);
      startListening();
      sendRef.current?.({ type: "activate_tutor" });
      addEvent({ type: "system", label: "Iris activated" });
      return;
    }
    if (isListening) {
      stopListening();
      addEvent({ type: "engage", label: "Microphone paused" });
    } else {
      startListening();
      addEvent({ type: "engage", label: "Microphone resumed" });
    }
  }, [tutorActivated, isListening, lessonDone, startListening, stopListening, addEvent]);

  const orbLabel = !tutorActivated
    ? "Tap the orb to begin"
    : isListening
      ? "Listening..."
      : isSpeaking
        ? tutorText || "Speaking..."
        : tutorText || "Tap the orb to talk";

  const connected = connectionState === "connected";

  const progressPct =
    lessonProgress.total > 0
      ? Math.round(((lessonProgress.step + 1) / lessonProgress.total) * 100)
      : 0;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      <AnimatePresence mode="wait">
        {sessionState === "idle" ? (
          <StartLesson key="start" onStart={handleStart} onOpenJourney={() => setShowBadges(true)} />
        ) : (
          <motion.main
            key="session"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="relative h-screen w-full flex overflow-hidden"
          >
            <div className="absolute inset-0 atmosphere pointer-events-none" />

            {/* Left nav rail */}
            <nav className="hidden md:flex w-[72px] h-full glass-panel rounded-none border-y-0 border-l-0 flex-col items-center py-8 gap-6 z-20 flex-shrink-0">
              <div className="w-10 h-10 bg-[var(--color-accent)] rounded-xl flex items-center justify-center shadow-lg shadow-[var(--color-accent)]/20">
                <Eye className="w-5 h-5 text-white" />
              </div>
              <div className="w-8 h-px bg-white/[0.07]" />
              <div className="flex-1 flex flex-col gap-2">
                <button
                  onClick={() => setShowBadges(true)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white/28 hover:text-white/80 hover:bg-white/5 transition-all"
                >
                  <Award className="w-[18px] h-[18px]" />
                </button>
              </div>
              <div title={connected ? "Backend connected" : "Backend offline"}>
                {connected ? (
                  <Wifi className="w-4 h-4 text-emerald-400/50" />
                ) : (
                  <WifiOff className="w-4 h-4 text-white/15" />
                )}
              </div>
            </nav>

            {/* Center panel */}
            <section className="flex-1 flex flex-col relative z-10 overflow-hidden min-w-0">
              {/* Header with lesson progress */}
              <header className="h-14 flex-shrink-0 flex items-center justify-between px-6 md:px-8 border-b border-white/[0.04]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                  <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-white/38 truncate">
                    {topic?.label}
                  </span>
                  {lessonProgress.total > 0 && (
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <div className="w-20 h-1 rounded-full bg-white/[0.06] overflow-hidden">
                        <motion.div
                          className="h-full rounded-full bg-[var(--color-accent)]/60"
                          initial={{ width: 0 }}
                          animate={{ width: `${progressPct}%` }}
                          transition={{ duration: 0.5, ease: "easeOut" }}
                        />
                      </div>
                      <span className="text-[9px] font-mono text-white/20">
                        {lessonProgress.step + 1}/{lessonProgress.total}
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] font-mono text-white/18 flex-shrink-0">
                    {timer}
                  </span>
                </div>
                <button
                  onClick={handleEndSession}
                  disabled={isGeneratingBadge}
                  className="glass-panel px-4 py-1.5 text-[11px] uppercase tracking-widest hover:bg-white/[0.06] transition-all flex items-center gap-2 disabled:opacity-40 flex-shrink-0"
                >
                  {isGeneratingBadge ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : null}
                  <span className="hidden sm:inline">End Session</span>
                </button>
              </header>

              {/* Lesson step title bar */}
              <AnimatePresence mode="wait">
                {lessonProgress.title && !lessonDone && (
                  <motion.div
                    key={lessonProgress.title}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="px-6 md:px-8 py-2 border-b border-white/[0.03] flex-shrink-0"
                  >
                    <span className="text-[11px] text-white/30 font-medium">
                      Step {lessonProgress.step + 1}:
                    </span>{" "}
                    <span className="text-[11px] text-white/50 font-medium italic">
                      {lessonProgress.title}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Tutor area */}
              <div className="flex-1 flex flex-col overflow-y-auto no-scrollbar p-4">
                {/* Orb section */}
                <motion.div
                  layout
                  initial={false}
                  transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                  className={`flex flex-col items-center w-full transition-all duration-500 ${
                    canvasActive
                      ? "py-4 gap-2 h-[140px] flex-shrink-0"
                      : "flex-1 justify-center gap-7"
                  }`}
                >
                  <motion.div
                    layout
                    className="relative flex items-center justify-center"
                    style={{
                      width: canvasActive ? 120 : 260,
                      height: canvasActive ? 120 : 260,
                    }}
                  >
                    <BreathingOrb
                      isListening={isListening}
                      isSpeaking={isSpeaking}
                      onClick={handleOrbClick}
                      className="w-full h-full"
                    />
                  </motion.div>

                  <div className={`text-center px-4 transition-all ${canvasActive ? "max-w-xs" : "max-w-sm"}`}>
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={orbLabel}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                        className={`font-serif italic text-white/70 leading-snug ${
                          canvasActive ? "text-[13px]" : "text-lg md:text-xl"
                        }`}
                      >
                        {orbLabel}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                </motion.div>

                {/* Canvas panels */}
                <AnimatePresence>
                  {activeDiagram && (
                    <motion.div
                      key={`diagram-${activeDiagram.callId}`}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 20 }}
                      className="w-full max-w-2xl mx-auto mt-2 mb-4"
                    >
                      <IrisCanvas
                        key={activeDiagram.callId}
                        kind="diagram"
                        diagram={activeDiagram.diagram}
                        onNodeClick={(node) => {
                          send({
                            type: "diagram_interaction",
                            description: node.label,
                            sublabel: node.sublabel,
                            conceptId: activeDiagram.conceptId ?? "",
                          });
                          addEvent({ type: "engage", label: "Explored", detail: node.label });
                        }}
                      />
                    </motion.div>
                  )}
                  {activeQuiz && (
                    <motion.div
                      key={`quiz-${activeQuiz.callId}`}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 20 }}
                      className="w-full max-w-2xl mx-auto mt-2 mb-4"
                    >
                      <IrisCanvas
                        key={activeQuiz.callId}
                        kind="quiz"
                        quiz={activeQuiz.quiz}
                        conceptId={activeQuiz.conceptId}
                        irisText={quizIrisText}
                        onAnswer={(result) => {
                          const answer = result as Record<string, unknown>;
                          quizAwaitingAnswerRef.current = false;
                          send({
                            type: "tool_result",
                            callId: activeQuiz.callId,
                            callName: activeQuiz.sourceTool ?? "show_lesson_quiz",
                            result: {
                              quizAnswer: {
                                ...answer,
                                question: activeQuiz.quiz.question,
                                options: activeQuiz.quiz.options,
                                correctIndex: activeQuiz.quiz.correctIndex,
                              },
                            },
                          });
                        }}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Event log — hidden when canvas is active */}
              <AnimatePresence>
                {!canvasActive && !lessonDone && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 160, opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex-shrink-0 border-t border-white/[0.04] overflow-hidden"
                  >
                    <EventLog events={events} />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Victory overlay */}
              <AnimatePresence>
                {lessonDone && (
                  <LessonComplete
                    topicLabel={topic?.label ?? "Lesson"}
                    totalSteps={lessonDoneSteps}
                    irisText={tutorText}
                    isSpeaking={isSpeaking}
                    isGeneratingBadge={isGeneratingBadge}
                    recapStatus={recapStatus.status}
                    recapMessage={recapStatus.message}
                    recapError={recapStatus.error}
                    onOpenJourney={() => setShowBadges(true)}
                    onClaim={handleClaimBadge}
                  />
                )}
              </AnimatePresence>
            </section>

            {/* Right panel */}
            <aside className="hidden lg:flex flex-col w-[290px] h-full border-l border-white/[0.04] z-20 flex-shrink-0">
              <div className="flex-1 overflow-hidden">
                {topic && <MasteryBar topic={topic} mastery={mastery} />}
              </div>
              <div className="h-[260px] flex-shrink-0">
                <CameraFeed
                  onVideoFrame={handleVideoFrame}
                  isMicMuted={isMicMuted}
                  onMicMuteToggle={toggleMicMute}
                />
              </div>
            </aside>

          </motion.main>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showBadges && (
          <BadgeGallery
            badges={badges}
            recaps={recaps}
            isLoadingRecaps={isLoadingRecaps}
            recapStatus={recapStatus}
            onClose={() => setShowBadges(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
