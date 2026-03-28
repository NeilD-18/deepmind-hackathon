# TutorLens — implementation plan

**Goal:** Local demo: camera + engagement → WebSocket → BKT + optional LLM → polished UI with diagram.

Work proceeds in phases. **Stop after each phase** for explicit approval before the next.

---

## Phase 1 — Foundation *(done)*

- Vite React app in `frontend/`
- Node backend in `backend/` with Express, `ws`, `cors`, `dotenv`

---

## Phase 2 — Backend core

- `server.js`: WebSocket proxy endpoints
- Bayesian Knowledge Tracing (BKT) engine
- Mock Gemini adapter (same interface as a future real client; no API key required)

**Gate:** Approve console / scripted behavior of the backend.

---

## Phase 3 — UI shell

- `index.css`: glassmorphism design system
- `App.jsx` shell: `TutorAvatar`, `EventLog`, `MasteryBar`, `CameraFeed` — layout and style only

**Gate:** Approve visuals and layout.

---

## Phase 4 — Camera and shortcuts

- `CameraFeed`: ~1fps frame capture via `getUserMedia`
- Keys `1`–`4` for engagement states when camera is bypassed
- Logging visible in the UI

**Gate:** Confirm capture and shortcuts behave and log correctly.

---

## Phase 5 — Diagram and full wiring

- Drag-and-drop eggs / groups diagram (HTML5 DnD or `dnd-kit`)
- Wire interactions → WebSocket → Event Log and Gemini proxy

**Gate:** Full ~90s local demo works end-to-end.

---

## Cross-cutting

| Topic | Decision |
|--------|----------|
| API keys | Mock in early phases; real Gemini behind the same adapter when ready |
| Contract | Stabilize backend message/event shapes before heavy frontend integration |

---

## Naming

Project branding: **Iris** (formerly TutorLens / TutorPip).
