# Iris Tool Call Contract

This file defines the production tool calls Iris should use during live lessons.

## Goals

- Keep tool calls minimal and predictable
- Render clean, interactive learning UI quickly
- Let Iris combine structured interaction signals with visual camera context

## Tool Calls

### `generate_diagram`

Use this when Iris wants to teach visually with a diagram or concept map.

#### Parameters

```json
{
  "scene": {
    "title": "The Solar System",
    "width": 600,
    "height": 400,
    "elements": [
      { "type": "image", "id": "sun", "x": 300, "y": 200, "emoji": "☀️", "label": "Sun" },
      { "type": "circle", "id": "mercuryOrbit", "x": 300, "y": 200, "r": 80, "stroke": "#5d5d7f", "fill": "none" },
      { "type": "image", "id": "mercury", "x": 220, "y": 200, "emoji": "🪨", "label": "Mercury" },
      { "type": "hotspot", "id": "hsMercury", "target": "mercury", "action": { "type": "reveal", "text": "Closest to the Sun!" } }
    ]
  },
  "conceptId": "Planet Order"
}
```

#### Required fields

- `scene`

#### Optional fields

- `conceptId`

#### Behavior expectations

- Output should be visually clean and efficient
- Keep coordinates in-bounds and labels readable
- Add at least one interaction point (`hotspot`) when helpful

---

### `generate_quiz`

Use this when Iris wants to run a focused, interactive multiple-choice check.

#### Parameters

```json
{
  "title": "Quick Check",
  "question": "Which planet is closest to the Sun?",
  "options": ["Venus", "Mercury", "Mars", "Earth"],
  "correctIndex": 1,
  "conceptId": "Planet Order"
}
```

#### Required fields

- `question`
- `options` (2-4 items)
- `correctIndex` (0-based index)

#### Optional fields

- `title`
- `conceptId`

#### Behavior expectations

- One clear question at a time
- Iris waits for result before moving on
- If incorrect, Iris gives a gentle nudge first, then explains

## Interaction Feedback

Iris uses two channels at once:

1. **Structured tool result** (`tool_result`)
   - Quiz answers are sent with correctness and concept context
   - Diagram interactions (hotspots/clicks) are sent as interaction events

2. **Visual camera context**
   - Iris sees student expression and on-screen behavior from video frames
   - Iris can adapt if student appears confused or off-track

This combination lets Iris guide students with supportive, step-by-step nudges.

## Renderer Element Types

The current canvas renderer supports:

- `text`
- `circle`
- `rect`
- `line`
- `arrow`
- `image` (emoji-based visual icon)
- `group`
- `hotspot`
- `quiz`

## Notes

- Keep payloads concise for low latency
- Prefer iterative updates over one giant scene
- Quiz confidence checks should be frequent but short
