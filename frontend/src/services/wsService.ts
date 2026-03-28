import { useEffect, useRef, useCallback, useState } from "react";
import type { EventEntry, MasteryMap } from "../types";

// ─── Diagram types ───────────────────────────────────────────────────────────

export interface DiagramNode {
  id: string;
  label: string;
  emoji?: string;
  sublabel?: string;
  role?: string;      // "center" for orbital center
  distance?: number;  // orbital ring (1=innermost)
  order?: number;     // flow sequence (1=first)
}

export interface DiagramScene {
  title: string;
  layout: "orbital" | "flow" | "list" | "grid" | "sorter";
  nodes: DiagramNode[];
}

export interface QuizData {
  title: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface LessonRecapRecord {
  id: string;
  userId: string;
  sessionId: string | null;
  topic: string;
  createdAt: string;
  updatedAt: string;
  status: "generating" | "ready" | "failed";
  error: string | null;
  summary: {
    progress?: { completedSteps: number; totalSteps: number };
    reviewed?: { stepTitles?: string[]; subtopics?: string[] };
    quiz?: { incorrectAttempts?: number; correctAttempts?: number };
    mastery?: { delta?: Record<string, { beforePct?: number; afterPct?: number; deltaPct?: number }> };
  };
  video: {
    playbackPath: string | null;
    externalUri: string | null;
    mimeType: string | null;
    sizeBytes: number | null;
  } | null;
  generation: {
    model: string | null;
    prompt: string | null;
    operationName: string | null;
  } | null;
}

// ─── Message shapes ─────────────────────────────────────────────────────────

export type ServerMessage =
  | { type: "tutor_response"; text: string; action: string }
  | { type: "audio_chunk"; data: string }
  | { type: "turn_complete" }
  | { type: "show_diagram"; callId: string; diagram: DiagramScene; conceptId: string | null }
  | { type: "show_quiz"; callId: string; quiz: QuizData; conceptId: string | null; sourceTool?: string }
  | { type: "lesson_step"; stepIndex: number; totalSteps: number; stepTitle: string }
  | { type: "lesson_complete"; totalSteps: number; conceptIds: string[] }
  | { type: "lesson_recap_status"; status: "generating" | "ready" | "failed"; message?: string; recapId?: string | null; error?: string | null }
  | { type: "lesson_recap_ready"; recap: LessonRecapRecord }
  | { type: "bkt_update"; concepts: MasteryMap }
  | { type: "event_logged"; event: EventEntry }
  | { type: "error"; message: string };

export type ClientMessage =
  | { type: "session_start"; userId: string; topic: string; concepts: string[]; steps: { id: string; conceptId: string; title: string; objective: string; diagram?: any; quiz?: any }[] }
  | { type: "activate_tutor" }
  | { type: "user_audio"; data: string }
  | { type: "user_video"; data: string }
  | { type: "tool_result"; callId: string; callName: string; result: Record<string, unknown> }
  | { type: "diagram_interaction"; description: string; sublabel?: string; conceptId: string }
  | { type: "session_end" };

export type ConnectionState = "connecting" | "connected" | "disconnected";

// ─── Hook ────────────────────────────────────────────────────────────────────

interface UseIrisSocketOptions {
  onMessage: (msg: ServerMessage) => void;
}

const WS_URL =
  (import.meta as any).env?.VITE_WS_URL ?? "ws://localhost:3001";

export function useIrisSocket({ onMessage }: UseIrisSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("disconnected");

  onMessageRef.current = onMessage;

  useEffect(() => {
    let ws: WebSocket;
    let unmounted = false;

    const connect = () => {
      try {
        ws = new WebSocket(WS_URL);
        wsRef.current = ws;
        setConnectionState("connecting");

        ws.onopen = () => {
          if (!unmounted) setConnectionState("connected");
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data) as ServerMessage;
            onMessageRef.current(msg);
          } catch (err) {
            console.error("[WS] Failed to parse message:", err);
          }
        };

        ws.onclose = () => {
          if (!unmounted) setConnectionState("disconnected");
        };

        ws.onerror = () => {
          if (!unmounted) setConnectionState("disconnected");
        };
      } catch {
        setConnectionState("disconnected");
      }
    };

    connect();

    return () => {
      unmounted = true;
      ws?.close();
    };
  }, []);

  const send = useCallback((message: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      console.warn("[WS] Cannot send — not connected. Backend running?");
    }
  }, []);

  return { send, connectionState };
}
