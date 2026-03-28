'use strict';

require('dotenv').config();

const path = require('path');
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');

const { BktEngine } = require('./services/bktEngine');
const { GeminiAdapter } = require('./services/geminiAdapter');
const { LessonSessionTracker } = require('./services/lessonSessionTracker');
const { LessonRecapStore } = require('./services/lessonRecapStore');
const { SupabaseRecapStore } = require('./services/supabaseRecapStore');
const { DEFAULT_VEO_MODEL, generateLessonRecapVideo } = require('./services/veoRecapService');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const localRecapStore = new LessonRecapStore(path.join(__dirname, 'data'));
const supabaseRecapStore = new SupabaseRecapStore({
  supabaseUrl: process.env.SUPABASE_URL,
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  localStore: localRecapStore,
});
const recapStore = supabaseRecapStore.isConfigured() ? supabaseRecapStore : localRecapStore;

const PORT = process.env.PORT || 3001;

// ─── REST endpoints ──────────────────────────────────────────────────────────

app.get('/api/status', (_req, res) => {
  res.json({
    status: 'ok',
    geminiMode: process.env.GEMINI_API_KEY ? 'live' : 'mock',
    veoModel: DEFAULT_VEO_MODEL,
    recapStore: supabaseRecapStore.isConfigured() ? 'supabase' : 'local',
    connections: wss.clients.size,
  });
});

app.get('/api/lesson-recaps', async (req, res) => {
  try {
    const userId = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const recaps = await recapStore.listByUser(userId);
    res.json({ recaps });
  } catch (err) {
    console.error('[REST] /api/lesson-recaps failed:', err.message);
    res.status(500).json({ error: 'Failed to load lesson recaps' });
  }
});

app.get('/api/lesson-recaps/:recapId/video', async (req, res) => {
  try {
    const recapId = req.params.recapId;
    const recap = await recapStore.getById(recapId);
    if (!recap || recap.status !== 'ready' || !recap.video) {
      res.status(404).json({ error: 'Recap video not found' });
      return;
    }

    if (recap.video.storageType === 'file' && recap.video.path) {
      res.setHeader('Cache-Control', 'no-store');
      if (recap.video.mimeType) {
        res.type(recap.video.mimeType);
      }
      res.sendFile(recap.video.path);
      return;
    }

    const externalCandidate = typeof recap.video.externalUri === 'string' && /^https?:\/\//.test(recap.video.externalUri)
      ? recap.video.externalUri
      : typeof recap.video.playbackPath === 'string' && /^https?:\/\//.test(recap.video.playbackPath)
        ? recap.video.playbackPath
        : null;

    if (externalCandidate) {
      const proxied = asGeminiFileDownloadUrl(externalCandidate, process.env.GEMINI_API_KEY);
      const sourceUrl = proxied || externalCandidate;
      const upstream = await fetch(sourceUrl);
      if (!upstream.ok) {
        res.status(upstream.status).json({ error: `Upstream video fetch failed (${upstream.status})` });
        return;
      }
      const contentType = upstream.headers.get('content-type') || recap.video.mimeType || 'video/mp4';
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', contentType);
      const arr = await upstream.arrayBuffer();
      res.send(Buffer.from(arr));
      return;
    }

    res.status(422).json({ error: 'Recap video is not directly playable' });
  } catch (err) {
    console.error('[REST] /api/lesson-recaps/:id/video failed:', err.message);
    res.status(500).json({ error: 'Failed to stream recap video' });
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getTs() {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function makeSessionId() {
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function asGeminiFileDownloadUrl(rawUrl, apiKey) {
  try {
    const url = new URL(rawUrl);
    if (!/generativelanguage\.googleapis\.com$/i.test(url.hostname)) return null;
    if (!url.searchParams.get('key') && apiKey) {
      url.searchParams.set('key', apiKey);
    }
    return url.toString();
  } catch {
    return null;
  }
}

function getCurrentStep(lessonSteps, stepIndex) {
  if (!Array.isArray(lessonSteps)) return null;
  if (stepIndex < 0 || stepIndex >= lessonSteps.length) return null;
  return lessonSteps[stepIndex] || null;
}

// ─── WebSocket server ─────────────────────────────────────────────────────────

wss.on('connection', (ws) => {
  console.log('[WS] Client connected');

  const bkt = new BktEngine();
  const tracker = new LessonSessionTracker();

  let lessonSteps = [];
  let currentStepIndex = 0;
  let tutorActivated = false;
  let audioChunkCount = 0;
  let userId = 'local-user';
  let sessionId = makeSessionId();
  let activeTopic = '';
  let recapRequested = false;
  let lastLessonQuiz = null;
  let liveAvailable = true;
  const stepQuizCache = new Map();
  let suppressNextGeminiAdvance = false;
  const completedSorterStepIds = new Set();

  const send = (type, payload = {}) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type, ...payload }));
    }
  };

  const sendRecapStatus = (status, message, recapId, error = null) => {
    send('lesson_recap_status', {
      status,
      message,
      recapId: recapId ?? null,
      error,
    });
  };

  const logEvent = (eventType, label, detail) => {
    send('event_logged', {
      event: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ts: getTs(),
        type: eventType,
        label,
        detail,
      },
    });
  };

  const gemini = new GeminiAdapter((msg) => {
    send(msg.type, msg);
    if (msg.type === 'error' && /1007|1008/.test(msg.message || '')) {
      liveAvailable = false;
      logEvent('warn', 'Gemini Live unavailable', 'Falling back to server-driven lesson flow');
    }
    if (msg.type === 'tutor_response') {
      logEvent('tutor', 'Iris responded', msg.action);
    }
    if (msg.type === 'show_diagram') {
      logEvent('system', 'Iris showed diagram', msg.diagram?.title || '');
    }
    if (msg.type === 'show_quiz') {
      logEvent('system', 'Iris showed quiz', (msg.quiz?.question ?? '').slice(0, 60));
    }
  });

  const pushStepDiagram = (step) => {
    if (!step?.diagram) return;
    const callId = `lesson-${step.id}-${Date.now()}`;
    send('show_diagram', {
      callId,
      diagram: step.diagram,
      conceptId: step.conceptId,
    });
    logEvent('system', 'Lesson diagram', step.diagram.title);
  };

  const startLessonRecapGeneration = async (trigger) => {
    if (recapRequested) return;
    recapRequested = true;

    const completedSteps = Math.min(currentStepIndex + 1, lessonSteps.length);
    const summary = tracker.buildSummary({
      completedSteps,
      totalSteps: lessonSteps.length,
    });

    const pending = await recapStore.createPending({
      userId,
      sessionId,
      topic: activeTopic || summary.topic,
      summary,
    });

    sendRecapStatus(
      'generating',
      'Generating your personalized lesson recap video with Veo...',
      pending.id,
      null
    );

    try {
      const generated = await generateLessonRecapVideo({
        apiKey: process.env.GEMINI_API_KEY,
        summary,
        model: DEFAULT_VEO_MODEL,
      });

      const videoPayload = generated.video || {};
      let videoRecord = null;

      if (videoPayload.videoBytes) {
        const fileMeta = await recapStore.saveVideoBytes({
          recapId: pending.id,
          mimeType: videoPayload.mimeType || 'video/mp4',
          videoBytes: videoPayload.videoBytes,
        });

        videoRecord = {
          ...fileMeta,
          externalUri: videoPayload.uri ?? null,
        };
      } else if (videoPayload.uri) {
        const downloadUrl = asGeminiFileDownloadUrl(videoPayload.uri, process.env.GEMINI_API_KEY);
        if (downloadUrl) {
          const upstream = await fetch(downloadUrl);
          if (upstream.ok) {
            const mimeType = upstream.headers.get('content-type') || videoPayload.mimeType || 'video/mp4';
            const bytes = Buffer.from(await upstream.arrayBuffer());
            const fileMeta = await recapStore.saveVideoBytes({
              recapId: pending.id,
              mimeType,
              videoBytes: bytes.toString('base64'),
            });
            videoRecord = {
              ...fileMeta,
              externalUri: videoPayload.uri,
            };
          }
        }
        if (!videoRecord) {
          videoRecord = {
            storageType: 'external',
            path: null,
            filename: null,
            mimeType: videoPayload.mimeType || 'video/mp4',
            sizeBytes: null,
            playbackPath: `/api/lesson-recaps/${pending.id}/video`,
            externalUri: videoPayload.uri,
          };
        }
      } else {
        throw new Error('Veo returned no playable video bytes or URI');
      }

      const ready = await recapStore.markReady(pending.id, {
        video: videoRecord,
        generation: {
          model: generated.model,
          prompt: generated.prompt,
          stateImagePrompt: generated.stateImagePrompt ?? null,
          stateImageModel: generated.stateImageModel ?? null,
          operationName: generated.operationName,
          trigger,
        },
      });
      if (!ready) {
        throw new Error('Failed to persist completed recap metadata');
      }

      const userRecaps = await recapStore.listByUser(userId);
      const clientRecap = userRecaps.find((r) => r.id === ready.id) || null;

      sendRecapStatus('ready', 'Your recap video is ready.', pending.id, null);
      if (clientRecap) {
        send('lesson_recap_ready', { recap: clientRecap });
      }
      logEvent('system', 'Recap video ready', activeTopic || summary.topic);
    } catch (err) {
      const errorMessage = err?.message || 'Video generation failed';
      console.error('[VEO] Recap generation failed:', errorMessage);
      await recapStore.markFailed(pending.id, errorMessage);
      sendRecapStatus('failed', 'Could not generate recap video.', pending.id, errorMessage);
      logEvent('warn', 'Recap generation failed', errorMessage);
    }
  };

  const advanceLessonStep = () => {
    if (currentStepIndex >= lessonSteps.length - 1) {
      tracker.completeLesson({ completedSteps: lessonSteps.length });

      // Lesson fully complete — notify frontend so it can show the victory screen
      setTimeout(() => {
        send('lesson_complete', {
          totalSteps: lessonSteps.length,
          conceptIds: lessonSteps.map((s) => s.conceptId),
        });
        logEvent('system', 'Lesson complete! 🎉', `All ${lessonSteps.length} steps done`);
        startLessonRecapGeneration('lesson_complete').catch((err) => {
          console.error('[VEO] Failed to start recap generation:', err.message);
        });
      }, 800); // small delay so Iris starts speaking first

      return {
        done: true,
        message: 'All lesson steps complete — say a warm 2-sentence congratulation, then stop.',
      };
    }

    const previousStepIndex = currentStepIndex;
    currentStepIndex++;
    stepQuizCache.delete(previousStepIndex);
    const step = lessonSteps[currentStepIndex];

    tracker.markStepVisible({
      stepIndex: currentStepIndex,
      step,
      reason: 'advance_to_next_step',
    });

    send('lesson_step', {
      stepIndex: currentStepIndex,
      totalSteps: lessonSteps.length,
      stepTitle: step.title,
    });
    // Fallback: always push the step diagram from server so lesson visuals continue
    // even if Gemini Live tool-calling fails mid-session.
    pushStepDiagram(step);
    logEvent('system', 'Lesson advanced', `Step ${currentStepIndex + 1}: ${step.title}`);

    return {
      done: false,
      stepIndex: currentStepIndex,
      totalSteps: lessonSteps.length,
      step: {
        title: step.title,
        conceptId: step.conceptId,
        objective: step.objective,
        hasDiagram: !!step.diagram,
        hasQuiz: !!step.quiz,
        quizQuestion: step.quiz?.question ?? null,
      },
    };
  };

  const sendTutorFallback = (text) => {
    send('tutor_response', { text, action: 'explain' });
    logEvent('tutor', 'Iris responded (fallback)', 'server');
  };

  const selectLessonQuizForStep = (stepIndex) => {
    const step = lessonSteps[stepIndex];
    if (!step?.quiz) return null;

    const blueprint = step.quiz;
    const pool = blueprint.questionPool;

    if (pool && pool.length > 0) {
      const mastery = bkt.getState()[step.conceptId] ?? 0;
      const targetDifficulty = mastery < 0.45 ? 'easy' : 'hard';
      const filtered = pool.filter((q) => q.difficulty === targetDifficulty);
      const candidates = filtered.length > 0 ? filtered : pool;
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      const quiz = {
        title: blueprint.title,
        question: picked.question,
        options: picked.options,
        correctIndex: picked.correctIndex,
      };
      return { quiz, conceptId: step.conceptId };
    }

    return { quiz: blueprint, conceptId: step.conceptId };
  };

  const getLessonQuizForStep = (stepIndex) => {
    if (typeof stepIndex !== 'number' || stepIndex < 0) return null;
    if (stepQuizCache.has(stepIndex)) {
      const cached = stepQuizCache.get(stepIndex);
      lastLessonQuiz = cached;
      return cached;
    }
    const selected = selectLessonQuizForStep(stepIndex);
    if (!selected) return null;
    stepQuizCache.set(stepIndex, selected);
    lastLessonQuiz = selected;
    return selected;
  };

  const getLessonQuizForCurrentStep = () => getLessonQuizForStep(currentStepIndex);

  ws.on('message', async (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      console.warn('[WS] Invalid JSON received');
      return;
    }

    const { type } = msg;

    // ── session_start ────────────────────────────────────────────────────────
    if (type === 'session_start') {
      const { topic, concepts, steps, userId: incomingUserId } = msg;
      console.log(`[WS] session_start — "${topic}" (${concepts?.length ?? 0} concepts, ${steps?.length ?? 0} steps)`);

      sessionId = makeSessionId();
      userId = typeof incomingUserId === 'string' && incomingUserId.trim()
        ? incomingUserId.trim()
        : 'local-user';

      lessonSteps = steps ?? [];
      currentStepIndex = 0;
      tutorActivated = false;
      liveAvailable = true;
      recapRequested = false;
      lastLessonQuiz = null;
      stepQuizCache.clear();
      completedSorterStepIds.clear();
      activeTopic = topic || '';
      audioChunkCount = 0;

      bkt.initTopic(concepts ?? []);
      const masteryState = bkt.getState();

      tracker.start({
        sessionId,
        userId,
        topic,
        concepts: concepts ?? [],
        steps: lessonSteps,
        masteryInitial: masteryState,
      });
      tracker.updateMastery(masteryState);

      logEvent('system', 'Session initialized', topic);
      send('bkt_update', { concepts: masteryState });

      if (lessonSteps.length > 0) {
        send('lesson_step', {
          stepIndex: 0,
          totalSteps: lessonSteps.length,
          stepTitle: lessonSteps[0].title,
        });
        tracker.markStepVisible({
          stepIndex: 0,
          step: lessonSteps[0],
          reason: 'session_start',
        });
      }

      await gemini.init(topic, concepts ?? [], masteryState, lessonSteps, { deferGreeting: true });
      return;
    }

    // ── activate_tutor ───────────────────────────────────────────────────────
    if (type === 'activate_tutor') {
      if (tutorActivated) return;
      tutorActivated = true;
      tracker.markTutorActivated();
      console.log('[WS] activate_tutor — Iris greeting now');

      const step = lessonSteps[0];
      // Fallback: show first lesson diagram immediately from server.
      pushStepDiagram(step);
      const stepContext = step
        ? ` You are starting on step 1: "${step.title}" — ${step.objective}.`
        : '';

      gemini.activate(
        `The student just activated you by clicking the orb. Greet them warmly in 2 sentences. ` +
        `Introduce today's topic and mention that you'll be watching them through the camera to help if they seem stuck.` +
        stepContext +
        ` The first diagram is already on screen, so narrate it now instead of calling show_lesson_diagram.`
      );
      return;
    }

    // ── diagram_interaction ──────────────────────────────────────────────────
    if (type === 'diagram_interaction') {
      const { description, sublabel, conceptId } = msg;
      console.log(`[WS] diagram_interaction — "${description}" ("${sublabel}") on "${conceptId}"`);

      // ── Planet Sorter completion ───────────────────────────────────────────
      if (description === 'Completed the Planet Sorter!') {
        if (conceptId) {
          const sorterStep = getCurrentStep(lessonSteps, currentStepIndex);
          const sorterStepId = sorterStep?.id || `step-${currentStepIndex}`;
          if (completedSorterStepIds.has(sorterStepId)) {
            logEvent('system', 'Sorter completion ignored', 'duplicate completion event');
            return;
          }
          completedSorterStepIds.add(sorterStepId);

          bkt.updateConcept(conceptId, true);
          const mastery = bkt.getState();
          tracker.updateMastery(mastery);
          send('bkt_update', { concepts: mastery });

          const masteryPct = Math.round((mastery[conceptId] ?? 0) * 100);
          tracker.recordDiagramInteraction({
            stepIndex: currentStepIndex,
            stepTitle: getCurrentStep(lessonSteps, currentStepIndex)?.title ?? null,
            conceptId,
            description,
            sublabel,
            masteryAfter: masteryPct,
          });

          logEvent('bkt', 'Sorter complete — perfect score', conceptId);
          if (liveAvailable) {
            await gemini.send(
              `🎉 The student just COMPLETED the Planet Sorter! They dragged all 8 planets into their ` +
              `correct orbits by themselves. Their mastery of "${conceptId}" is now ${masteryPct}%. ` +
              `Celebrate this achievement warmly in 2 short sentences — make it feel like a big win!`
            );
          } else {
            sendTutorFallback('Amazing work! You completed the Planet Sorter perfectly. Let’s continue.');
          }
          advanceLessonStep();
        }
        return;
      }

      // ── Regular diagram node tap ──────────────────────────────────────────
      if (conceptId) {
        logEvent('engage', 'Concept interaction', description);
      }

      const masteryPct = conceptId
        ? Math.round((bkt.getState()[conceptId] ?? 0) * 100)
        : null;

      tracker.recordDiagramInteraction({
        stepIndex: currentStepIndex,
        stepTitle: getCurrentStep(lessonSteps, currentStepIndex)?.title ?? null,
        conceptId,
        description,
        sublabel,
        masteryAfter: masteryPct,
      });

      if (liveAvailable) {
        const quizPreview = getLessonQuizForCurrentStep();
        await gemini.send(
          `The student just tapped on "${description}" in the diagram. ` +
          (sublabel ? `The specific detail they are looking at is: "${sublabel}". ` : '') +
          (conceptId ? `This relates to the concept "${conceptId}" (their current mastery is ${masteryPct}%). ` : '') +
          (quizPreview
            ? `If you decide to quiz next, the on-screen quiz question MUST be exactly: "${quizPreview.quiz.question}". `
            : '') +
          `Confirm their interest in "${description}" and elaborate on it briefly (1-2 sentences).`
        );
      } else if (sublabel) {
        sendTutorFallback(`${description}: ${sublabel}`);
      } else {
        sendTutorFallback(`Nice exploration of ${description}.`);
      }

      if (!liveAvailable) {
        const step = getCurrentStep(lessonSteps, currentStepIndex);
        if (step?.quiz) {
          const quizData = getLessonQuizForCurrentStep();
          if (quizData) {
            send('show_quiz', {
              callId: `fallback-quiz-${step.id}-${Date.now()}`,
              quiz: quizData.quiz,
              conceptId: quizData.conceptId,
              sourceTool: 'show_lesson_quiz',
            });
            logEvent('system', 'Lesson quiz (fallback)', (quizData.quiz.question || '').slice(0, 60));
          }
        }
      }
      return;
    }

    // ── tool_result ────────────────────────────────────────────────────────
    if (type === 'tool_result') {
      const { callId, callName, result } = msg;
      console.log(`[WS] tool_result — ${callName}:`, JSON.stringify(result).slice(0, 200));

      if ((callName === 'generate_quiz' || callName === 'show_lesson_quiz') && result.quizAnswer) {
        gemini.stopQuizNudge();
        const qa = result.quizAnswer;

        if (qa.conceptId) {
          bkt.updateConcept(qa.conceptId, qa.correct);
          const mastery = bkt.getState();
          tracker.updateMastery(mastery);
          send('bkt_update', { concepts: mastery });
          logEvent('bkt', qa.correct ? 'Correct answer' : 'Incorrect answer', qa.conceptId);
        }

        const masteryPct = qa.conceptId
          ? Math.round((bkt.getState()[qa.conceptId] ?? 0) * 100)
          : null;

        const step = getCurrentStep(lessonSteps, currentStepIndex);
        const question = qa.question
          || lastLessonQuiz?.quiz?.question
          || step?.quiz?.question
          || '';
        const options = Array.isArray(qa.options)
          ? qa.options
          : Array.isArray(lastLessonQuiz?.quiz?.options)
            ? lastLessonQuiz.quiz.options
            : Array.isArray(step?.quiz?.options)
              ? step.quiz.options
              : [];
        const correctIndex = typeof qa.correctIndex === 'number'
          ? qa.correctIndex
          : typeof lastLessonQuiz?.quiz?.correctIndex === 'number'
            ? lastLessonQuiz.quiz.correctIndex
            : typeof step?.quiz?.correctIndex === 'number'
              ? step.quiz.correctIndex
              : null;

        tracker.recordQuizAttempt({
          stepIndex: currentStepIndex,
          stepTitle: step?.title ?? null,
          conceptId: qa.conceptId ?? step?.conceptId ?? null,
          question,
          options,
          selectedIndex: qa.selectedIndex,
          correctIndex,
          correct: qa.correct,
          masteryAfter: masteryPct,
        });

        // Clear quiz context so future diagram shows don't inject stale quiz info
        if (qa.correct) {
          gemini.clearQuizContext();
          lastLessonQuiz = null;
        }

        if (qa.correct) {
          suppressNextGeminiAdvance = true;
          const advanced = advanceLessonStep();
          if (liveAvailable) {
            if (advanced.done) {
              await gemini.send(
                'The student just answered the final lesson quiz correctly and the lesson is now complete. ' +
                'Give a warm 2-sentence celebration. DO NOT call advance_to_next_step.'
              );
            } else {
              await gemini.send(
                `The student answered correctly and the server has ALREADY advanced to the next lesson step ` +
                `("${advanced.step?.title ?? 'Next Step'}") and displayed its diagram. ` +
                `Celebrate in 1 short sentence, then briefly introduce this new step in 1 short sentence. ` +
                `DO NOT call advance_to_next_step or show_lesson_diagram.`
              );
            }
          } else {
            sendTutorFallback('Correct! Great job. Let’s go to the next step.');
          }
          return;
        }

        if (liveAvailable) {
          await gemini.send(
            `The student just answered the quiz. They selected option ${qa.selectedIndex + 1} — ` +
            `which is WRONG. Give a kind hint (not the answer) and encourage them to try again.` +
            (masteryPct !== null ? ` Their mastery of "${qa.conceptId}" is now ${masteryPct}%.` : '')
          );
        } else {
          sendTutorFallback('Nice try. Take another look at the diagram and try again.');
          const stepDiagram = getCurrentStep(lessonSteps, currentStepIndex);
          if (stepDiagram?.diagram) pushStepDiagram(stepDiagram);
        }
      } else {
        gemini.sendToolResponse(callId, callName, result);
      }
      return;
    }

    // ── user_audio ─────────────────────────────────────────────────────────
    if (type === 'user_audio') {
      if (!tutorActivated) return;
      audioChunkCount++;
      tracker.recordAudioChunk();
      if (audioChunkCount === 1) {
        console.log('[WS] Receiving user audio stream');
      }
      gemini.sendAudio(msg.data);
      return;
    }

    // ── user_video ─────────────────────────────────────────────────────────
    if (type === 'user_video') {
      if (!tutorActivated) return;
      tracker.recordVideoFrame();
      gemini.sendVideo(msg.data);
      return;
    }

    // ── session_end ──────────────────────────────────────────────────────────
    if (type === 'session_end') {
      console.log('[WS] session_end');
      logEvent('system', 'Session ended');
      gemini.close();
      return;
    }

    console.warn('[WS] Unknown message type:', type);
  });

  ws.on('close', () => {
    console.log('[WS] Client disconnected');
    gemini.close();
  });

  ws.on('error', (err) => {
    console.error('[WS] Socket error:', err.message);
  });

  // ── Expose callbacks to geminiAdapter via closure ─────────────────────────
  gemini.setAdvanceLessonCallback(() => {
    if (suppressNextGeminiAdvance) {
      suppressNextGeminiAdvance = false;
      const step = getCurrentStep(lessonSteps, currentStepIndex);
      if (!step) {
        return {
          done: true,
          message: 'Lesson is already complete or there is no active step.',
        };
      }
      return {
        done: false,
        stepIndex: currentStepIndex,
        totalSteps: lessonSteps.length,
        step: {
          title: step.title,
          conceptId: step.conceptId,
          objective: step.objective,
          hasDiagram: !!step.diagram,
          hasQuiz: !!step.quiz,
          quizQuestion: step.quiz?.question ?? null,
        },
        message: 'Step already advanced by server after quiz correctness. Continue from current step.',
      };
    }
    return advanceLessonStep();
  });

  gemini.setGetLessonQuizCallback(() => getLessonQuizForCurrentStep());

  gemini.setGetLessonDiagramCallback(() => {
    const step = lessonSteps[currentStepIndex];
    if (!step?.diagram) return null;

    tracker.markStepVisible({
      stepIndex: currentStepIndex,
      step,
      reason: 'show_lesson_diagram',
    });

    return {
      diagram: step.diagram,
      conceptId: step.conceptId,
      isSorter: step.diagram.layout === 'sorter',
    };
  });

  gemini.setObserveStudentCallback(({ state, observation }) => {
    tracker.recordObservation({ state, observation });
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────

server.listen(PORT, () => {
  const mode = process.env.GEMINI_API_KEY ? 'Gemini Live' : 'mock';
  const recapMode = supabaseRecapStore.isConfigured() ? 'supabase+local-video' : 'local-file';
  console.log(`[Iris Backend] Listening on port ${PORT} — Gemini mode: ${mode}`);
  console.log(`[Iris Backend] Veo model: ${DEFAULT_VEO_MODEL}`);
  console.log(`[Iris Backend] Recap store: ${recapMode}`);
  console.log(`[Iris Backend] Status: http://localhost:${PORT}/api/status`);
});
