'use strict';

const { GoogleGenAI } = require('@google/genai');

const DEFAULT_VEO_MODEL = process.env.VEO_MODEL || 'veo-3.1-generate-preview';
const DEFAULT_RECAP_IMAGE_MODEL = process.env.RECAP_IMAGE_MODEL || 'gemini-2.5-flash-image';
const DEFAULT_TIMEOUT_MS = Number(process.env.VEO_TIMEOUT_MS || 180000);
const DEFAULT_POLL_MS = Number(process.env.VEO_POLL_MS || 5000);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildMasteryHighlights(summary) {
  const delta = summary?.mastery?.delta || {};
  const rows = Object.entries(delta).map(([concept, row]) => {
    const before = row?.beforePct ?? 0;
    const after = row?.afterPct ?? 0;
    const sign = after - before >= 0 ? '+' : '';
    return `${concept}: ${before}% -> ${after}% (${sign}${after - before} pts)`;
  });
  return rows.slice(0, 8);
}

function buildWrongQuestionHighlights(summary) {
  const wrong = summary?.quiz?.wrongQuestions || [];
  return wrong.slice(0, 5).map((q) => {
    const selected = q?.selected || 'unknown';
    const correct = q?.correct || 'unknown';
    return `"${q.question}" (picked: "${selected}", correct: "${correct}")`;
  });
}

function buildProgressReport(summary) {
  const topic = summary?.topic || 'lesson';
  const progress = summary?.progress || {};
  const reviewed = summary?.reviewed?.subtopics || [];
  const reviewedSteps = summary?.reviewed?.stepTitles || [];
  const mastery = buildMasteryHighlights(summary);
  const wrong = buildWrongQuestionHighlights(summary);
  const quiz = summary?.quiz || {};
  const engagement = summary?.engagement || {};
  const attentionState = engagement?.inferredAttentionState || 'insufficient_signal';
  const observationCounts = engagement?.byState || {};
  const topObservation = Object.entries(observationCounts)
    .sort((a, b) => (b[1] || 0) - (a[1] || 0))[0]?.[0] || 'none';

  return [
    `Topic: ${topic}`,
    `Duration: ${summary?.durationSeconds ?? 0}s`,
    `Progress: ${progress.completedSteps ?? 0}/${progress.totalSteps ?? 0} steps completed`,
    `Reviewed lesson steps: ${reviewedSteps.length ? reviewedSteps.join(' | ') : 'none recorded'}`,
    `Reviewed subtopics: ${reviewed.length ? reviewed.join(' | ') : 'none recorded'}`,
    `Quiz results: ${quiz.correctAttempts ?? 0} correct, ${quiz.incorrectAttempts ?? 0} incorrect, ${quiz.totalAttempts ?? 0} total attempts`,
    `Mastery growth: ${mastery.length ? mastery.join(' | ') : 'no mastery deltas available'}`,
    `Mistakes to reinforce: ${wrong.length ? wrong.join(' | ') : 'no incorrect attempts were recorded'}`,
    `Attention state: ${attentionState}; dominant observation: ${topObservation}`,
    `Attention signals: ${engagement.totalObservations ?? 0} observations, ${engagement.videoFramesSeen ?? 0} video frames, ${engagement.audioChunksSeen ?? 0} audio chunks`,
  ].join('\n');
}

function buildVeoPrompt(summary) {
  const topic = summary?.topic || 'today\'s lesson';
  const progressReport = buildProgressReport(summary);

  return [
    'Create a warm, 16:9 cinematic educational recap video for a child learner.',
    'You are given a visual state-board image and a detailed learner progress report.',
    'Use both as factual grounding for scene design and sequencing.',
    'Do not invent learner achievements that are not present in the report.',
    `Topic: ${topic}.`,
    `Progress report:\n${progressReport}`,
    'Video requirements:',
    '- Duration around 8 seconds (max 8 seconds).',
    '- Animated classroom / space-lab style visuals, no real child faces.',
    '- Show three visual beats in order: what they learned, what they corrected, what they can do next.',
    '- Reflect the learner attention state from the report using body language / pacing cues.',
    '- Use icons and symbolic visuals only for labels; DO NOT render any readable text, letters, or numbers in-frame.',
    '- Keep planet names and ordering scientifically correct if the topic is astronomy.',
    '- End with a celebratory success frame using non-text visual symbols (e.g. check mark, stars, badge glow).',
    '- Keep the tone encouraging and specific to this learning journey.',
  ].join('\n');
}

function buildStateBoardImagePrompt(summary) {
  const topic = summary?.topic || 'Lesson Recap';
  const reviewed = (summary?.reviewed?.subtopics || []).slice(0, 5);
  const wrong = buildWrongQuestionHighlights(summary).slice(0, 3);
  const mastery = buildMasteryHighlights(summary).slice(0, 4);
  const attention = summary?.engagement?.inferredAttentionState || 'insufficient_signal';
  const observations = summary?.engagement?.byState || {};
  const dominantState = Object.entries(observations)
    .sort((a, b) => (b[1] || 0) - (a[1] || 0))[0]?.[0] || 'none';

  const reviewedLine = reviewed.length > 0 ? reviewed.join(' • ') : 'Core concepts reviewed';
  const wrongLine = wrong.length > 0 ? wrong.join(' | ') : 'No incorrect attempts to depict';
  const masteryLine = mastery.length > 0 ? mastery.join(' | ') : 'Mastery progress tracked';

  return [
    'Design a cinematic 16:9 educational recap storyboard frame for a child learner.',
    `Lesson theme: ${topic}.`,
    `Visualize reviewed concepts as icon cards: ${reviewedLine}`,
    `Visualize corrected misunderstandings as before/after symbolic scenes: ${wrongLine}`,
    `Visualize mastery growth as progress bars/shields/icons (no numbers required): ${masteryLine}`,
    `Visualize attention state using posture/expression cues: inferred=${attention}, dominant=${dominantState}`,
    'Visual style: modern, colorful, uplifting classroom + space-lab aesthetic.',
    'NO TEXT, NO LETTERS, NO NUMBERS anywhere in the image.',
    'No real people, no faces, no logos, no watermarks.',
    'Compose as a clean visual board that can guide an animation model.',
  ].join('\n');
}

async function generateStateBoardImage(ai, summary) {
  const imagePrompt = buildStateBoardImagePrompt(summary);
  const response = await ai.models.generateImages({
    model: DEFAULT_RECAP_IMAGE_MODEL,
    prompt: imagePrompt,
    config: {
      numberOfImages: 1,
      aspectRatio: '16:9',
      imageSize: '1K',
    },
  });

  const image = response?.generatedImages?.[0]?.image;
  if (!image?.imageBytes) {
    throw new Error('State board image generation returned no image bytes');
  }

  return {
    prompt: imagePrompt,
    image: {
      imageBytes: image.imageBytes,
      mimeType: image.mimeType || 'image/png',
    },
  };
}

async function generateLessonRecapVideo({
  apiKey,
  summary,
  model = DEFAULT_VEO_MODEL,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  pollMs = DEFAULT_POLL_MS,
}) {
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required for Veo recap generation');
  }

  const prompt = buildVeoPrompt(summary);
  const ai = new GoogleGenAI({ apiKey });
  let generatedStateImage = null;

  try {
    generatedStateImage = await generateStateBoardImage(ai, summary);
  } catch (err) {
    console.warn('[VEO] Failed to generate state board image, falling back to text-only video prompt:', err?.message);
  }

  let operation = await ai.models.generateVideos({
    model,
    source: generatedStateImage
      ? {
          prompt,
          image: generatedStateImage.image,
        }
      : { prompt },
    config: {
      numberOfVideos: 1,
      durationSeconds: 8,
      aspectRatio: '16:9',
    },
  });

  const startedAt = Date.now();
  while (!operation.done) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error(`Veo operation timed out after ${timeoutMs}ms`);
    }
    await sleep(pollMs);
    operation = await ai.operations.getVideosOperation({ operation });
  }

  if (operation.error) {
    const message = JSON.stringify(operation.error);
    throw new Error(`Veo operation failed: ${message}`);
  }

  const video = operation.response?.generatedVideos?.[0]?.video;
  if (!video) {
    throw new Error('Veo operation finished without returning a generated video');
  }

  return {
    prompt,
    stateImagePrompt: generatedStateImage?.prompt ?? null,
    stateImageModel: generatedStateImage ? DEFAULT_RECAP_IMAGE_MODEL : null,
    model,
    operationName: operation.name ?? null,
    video,
  };
}

module.exports = {
  DEFAULT_VEO_MODEL,
  DEFAULT_RECAP_IMAGE_MODEL,
  buildVeoPrompt,
  generateLessonRecapVideo,
};
