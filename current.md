# TutorLens - Current State

## Application Overview
TutorLens is an AI-powered educational application built for children. It features a conversational AI Tutor named "Iris", which uses the Gemini Live API for real-time multimodal interaction (voice, video, and text).

## Core Architecture
- **Frontend**: Built with React, TypeScript, and Vite. Uses Framer Motion for animations and TailwindCSS/Vanilla CSS for styling.
- **Backend**: Node.js/Express server that acts as a WebSocket proxy to securely communicate with the Gemini Live API. 
- **AI Integration**: Uses the `@google/genai` SDK to connect to Gemini 2.5 Flash Native Audio Preview. The backend orchestrates tool calls to instruct the frontend to show diagrams or quizzes.

## Key Features & State
1. **Interactive Diagrams (`IrisCanvas`):** 
   - Iris can generate and display highly interactive diagrams in four different layouts: orbital, flow, list, and grid.
   - The user can tap diagram nodes, which sends interaction events back to Iris so she can explain specific sub-concepts.
   
2. **Synchronised Quizzes (`IrisCanvas`):**
   - Iris can issue multiple-choice checking questions.
   - Recently updated so that quizzes and diagrams can be active *simultaneously*, allowing the student to use the diagram as a reference while answering the quiz.
   
3. **Engagement Detection (`CameraFeed` & backend):**
   - The frontend continuously captures webcam frames and sends them to the backend.
   - Iris is explicitly prompted to actively monitor the student's facial expressions during quizzes to determine confusion, boredom, or confidence, and proactively offer hints.
   
4. **Bayesian Knowledge Tracing (`bktEngine`):**
   - A custom BKT engine tracks student mastery over individual concepts. The tracked mastery is updated upon diagram interactions and quiz answers, and is continuously fed into Iris's context window.

## Recent Updates
- Separated `activePanel` into `activeDiagram` and `activeQuiz` in `App.tsx` so both can be mounted at once.
- Refined Gemini's system instructions so it waits for the student to finish exploring diagrams before springing a quiz.
- Introduced explicit visual checking prompts when a quiz is active so Gemini acts as a more attentive tutor.
- Added lesson telemetry tracking (step coverage, diagram exploration, quiz attempts/wrong answers, observed engagement, mastery deltas).
- Added automatic Veo recap generation (`veo-3.1-generate-preview`) at lesson completion with persistent recap storage.
- Recap generation now uses an image-first pipeline (state-board image + text prompt) instead of audio generation flags.
- Added recap history APIs and frontend gallery playback so learners can revisit prior tailored recap videos.
