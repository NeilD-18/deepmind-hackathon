'use strict';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function uniqueOrdered(values) {
  const seen = new Set();
  const out = [];
  for (const value of values) {
    const v = typeof value === 'string' ? value.trim() : '';
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out;
}

function roundPct(value) {
  return Math.round(clamp(value ?? 0, 0, 1) * 100);
}

class LessonSessionTracker {
  constructor() {
    this.reset();
  }

  reset() {
    this.session = {
      sessionId: null,
      userId: 'local-user',
      topic: '',
      concepts: [],
      steps: [],
      startedAt: new Date().toISOString(),
      activatedAt: null,
      completedAt: null,
      timeline: [],
      stepViews: [],
      diagramInteractions: [],
      quizAttempts: [],
      engagementObservations: [],
      videoFrameCount: 0,
      audioChunkCount: 0,
      masteryInitial: {},
      masteryLatest: {},
    };
  }

  start({ sessionId, userId, topic, concepts, steps, masteryInitial }) {
    this.reset();
    this.session.sessionId = sessionId;
    this.session.userId = userId || 'local-user';
    this.session.topic = topic || '';
    this.session.concepts = Array.isArray(concepts) ? concepts : [];
    this.session.steps = Array.isArray(steps)
      ? steps.map((s, i) => ({
          index: i,
          id: s.id,
          title: s.title,
          objective: s.objective,
          conceptId: s.conceptId,
        }))
      : [];
    this.session.startedAt = new Date().toISOString();
    this.session.masteryInitial = { ...(masteryInitial || {}) };
    this.session.masteryLatest = { ...(masteryInitial || {}) };
    this._pushTimeline('session_started', { topic: this.session.topic });
  }

  markTutorActivated() {
    if (!this.session.activatedAt) {
      this.session.activatedAt = new Date().toISOString();
    }
    this._pushTimeline('tutor_activated', {});
  }

  markStepVisible({ stepIndex, step, reason }) {
    const entry = {
      at: new Date().toISOString(),
      stepIndex,
      reason: reason || 'unknown',
      stepId: step?.id ?? null,
      stepTitle: step?.title ?? null,
      conceptId: step?.conceptId ?? null,
    };
    this.session.stepViews.push(entry);
    this._pushTimeline('step_visible', entry);
  }

  recordDiagramInteraction({
    stepIndex,
    stepTitle,
    conceptId,
    description,
    sublabel,
    masteryAfter,
  }) {
    const entry = {
      at: new Date().toISOString(),
      stepIndex: typeof stepIndex === 'number' ? stepIndex : null,
      stepTitle: stepTitle ?? null,
      conceptId: conceptId ?? null,
      description: description ?? '',
      sublabel: sublabel ?? null,
      masteryAfter: masteryAfter ?? null,
    };
    this.session.diagramInteractions.push(entry);
    this._pushTimeline('diagram_interaction', entry);
  }

  recordQuizAttempt({
    stepIndex,
    stepTitle,
    conceptId,
    question,
    options,
    selectedIndex,
    correctIndex,
    correct,
    masteryAfter,
  }) {
    const entry = {
      at: new Date().toISOString(),
      stepIndex: typeof stepIndex === 'number' ? stepIndex : null,
      stepTitle: stepTitle ?? null,
      conceptId: conceptId ?? null,
      question: question ?? '',
      options: Array.isArray(options) ? options : [],
      selectedIndex: typeof selectedIndex === 'number' ? selectedIndex : null,
      correctIndex: typeof correctIndex === 'number' ? correctIndex : null,
      correct: !!correct,
      masteryAfter: masteryAfter ?? null,
    };
    this.session.quizAttempts.push(entry);
    this._pushTimeline('quiz_attempt', {
      stepIndex: entry.stepIndex,
      question: entry.question,
      correct: entry.correct,
      conceptId: entry.conceptId,
    });
  }

  recordObservation({ state, observation }) {
    const entry = {
      at: new Date().toISOString(),
      state: state ?? 'unknown',
      observation: observation ?? '',
    };
    this.session.engagementObservations.push(entry);
    this._pushTimeline('observe_student', entry);
  }

  recordVideoFrame() {
    this.session.videoFrameCount += 1;
  }

  recordAudioChunk() {
    this.session.audioChunkCount += 1;
  }

  updateMastery(masteryMap) {
    this.session.masteryLatest = { ...(masteryMap || {}) };
  }

  completeLesson({ completedSteps }) {
    this.session.completedAt = new Date().toISOString();
    this._pushTimeline('lesson_completed', { completedSteps: completedSteps ?? null });
  }

  buildSummary({ completedSteps, totalSteps }) {
    const attempts = this.session.quizAttempts;
    const wrongAttempts = attempts.filter((a) => !a.correct);
    const reviewedSubtopics = uniqueOrdered(
      this.session.diagramInteractions.map((i) => i.description)
    ).slice(0, 14);
    const reviewedSteps = uniqueOrdered(
      this.session.stepViews.map((s) => s.stepTitle)
    );
    const wrongQuestions = wrongAttempts.slice(0, 10).map((a) => ({
      question: a.question,
      selected: typeof a.selectedIndex === 'number' ? a.options[a.selectedIndex] ?? null : null,
      correct: typeof a.correctIndex === 'number' ? a.options[a.correctIndex] ?? null : null,
      conceptId: a.conceptId,
      stepTitle: a.stepTitle,
      at: a.at,
    }));

    const masteryInitial = this.session.masteryInitial || {};
    const masteryLatest = this.session.masteryLatest || {};
    const masteryDelta = {};
    const concepts = uniqueOrdered([
      ...Object.keys(masteryInitial),
      ...Object.keys(masteryLatest),
      ...this.session.concepts,
    ]);

    for (const concept of concepts) {
      const before = masteryInitial[concept] ?? 0;
      const after = masteryLatest[concept] ?? before;
      masteryDelta[concept] = {
        before,
        after,
        beforePct: roundPct(before),
        afterPct: roundPct(after),
        deltaPct: roundPct(after) - roundPct(before),
      };
    }

    const observationCounts = {};
    for (const obs of this.session.engagementObservations) {
      const key = obs.state || 'unknown';
      observationCounts[key] = (observationCounts[key] || 0) + 1;
    }

    const positiveAttention = (observationCounts.engaged || 0) + (observationCounts.excited || 0);
    const negativeAttention = (observationCounts.confused || 0)
      + (observationCounts.bored || 0)
      + (observationCounts.distracted || 0);
    const attentionState =
      positiveAttention > negativeAttention
        ? 'mostly_attentive'
        : negativeAttention > positiveAttention
          ? 'needs_support'
          : this.session.engagementObservations.length > 0
            ? 'mixed'
            : 'insufficient_signal';

    const endedAt = this.session.completedAt || new Date().toISOString();
    const durationSeconds = Math.max(
      0,
      Math.round((new Date(endedAt).getTime() - new Date(this.session.startedAt).getTime()) / 1000)
    );

    const summary = {
      sessionId: this.session.sessionId,
      userId: this.session.userId,
      topic: this.session.topic,
      startedAt: this.session.startedAt,
      endedAt,
      durationSeconds,
      lessonPlan: this.session.steps,
      progress: {
        completedSteps: typeof completedSteps === 'number' ? completedSteps : reviewedSteps.length,
        totalSteps: typeof totalSteps === 'number' ? totalSteps : this.session.steps.length,
      },
      reviewed: {
        stepTitles: reviewedSteps,
        subtopics: reviewedSubtopics,
      },
      quiz: {
        totalAttempts: attempts.length,
        incorrectAttempts: wrongAttempts.length,
        correctAttempts: attempts.length - wrongAttempts.length,
        wrongQuestions,
      },
      engagement: {
        totalObservations: this.session.engagementObservations.length,
        byState: observationCounts,
        inferredAttentionState: attentionState,
        videoFramesSeen: this.session.videoFrameCount,
        audioChunksSeen: this.session.audioChunkCount,
      },
      mastery: {
        initial: masteryInitial,
        final: masteryLatest,
        delta: masteryDelta,
      },
      timeline: this.session.timeline.slice(-120),
    };

    return summary;
  }

  _pushTimeline(type, payload) {
    this.session.timeline.push({
      at: new Date().toISOString(),
      type,
      payload,
    });
  }
}

module.exports = { LessonSessionTracker };
