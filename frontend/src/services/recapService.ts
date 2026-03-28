import type { LessonRecapRecord } from "./wsService";

const RAW_WS_URL = (import.meta as any).env?.VITE_WS_URL ?? "ws://localhost:3001";
const API_BASE = (import.meta as any).env?.VITE_API_URL ?? RAW_WS_URL.replace(/^ws/, "http");

function asAbsoluteUrl(urlOrPath: string): string {
  if (/^https?:\/\//.test(urlOrPath) || urlOrPath.startsWith("data:")) {
    return urlOrPath;
  }
  const path = urlOrPath.startsWith("/") ? urlOrPath : `/${urlOrPath}`;
  return `${API_BASE}${path}`;
}

export function resolveRecapPlaybackUrl(recap: LessonRecapRecord): string | null {
  if (!recap.video) return null;
  if (recap.video.playbackPath) return asAbsoluteUrl(recap.video.playbackPath);
  if (recap.video.externalUri) return asAbsoluteUrl(recap.video.externalUri);
  return null;
}

export async function listLessonRecaps(userId: string): Promise<LessonRecapRecord[]> {
  const response = await fetch(`${API_BASE}/api/lesson-recaps?userId=${encodeURIComponent(userId)}`);
  if (!response.ok) {
    throw new Error(`Failed to load recaps (${response.status})`);
  }
  const payload = await response.json();
  if (!payload || !Array.isArray(payload.recaps)) return [];
  return payload.recaps as LessonRecapRecord[];
}
