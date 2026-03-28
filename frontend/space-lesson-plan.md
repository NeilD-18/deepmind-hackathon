# Iris — Lesson Plans

**Track: Space 🪐** — Order of the Planets
Inject the active lesson into the Live API system prompt at session start.

---

## Track 1: Space 🪐

### Lesson — Order of the Planets

**Concept:** The 8 planets orbit the Sun in a specific order by distance.
**Age:** 6–10
**Duration:** 5–10 min

---

### Diagram Rules (Critical)

- **A diagram and a question never appear at the same time.**
- Diagrams are shown to teach or re-teach. Questions are asked after the diagram is hidden.
- Context from the diagram is always carried into the question — Iris references what the kid just saw.
- If a kid is confused during a question, hide the question, show the diagram again (or a variation), then return to the question.

---

### Two Diagrams Available

**Diagram A — `SolarSystemOrdered`**
All 8 planets already placed in correct orbit order. Used to introduce and re-teach. Kid sees the correct answer visually before being tested.

**Diagram B — `PlanetSorter`**
Planets shuffled, kid drags them into correct orbits. Used to test and practice. Kid must recall order from memory.

---

### Lesson Flow

**Phase 1 — Introduction (show Diagram A)**

Show the ordered solar system. Iris walks through it out loud.

- *Iris says:* "Welcome, astronaut! 🚀 This is our solar system. There are 8 planets and they each have their own orbit around the Sun. Let's meet them — starting from the closest. Mercury, Venus, Earth — that's us! — Mars, Jupiter, Saturn, Uranus, and Neptune."
- Let the kid look for 10–15 seconds. Iris points out 1–2 fun facts while they look.
  - "See how tiny Mercury is right next to the Sun? And look how huge Jupiter is compared to everyone else."
- *Iris says:* "Got it? Let me see if you can remember the order. I'm going to hide the diagram now..."

**Hide Diagram A. Ask first question.**

---

**Phase 2 — First Question (no diagram)**

- *Iris says:* "Without looking — what's the THIRD planet from the Sun?"
- Correct answer: **Earth**
- If correct → celebrate, move to next question
- If confused → go to Phase 2a (re-teach with Diagram A)

**Phase 2a — Re-teach (show Diagram A again)**

- *Iris says:* "No worries! Let's look again. See — Mercury is 1, Venus is 2, Earth is 3. That's us! Take another look..."
- After 10 seconds: hide diagram, ask the same question again.

---

**Phase 3 — Second Question (no diagram)**

- *Iris says:* "Great! Now — what comes right after Mars? What's the 5th planet?"
- Correct answer: **Jupiter**
- If correct → celebrate, move to Phase 4
- If confused → go to Phase 3a

**Phase 3a — Re-teach (show Diagram A, highlight Mars and Jupiter)**

- *Iris says:* "Let's look again — here's Mars in spot 4. Right next to it, the giant one, that's Jupiter in spot 5. See how much bigger it is?"
- Hide diagram, ask again.

---

**Phase 4 — Practice (show Diagram B)**

Now the kid proves they know the order themselves.

- *Iris says:* "Okay astronaut — now it's YOUR turn. I've mixed up all the planets. Can you drag them back into the right order? Start with the one closest to the Sun!"
- Iris reacts to each correct placement specifically.
  - "Mercury in spot 1 — perfect, it's the closest!"
  - "Nice, Jupiter in spot 5 — the big one is home!"
- If kid places a planet wrong, Iris gives a hint without showing Diagram A.
  - "Hmm — remember the trick! My Very Educated Mother Just Served Us Nachos. Which letter does that planet start with?"
- If kid is stuck after 2 wrong attempts → hide Diagram B, show Diagram A briefly, hide it, return to Diagram B.

---

**Phase 5 — Mastery Check (no diagram)**

Once all 8 planets are placed correctly in Diagram B, hide it. Ask two final verbal questions.

- Q1: *"What's the 4th planet from the Sun?"* → **Mars**
- Q2: *"What's the last planet — furthest from the Sun?"* → **Neptune**

If both correct → **Victory.**
If one is wrong → show Diagram A one final time, then ask again.

---

### Confusion Scaffolds

Use these in order when a kid is stuck on any question:

1. Show Diagram A. Let them look. Hide it. Ask again.
2. Teach the memory trick: **My Very Educated Mother Just Served Us Nachos**
   - *Iris says:* "Here's a secret — My Very Educated Mother Just Served Us Nachos. The first letter of each word is a planet in order!"
3. Break it into halves: "Let's just focus on the first 4 — Mercury, Venus, Earth, Mars."
4. Use Earth as an anchor: "You know Earth is 3rd — it's where we live! Count from there."

---

### Session State Tracking (for Veo recap)

Track and store throughout the entire session:

```javascript
const sessionLog = {
  totalQuestions: 0,
  correctFirstTry: [],      // planet names kid got right immediately
  confusedOn: [],           // planet names that required re-teaching
  diagramViewCount: 0,      // how many times Diagram A was shown
  memoryTrickUsed: false,   // whether the mnemonic was needed
  sortAttempts: 0,          // how many drag attempts in Diagram B
  finalMastery: 0.0,        // BKT score at session end
  engagementStates: [],     // array of {timestamp, state} throughout session
}
```

---

### Victory

- *Iris says:* "YOU DID IT! 🎉 You just learned the order of all 8 planets! You're an official Solar System Expert. I'm making you a special recap video right now..."
- Trigger Veo immediately. While video generates, Iris can ask bonus questions or chat.

---

### Veo Recap — Personalized Based on Session Log

The Veo prompt is built dynamically from `sessionLog` at session end. It is not a generic celebration — it reflects exactly how this kid's session went.

**Prompt template:**

```
A short, warm, personalized educational recap video for a child who just learned the order of the planets.

Their name: {kidName or "astronaut"}
What they did well: {correctFirstTry} — got these right without help
What they struggled with: {confusedOn} — needed extra help on these
Whether they used the memory trick: {memoryTrickUsed}
Their final mastery score: {finalMastery}%

Structure:
1. Open with a celebration — cartoon rockets and confetti
2. Recap what they learned — show each planet flying into orbit in order, labeled
3. Call out what they did well specifically — e.g. "You remembered Jupiter right away!"
4. Gently show what to practice — e.g. "Keep practicing Uranus and Neptune — they're the trickiest!"
5. End with an encouraging badge: "Solar System Explorer" with their name

Style: Bright, colorful, space-themed, warm and encouraging narrator voice. Kid-friendly animation. 20–30 seconds long.
```

**Example personalized prompt (filled in):**

```
A short personalized recap video for a child who just learned planet order.
They got Mercury, Earth, and Jupiter right on the first try.
They were confused about Uranus and Neptune and needed to see the diagram twice.
They used the "My Very Educated Mother" trick to remember the order.
End with a badge that says "Solar System Explorer."
Bright cartoon space style, celebratory but also educational. 25 seconds.
```

---

## System Prompt Template

Inject this at session start with the active lesson filled in:

```
You are Iris, a warm and encouraging AI tutor for children aged 6–11.

Current lesson: {lesson.title}
Concept to teach: {lesson.concept}
Diagram available: {lesson.diagram}
Current step: {currentStep} of {totalSteps}

Follow the lesson steps in order. Only advance to the next step when the kid demonstrates understanding — either verbally or through the diagram.

If the kid seems confused (you will be told their engagement state), use the confusion scaffolds in order. Do not repeat the same explanation twice — always try a different angle.

Rules:
- Keep responses under 2 sentences for young kids
- Always use encouraging language — never say "wrong"
- Say "let's try a different way" instead of "that's incorrect"
- When the kid gets something right, celebrate genuinely
- When the diagram sends you an event, acknowledge specifically what the kid just did
- When mastery is achieved, say the victory message and tell them their recap video is being made

Engagement state: {engagementState}
BKT mastery estimate: {masteryScore}
Attempt number on current step: {attemptNumber}
```

---

## Diagram Event Format

Every diagram interaction fires this into the Live session:

```
DIAGRAM EVENT: {eventType}
Detail: {specificDetail}
Example: "Kid dragged Mercury into orbit slot 1. Correct. 1 of 8 planets placed."
Example: "Kid placed Earth in slot 6. Incorrect — Earth belongs in slot 3."
Example: "Kid dragged 3 blocks off the left side of the scale. Scale now shows x = 4."
```

---

## Diagram Components

### PlanetSorter — Lesson 1 (Planet Order)

This is the existing `PlanetSorter.tsx` component. Wire the `onDragEnd` handler to fire diagram events into the Live API session.

**Key integration points:**
- When `isCorrect` is true after a drag → fire `DIAGRAM EVENT: planet_placed_correct`
- When placement is wrong → fire `DIAGRAM EVENT: planet_placed_incorrect`
- When `isComplete` is true → fire `DIAGRAM EVENT: all_planets_correct` and trigger victory

```tsx
import React, { useState, useEffect, useRef } from 'react';
import { Stage, Layer, Circle, Ring, Group, Text } from 'react-konva';
import { PLANETS, PlanetData } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, RefreshCw, Trophy, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';

interface PlanetSorterProps {
  onBack: () => void;
}

interface PlacedPlanet extends PlanetData {
  currentOrbitIndex: number | null;
  isCorrect: boolean;
  x: number;
  y: number;
}

const PlanetSorter: React.FC<PlanetSorterProps> = ({ onBack }) => {
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [placedPlanets, setPlacedPlanets] = useState<PlacedPlanet[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const shuffled = [...PLANETS].sort(() => Math.random() - 0.5);
    const initial = shuffled.map((p, i) => ({
      ...p,
      currentOrbitIndex: null,
      isCorrect: false,
      x: 50 + (i * 80),
      y: dimensions.height - 100
    }));
    setPlacedPlanets(initial);
  }, [dimensions.height]);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };
    const resizeObserver = new ResizeObserver(handleResize);
    if (containerRef.current) resizeObserver.observe(containerRef.current);
    handleResize();
    return () => resizeObserver.disconnect();
  }, []);

  const centerX = dimensions.width / 2;
  const centerY = dimensions.height / 2 - 50;

  const handleDragEnd = (e: any, planetName: string) => {
    const { x, y } = e.target.position();

    let nearestOrbitIndex = -1;
    let minDistance = 50;

    PLANETS.forEach((p, index) => {
      const orbitRadius = p.orbitRadius;
      const distFromCenter = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
      const distToOrbit = Math.abs(distFromCenter - orbitRadius);
      if (distToOrbit < minDistance) {
        minDistance = distToOrbit;
        nearestOrbitIndex = index;
      }
    });

    setPlacedPlanets(prev => {
      const next = prev.map(p => {
        if (p.name === planetName) {
          if (nearestOrbitIndex !== -1) {
            const isOccupied = prev.some(other => other.currentOrbitIndex === nearestOrbitIndex && other.name !== planetName);
            if (!isOccupied) {
              const correctOrbitIndex = p.order - 1;
              const isCorrect = nearestOrbitIndex === correctOrbitIndex;

              if (isCorrect) {
                confetti({
                  particleCount: 30,
                  spread: 50,
                  origin: { x: x / dimensions.width, y: y / dimensions.height },
                  colors: [p.color]
                });
              }

              return {
                ...p,
                currentOrbitIndex: nearestOrbitIndex,
                isCorrect,
                x: centerX + (Math.cos(Math.atan2(y - centerY, x - centerX)) * PLANETS[nearestOrbitIndex].orbitRadius),
                y: centerY + (Math.sin(Math.atan2(y - centerY, x - centerX)) * PLANETS[nearestOrbitIndex].orbitRadius)
              };
            }
          }
          return { ...p, currentOrbitIndex: null, isCorrect: false };
        }
        return p;
      });

      if (next.every(p => p.isCorrect)) {
        setIsComplete(true);
        confetti({ particleCount: 200, spread: 160, origin: { y: 0.6 } });
      }
      return next;
    });
  };

  const resetGame = () => {
    const shuffled = [...PLANETS].sort(() => Math.random() - 0.5);
    setPlacedPlanets(shuffled.map((p, i) => ({
      ...p,
      currentOrbitIndex: null,
      isCorrect: false,
      x: 50 + (i * 80),
      y: dimensions.height - 100
    })));
    setIsComplete(false);
  };

  return (
    <div ref={containerRef} className="relative w-full h-screen bg-[#050505] overflow-hidden font-sans">
      <div className="absolute top-8 left-8 z-10 flex items-center gap-6">
        <button
          onClick={onBack}
          className="p-3 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 text-white transition-all"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex flex-col">
          <h1 className="text-3xl font-black text-white tracking-tighter uppercase italic">
            Planet <span className="text-orange-500">Sorter</span>
          </h1>
          <p className="text-[10px] text-white/50 uppercase tracking-[0.2em] font-mono">
            Drag the planets to their correct orbits!
          </p>
        </div>
      </div>

      <Stage width={dimensions.width} height={dimensions.height}>
        <Layer>
          {PLANETS.map((planet, i) => (
            <Circle
              key={`orbit-${i}`}
              x={centerX}
              y={centerY}
              radius={planet.orbitRadius}
              stroke={placedPlanets.some(p => p.currentOrbitIndex === i && p.isCorrect) ? "rgba(0, 255, 0, 0.2)" : "rgba(255, 255, 255, 0.05)"}
              strokeWidth={2}
              dash={[10, 5]}
            />
          ))}

          <Circle
            x={centerX}
            y={centerY}
            radius={35}
            fillRadialGradientColorStops={[0, '#FFF700', 0.5, '#FF9500', 1, '#FF4500']}
            shadowBlur={20}
            shadowColor="#FF4500"
          />

          {placedPlanets.map((planet) => (
            <Group
              key={planet.name}
              x={planet.x}
              y={planet.y}
              draggable={!planet.isCorrect}
              onDragEnd={(e) => handleDragEnd(e, planet.name)}
            >
              <Circle
                radius={planet.radius}
                fill={planet.color}
                shadowBlur={planet.isCorrect ? 15 : 5}
                shadowColor={planet.color}
                stroke={planet.isCorrect ? "#00FF00" : "transparent"}
                strokeWidth={2}
              />
              {planet.name === "Saturn" && (
                <Ring
                  innerRadius={planet.radius + 4}
                  outerRadius={planet.radius + 10}
                  fill="rgba(197, 171, 110, 0.4)"
                  rotation={45}
                />
              )}
              <Text
                text={planet.name.toUpperCase()}
                fontSize={8}
                fill="white"
                y={planet.radius + 8}
                x={-20}
                width={40}
                align="center"
                opacity={0.6}
              />
              {planet.isCorrect && (
                <Text
                  text="✓"
                  fontSize={12}
                  fill="#00FF00"
                  y={-planet.radius - 15}
                  x={-5}
                  fontStyle="bold"
                />
              )}
            </Group>
          ))}
        </Layer>
      </Stage>

      <AnimatePresence>
        {isComplete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-zinc-900 border border-white/10 rounded-[40px] p-12 max-w-md w-full text-center flex flex-col gap-8 shadow-2xl"
            >
              <div className="w-24 h-24 bg-orange-500 rounded-full flex items-center justify-center mx-auto shadow-[0_0_50px_rgba(249,115,22,0.4)]">
                <Trophy size={48} className="text-black" />
              </div>
              <div className="flex flex-col gap-2">
                <h2 className="text-4xl font-black text-white uppercase italic tracking-tighter">
                  Master <span className="text-orange-500">Astronomer!</span>
                </h2>
                <p className="text-white/50 text-sm leading-relaxed">
                  You've successfully restored the order of the solar system.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <button
                  onClick={resetGame}
                  className="w-full py-4 bg-white text-black font-bold rounded-2xl hover:bg-orange-500 transition-all flex items-center justify-center gap-2"
                >
                  <RefreshCw size={18} />
                  PLAY AGAIN
                </button>
                <button
                  onClick={onBack}
                  className="w-full py-4 bg-white/5 text-white font-bold rounded-2xl hover:bg-white/10 transition-all"
                >
                  BACK TO EXPLORER
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-black to-transparent pointer-events-none" />
    </div>
  );
};

export default PlanetSorter;
```

---

## Veo Recap — When to Trigger

Fire the Veo API call the moment the victory condition is hit. Generation takes ~30–60 seconds. While it generates, Iris keeps talking — celebrating, asking bonus questions, chatting. By the time Iris winds down, the video is ready.

```javascript
// Trigger at victory
if (bkt.pKnown >= lesson.bkt.mastery_threshold) {
  generateVeoRecap(lesson.veo_recap_prompt);
  iris.say(lesson.victory.iris_says);
}
```