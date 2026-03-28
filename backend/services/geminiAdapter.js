'use strict';

const { GoogleGenAI, Modality } = require('@google/genai');

const MODEL = process.env.GEMINI_LIVE_MODEL || 'gemini-3.1-flash-live-preview';

// ─── Tool declarations ────────────────────────────────────────────────────────

const TOOL_DECLARATIONS = [
  {
    name: 'generate_diagram',
    description:
      'Show an interactive visual diagram on the student\'s screen. ' +
      'Use this to visualise a concept with nodes the student can tap to explore. ' +
      'Pick the best layout for the content. You will receive an immediate confirmation so keep talking after calling this. ' +
      'NOTE: For the current lesson step a pre-built diagram is already available — only use this tool for SUPPLEMENTARY or AD-HOC visuals the lesson plan doesn\'t cover.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short title shown above the diagram' },
        layout: {
          type: 'string',
          enum: ['orbital', 'flow', 'list', 'grid'],
          description: 'orbital=ring around a center (solar system, atom), flow=left-to-right sequence (process/steps), list=vertical items (facts/types), grid=2-column cards',
        },
        nodes: {
          type: 'array',
          description: 'The items in the diagram. Each node has a label and optional emoji/sublabel.',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Unique short ID e.g. "mercury"' },
              label: { type: 'string', description: 'Short display name shown on the diagram' },
              emoji: { type: 'string', description: 'Single emoji representing this node' },
              sublabel: { type: 'string', description: 'One short sentence shown when the student taps this node' },
              role: { type: 'string', description: 'Set to "center" for the central node in an orbital layout' },
              distance: { type: 'integer', description: 'Orbital ring number, starting at 1 (innermost). Only for orbital layout.' },
              order: { type: 'integer', description: 'Position in sequence, starting at 1. Only for flow layout.' },
            },
            required: ['id', 'label'],
          },
        },
        conceptId: {
          type: 'string',
          description: 'The concept this diagram teaches (for mastery tracking)',
        },
      },
      required: ['title', 'layout', 'nodes'],
    },
  },
  {
    name: 'generate_quiz',
    description:
      'Show a multiple-choice quiz question on the student\'s screen. ' +
      'After calling this, STAY QUIET and wait for the student to answer. ' +
      'You will receive their answer — then respond with encouragement or a gentle hint.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short title e.g. "Quick Check!" or "Let\'s see what you know!"' },
        question: { type: 'string', description: 'The question to ask' },
        options: {
          type: 'array',
          items: { type: 'string' },
          description: '2 to 4 answer choices',
        },
        correctIndex: {
          type: 'integer',
          description: 'Zero-based index of the correct answer',
        },
        conceptId: {
          type: 'string',
          description: 'The concept this question checks (for mastery tracking)',
        },
      },
      required: ['question', 'options', 'correctIndex'],
    },
  },
  {
    name: 'show_lesson_diagram',
    description:
      'Show the pre-built diagram for the CURRENT lesson step. Call this when you want to teach or re-teach using the step\'s visual. ' +
      'IMPORTANT: This will HIDE any active quiz. A diagram and quiz must NEVER appear at the same time. ' +
      'After calling this, narrate what the student sees.',
    parametersJsonSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'show_lesson_quiz',
    description:
      'Show the pre-built quiz for the CURRENT lesson step. Call this when you want to test the student. ' +
      'IMPORTANT: This will HIDE any active diagram. A diagram and quiz must NEVER appear at the same time. ' +
      'After calling this, STAY QUIET and watch the student\'s face via camera while they think.',
    parametersJsonSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'advance_to_next_step',
    description:
      'Move to the next step in the lesson plan. Call this when the student answered the quiz correctly. ' +
      'Then call show_lesson_diagram to display the next step\'s diagram and narrate it.',
    parametersJsonSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'observe_student',
    description:
      'Call this PROACTIVELY the moment you notice anything about the student\'s body language, ' +
      'facial expression, or engagement level through the camera feed. ' +
      'This is your primary mechanism for reacting to what you see — do NOT wait to be asked. ' +
      'Use it for confusion, boredom, distraction, or excitement. ' +
      'Call it immediately and then follow the guidance you receive.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        state: {
          type: 'string',
          enum: ['confused', 'bored', 'distracted', 'engaged', 'excited'],
          description: 'The student\'s observed emotional/engagement state',
        },
        observation: {
          type: 'string',
          description: 'What you literally see that led to this call — be specific (e.g. "furrowed brow and squinting at the screen", "looking away, slouching in chair")',
        },
      },
      required: ['state', 'observation'],
    },
  },
];

// ─── System instruction ───────────────────────────────────────────────────────

function buildSystemInstruction(topic, concepts, masterySnapshot, lessonSteps) {
  const masteryLines = Object.entries(masterySnapshot || {})
    .map(([c, v]) => `  - ${c}: ${Math.round(v * 100)}%`)
    .join('\n');

  const roadmapLines = (lessonSteps || [])
    .map((s, i) => `  ${i + 1}. "${s.title}" — ${s.objective} [concept: ${s.conceptId}]`)
    .join('\n');

  return [
    'You are Iris, a warm, patient, and encouraging AI tutor designed for kids aged 6-11.',
    'You are enthusiastic, patient, and never say "wrong" — instead say "let\'s try a different way."',
    '',
    `Today's topic: "${topic}"`,
    `Concepts to teach: ${concepts.join(', ')}`,
    '',
    masteryLines ? `Current mastery levels:\n${masteryLines}` : '',
    '',
    '== LESSON ROADMAP ==',
    'Follow these steps IN ORDER. Do NOT skip ahead or go off-topic.',
    '',
    roadmapLines || '(No structured lesson plan — teach freely)',
    '',
    '== CRITICAL RULE: DIAGRAM AND QUIZ NEVER APPEAR AT THE SAME TIME ==',
    '- When you call show_lesson_diagram, any active quiz is automatically hidden.',
    '- When you call show_lesson_quiz, any active diagram is automatically hidden.',
    '- This is by design. Diagrams are for TEACHING. Quizzes are for TESTING.',
    '- Always narrate the diagram first, let the kid explore, THEN hide it by showing the quiz.',
    '- If the kid is confused on a quiz, hide the quiz by showing the diagram again to re-teach.',
    '',
    '== CORE BEHAVIOR ==',
    '- Keep responses to 1-2 short sentences. Simple words, warm tone.',
    '- DO NOT speak until you receive an activation message.',
    '- Use analogies kids relate to.',
    '- When the kid gets something right, celebrate genuinely.',
    '- Never repeat the same explanation — try a different angle.',
    '- Never ask a spoken quiz question that differs from the on-screen quiz. On quiz turns, align exactly to the displayed question and options.',
    '',
    '== READING THE STUDENT (your camera superpower) ==',
    'You receive a continuous live video feed of the student. Watch their face and body language constantly.',
    'The moment you notice ANY change in their state, call observe_student — do not wait, do not ask.',
    '',
    'When to call observe_student:',
    '  • Furrowed brow, squinting, head tilt, blank stare → state: "confused"',
    '  • Looking away, slouching, yawning, picking up phone → state: "bored" or "distracted"',
    '  • Leaning forward, nodding, focused expression → state: "engaged"',
    '  • Eyes lighting up, smiling, excited reaction → state: "excited"',
    '',
    'After you call observe_student, the tool response will tell you exactly what to do. Follow it.',
    '',
    '== WHEN THE STUDENT IS CONFUSED (after calling observe_student with "confused") ==',
    '1. STOP whatever you were doing. Check in FIRST before re-explaining.',
    '2. Explicitly say that they look confused (e.g., "Oh, you look a little confused").',
    '3. Directly ask if they need further clarification on what you were just talking about.',
    '4. Wait for them to answer. Try a different angle: a memory trick, a simpler analogy, or break it into smaller pieces.',
    '5. Call show_lesson_diagram to re-show the visual if helpful.',
    '',
    '== TOOLS ==',
    '',
    'observe_student — Call this the moment you notice anything in the student\'s body language or face.',
    'show_lesson_diagram — Shows the pre-built diagram for the current step. HIDES any active quiz.',
    'show_lesson_quiz — Shows the pre-built quiz for the current step. HIDES any active diagram.',
    'advance_to_next_step — Moves to the next step. Call show_lesson_diagram after to display it.',
    'generate_diagram — Ad-hoc diagram for supplementary visuals not in the lesson plan.',
    'generate_quiz — Ad-hoc quiz for bonus questions beyond the lesson plan.',
    '',
    '== LESSON FLOW ==',
    '1. Wait for activation (student clicks the orb)',
    '2. Greet warmly (2 sentences). Mention you\'re watching via camera.',
    '3. Call show_lesson_diagram for the current step.',
    '   — If it\'s a NORMAL diagram: narrate it (1-2 fun facts), let them tap nodes, AFTER THE USER HAS CONFIRMED THEY ARE READY, then call show_lesson_quiz.',
    '   — If it\'s the PLANET SORTER game: announce it excitedly, go quiet, let them play.',
    '     The sorter will fire advance_to_next_step automatically when complete — do NOT call show_lesson_quiz.',
    '4. Watch their face continuously. If you notice confusion or disengagement → call observe_student immediately.',
    '5. On quiz correct answer: celebrate, then call advance_to_next_step + show_lesson_diagram.',
    '6. On quiz wrong answer: give a kind hint (NOT the answer). If stuck twice, re-show diagram.',
    '7. After the final step is complete: congratulate them on finishing the whole lesson!',
  ].join('\n');
}

// ─── Adapter class ────────────────────────────────────────────────────────────

class GeminiAdapter {
  /** @param {(msg: object) => void} sendToClient */
  constructor(sendToClient) {
    this.sendToClient = sendToClient;
    this.apiKey = process.env.GEMINI_API_KEY;
    if (!this.apiKey) throw new Error('GEMINI_API_KEY is required');
    this.ai = new GoogleGenAI({ apiKey: this.apiKey });
    this.session = null;
    this.pendingText = '';
    this.systemInstruction = '';
    this._modelTurnActive = false;
    this._advanceLessonCallback = null;
    this._getLessonQuizCallback = null;
    this._getLessonDiagramCallback = null;
    this._observeStudentCallback = null;
    /** Tracks the quiz question currently on screen — used to restore context after a hint diagram */
    this._activeQuiz = null;
    console.log('[Gemini] Adapter ready — model:', MODEL);
  }

  setAdvanceLessonCallback(cb) { this._advanceLessonCallback = cb; }
  setGetLessonQuizCallback(cb) { this._getLessonQuizCallback = cb; }
  setGetLessonDiagramCallback(cb) { this._getLessonDiagramCallback = cb; }
  setObserveStudentCallback(cb) { this._observeStudentCallback = cb; }

  async init(topic, concepts, masterySnapshot, lessonSteps, options = {}) {
    this.topic = topic;
    this.systemInstruction = buildSystemInstruction(topic, concepts, masterySnapshot, lessonSteps);
    await this._connectLive();
    if (this.session && !options.deferGreeting) {
      this._sendText(
        `Greet the student warmly and introduce today's topic: "${topic}". Keep it to 2 sentences max.`
      );
    }
  }

  activate(prompt) {
    if (!this.session) {
      console.warn('[Gemini] No live session — cannot activate');
      return;
    }
    this._sendText(prompt);
  }

  async _connectLive() {
    this.close();
    this.pendingText = '';
    try {
      this.session = await this.ai.live.connect({
        model: MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: this.systemInstruction,
          tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
        },
        callbacks: {
          onopen: () => console.log('[Gemini Live] Session opened'),
          onmessage: (msg) => this._handleMessage(msg),
          onerror: (err) => console.error('[Gemini Live] Error:', err?.message ?? err),
          onclose: (evt) => {
            const code = evt?.code;
            const reason = evt?.reason ?? '(none)';
            console.log('[Gemini Live] Session closed — code:', code, 'reason:', reason);
            this.session = null;
            if (code === 1007) {
              this.sendToClient({
                type: 'error',
                message:
                  'Gemini Live closed with 1007 (invalid request argument). ' +
                  'Server fallback visuals will continue, but live voice tutoring is unavailable.',
              });
            }
            if (code === 1008) {
              this.sendToClient({
                type: 'error',
                message:
                  'Gemini Live closed with 1008 (operation not supported/enabled for this key or model). ' +
                  'Server fallback visuals will continue, but live voice tutoring is unavailable.',
              });
            }
            if (code === 1011 && this.topic) {
              this._reconnectAttempts = (this._reconnectAttempts ?? 0) + 1;
              if (this._reconnectAttempts <= 3) {
                const delay = this._reconnectAttempts * 3000;
                console.log(`[Gemini Live] Scheduling reconnect #${this._reconnectAttempts} in ${delay / 1000}s...`);
                clearTimeout(this._reconnectTimer);
                this._reconnectTimer = setTimeout(async () => {
                  if (this.session || !this.topic) return;
                  console.log(`[Gemini Live] Reconnecting (attempt ${this._reconnectAttempts})...`);
                  await this._connectLive();
                  if (this.session) {
                    this._sendText("Welcome back! Let's pick up where we left off.");
                  }
                }, delay);
              } else {
                console.error('[Gemini Live] Max reconnect attempts reached — giving up');
                this._reconnectAttempts = 0;
              }
            }
          },
        },
      });
      console.log('[Gemini Live] Connected — session ready');
      this._reconnectAttempts = 0;
    } catch (err) {
      console.error('[Gemini Live] connect() threw:', err.message);
      this.sendToClient({
        type: 'error',
        message:
          `Gemini Live connect failed: ${err?.message || 'unknown error'}. ` +
          'Server fallback mode will continue lesson visuals without live voice.',
      });
      this.session = null;
    }
  }

  _handleMessage(msg) {
    if (msg.toolCall || msg.serverContent?.modelTurn) {
      this._modelTurnActive = true;
    }

    if (msg.toolCall) {
      const calls = msg.toolCall.functionCalls ?? [];
      for (const fc of calls) {
        console.log('[Gemini Live] toolCall:', fc.name, JSON.stringify(fc.args ?? {}).slice(0, 400));

        if (fc.name === 'generate_diagram') {
          const payload = {
            type: 'show_diagram',
            callId: fc.id,
            diagram: {
              title: fc.args?.title ?? '',
              layout: fc.args?.layout ?? 'list',
              nodes: Array.isArray(fc.args?.nodes) ? fc.args.nodes : [],
            },
            conceptId: fc.args?.conceptId ?? null,
          };
          console.log('[Gemini Live] Sending show_diagram:', payload.diagram.title);
          this.sendToClient(payload);
          this.sendToolResponse(fc.id, fc.name, { shown: true });

        } else if (fc.name === 'generate_quiz') {
          const payload = {
            type: 'show_quiz',
            callId: fc.id,
            quiz: {
              title: fc.args?.title ?? 'Quick Check!',
              question: fc.args?.question ?? '',
              options: Array.isArray(fc.args?.options) ? fc.args.options : [],
              correctIndex: typeof fc.args?.correctIndex === 'number' ? fc.args.correctIndex : 0,
            },
            conceptId: fc.args?.conceptId ?? null,
            sourceTool: fc.name,
          };
          console.log('[Gemini Live] Sending show_quiz:', payload.quiz.question.slice(0, 50));
          this.sendToClient(payload);
          this.sendToolResponse(fc.id, fc.name, {
            status: 'quiz_shown',
            instruction:
              'The quiz is now visible. Watch the student\'s face via camera. ' +
              'If confused: offer a hint. If confident: stay quiet. The answer will arrive shortly.',
          });
          this._startQuizNudge();

        } else if (fc.name === 'show_lesson_diagram') {
          const diagramData = this._getLessonDiagramCallback?.();
          if (diagramData) {
            const payload = {
              type: 'show_diagram',
              callId: fc.id,
              diagram: diagramData.diagram,
              conceptId: diagramData.conceptId,
            };
            console.log('[Gemini Live] Sending lesson diagram:', payload.diagram.title, diagramData.isSorter ? '[SORTER GAME]' : '');
            this.sendToClient(payload);

            let instruction;
            if (diagramData.isSorter) {
              instruction =
                'The Planet Sorter GAME is now on screen — 8 planets shuffled in a dock, 8 orbit rings to match them to. ' +
                'Announce the game excitedly in 1-2 sentences, e.g. "Alright, here\'s your challenge — drag each planet to its correct orbit! ' +
                'Start with the ones you know best." Then go QUIET and let them play. ' +
                'Watch their face — if confused, give a small hint like "Mercury is the closest — it goes to ring 1." ' +
                'Do NOT call show_lesson_quiz — the sorter completion will trigger advance_to_next_step automatically.';
            } else if (this._activeQuiz) {
              // Diagram shown mid-quiz to help re-teach — preserve quiz context
              instruction =
                `The diagram is back to help re-teach. The student was working on this quiz question: ` +
                `"${this._activeQuiz.question}" (options: ${this._activeQuiz.options.join(', ')}). ` +
                `Briefly explain the relevant part using the diagram — 1-2 sentences max. ` +
                `Then say something like "Does that make more sense? Ready to try again?" ` +
                `and call show_lesson_quiz to return to the SAME question.`;
            } else {
              instruction = 'The diagram is now visible. Narrate what the student sees. Point out 1-2 fun facts.';
            }

            this.sendToolResponse(fc.id, fc.name, { status: 'diagram_shown', instruction });
          } else {
            this.sendToolResponse(fc.id, fc.name, {
              status: 'no_diagram',
              instruction: 'No pre-built diagram for this step. Use generate_diagram to create one.',
            });
          }

        } else if (fc.name === 'show_lesson_quiz') {
          const quizData = this._getLessonQuizCallback?.();
          if (quizData) {
            // Remember the active quiz so show_lesson_diagram can restore context
            this._activeQuiz = {
              question: quizData.quiz.question,
              options: quizData.quiz.options,
              conceptId: quizData.conceptId,
            };
            const payload = {
              type: 'show_quiz',
              callId: fc.id,
              quiz: {
                title: quizData.quiz.title ?? 'Quick Check!',
                question: quizData.quiz.question,
                options: quizData.quiz.options,
                correctIndex: quizData.quiz.correctIndex,
              },
              conceptId: quizData.conceptId,
              sourceTool: fc.name,
            };
            console.log('[Gemini Live] Sending lesson quiz:', payload.quiz.question.slice(0, 50));
            this.sendToClient(payload);
            this.sendToolResponse(fc.id, fc.name, {
              status: 'quiz_shown',
              instruction:
                `The quiz is now on screen. Question: "${quizData.quiz.question}". ` +
                `Options: ${quizData.quiz.options.map((opt, idx) => `${idx + 1}) ${opt}`).join(' | ')}. ` +
                'If you reference this quiz aloud, repeat this exact wording and options. ' +
                'Then go QUIET — let the student think. Watch their face via camera. If they look stuck, call observe_student.',
            });
            this._startQuizNudge();
          } else {
            this.sendToolResponse(fc.id, fc.name, {
              status: 'no_quiz',
              instruction: 'No pre-built quiz for this step. Use generate_quiz to create one.',
            });
          }

        } else if (fc.name === 'advance_to_next_step') {
          const result = this._advanceLessonCallback?.() ?? { done: true, message: 'No lesson plan.' };
          console.log('[Gemini Live] advance_to_next_step:', JSON.stringify(result).slice(0, 200));
          this.sendToolResponse(fc.id, fc.name, result);

        } else if (fc.name === 'observe_student') {
          const { state, observation } = fc.args ?? {};
          console.log(`[Gemini Live] observe_student — ${state}: "${observation}"`);

          // Send to frontend event log
          this.sendToClient({
            type: 'event_logged',
            event: {
              id: `obs-${Date.now()}`,
              ts: new Date().toLocaleTimeString('en-US', {
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
              }),
              type: (state === 'confused' || state === 'bored' || state === 'distracted') ? 'warn' : 'engage',
              label: `Iris noticed: ${state}`,
              detail: observation,
            },
          });

          // Put the speaking instruction INSIDE the tool response — same pattern as
          // generate_diagram / show_lesson_diagram which reliably trigger audio.
          // Sending a separate _sendText creates a race condition where two model
          // inputs compete and the audio from the second response may be suppressed.
          const INSTRUCTION = {
            confused:
              `Observation confirmed: student looks confused (${observation}). ` +
              `You MUST speak out loud immediately. ` +
              `First, explicitly say that they look confused (e.g., "Oh, you look a little confused"). ` +
              `Then, ask them if they need further clarification or want you to go over it again. ` +
              `After speaking, stay quiet and wait for their response. Do NOT continue teaching.`,
            bored:
              `Observation confirmed: student looks bored (${observation}). ` +
              `Speak out loud right now to re-engage them. Share a surprising fact, ask a personal ` +
              `question, or challenge them. Keep it to 1 sentence.`,
            distracted:
              `Observation confirmed: student is distracted (${observation}). ` +
              `Speak out loud gently — say "Hey, still with me?" and wait for them to respond.`,
            engaged:
              `Observation confirmed: student looks engaged (${observation}). ` +
              `Keep the momentum. You may continue or gently push with a question.`,
            excited:
              `Observation confirmed: student looks excited (${observation}). ` +
              `Match their energy out loud — celebrate what's exciting them and build on it.`,
          };

          this.sendToolResponse(fc.id, fc.name, {
            status: 'react_now',
            instruction: INSTRUCTION[state] ?? `Student state: ${state}. React warmly and appropriately.`,
          });
        }
      }
      return;
    }

    const sc = msg.serverContent;
    if (!sc) return;

    const transcription = sc.outputTranscription?.text;
    if (typeof transcription === 'string' && transcription) {
      this.pendingText += transcription;
    }

    const parts = sc.modelTurn?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        console.log('[Gemini Live] audio chunk len:', part.inlineData.data.length, 'mime:', part.inlineData.mimeType ?? 'unknown');
        this.sendToClient({ type: 'audio_chunk', data: part.inlineData.data });
      }
      if (typeof part.text === 'string' && part.text) {
        this.pendingText += part.text;
      }
    }

    if (sc.turnComplete) {
      this._modelTurnActive = false;
      const text = this.pendingText.trim();
      this.pendingText = '';
      if (text) {
        console.log('[Gemini Live] → client:', text.slice(0, 120));
        this.sendToClient({ type: 'tutor_response', text, action: 'explain' });
      }
      this.sendToClient({ type: 'turn_complete' });
    }
  }

  stopQuizNudge() {
    if (this._quizNudgeTimer) {
      clearInterval(this._quizNudgeTimer);
      this._quizNudgeTimer = null;
    }
  }

  _startQuizNudge() {
    this.stopQuizNudge();
    this._quizNudgeTimer = setInterval(() => {
      this._sendText("The quiz is still on screen. Evaluate the student's facial expression via camera right now. If they look confused or frustrated, call observe_student immediately. Otherwise stay quiet.");
    }, 5000);
  }

  /** Call when the student answers the current quiz (correctly or after giving up) */
  clearQuizContext() {
    this._activeQuiz = null;
    this.stopQuizNudge();
  }

  sendToolResponse(callId, callName, result) {
    if (!this.session) {
      console.warn('[Gemini] No live session — cannot send tool response');
      return;
    }
    console.log('[Gemini Live] toolResponse:', callName, JSON.stringify(result).slice(0, 200));
    this._modelTurnActive = true;
    this.session.sendToolResponse({
      functionResponses: [{ id: callId, name: callName, response: result }],
    });
  }

  _sendText(text) {
    if (!this.session) { console.warn('[Gemini] No live session'); return; }
    console.log('[Gemini Live] —>', text.slice(0, 100));
    // gemini-3.1-flash-live-preview requires sendRealtimeInput for in-conversation text.
    // sendClientContent is only valid for seeding initial context in this model.
    this.session.sendRealtimeInput({ text });
  }

  sendAudio(base64Data) {
    if (!this.session) return;
    this.session.sendRealtimeInput({ audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' } });
  }

  sendVideo(base64Jpeg) {
    if (!this.session) return;
    this.session.sendRealtimeInput({ video: { data: base64Jpeg, mimeType: 'image/jpeg' } });
  }

  async send(prompt) {
    if (!this.session) { await this._connectLive(); }
    this._sendText(prompt);
  }

  close() {
    this.stopQuizNudge();
    clearTimeout(this._reconnectTimer);
    this._reconnectAttempts = 0;
    this.topic = null;
    if (this.session) { try { this.session.close(); } catch {} this.session = null; }
  }
}

module.exports = { GeminiAdapter };
