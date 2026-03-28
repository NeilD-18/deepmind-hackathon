import type { Topic } from "../types";

export const TOPICS: Topic[] = [
  // ── Solar System ───────────────────────────────────────────────────────────
  {
    id: "solar-system",
    label: "Order of the Planets",
    description: "Learn the 8 planets in order from the Sun",
    concepts: ["Planet Order"],
    steps: [
      {
        id: "ss-intro",
        conceptId: "Planet Order",
        title: "Meet the Solar System",
        objective: "See all 8 planets in order and learn their names",
        diagram: {
          title: "The Solar System",
          layout: "orbital",
          nodes: [
            { id: "sun",     label: "Sun",     emoji: "☀️",  role: "center", sublabel: "Our star — a giant ball of gas 109× wider than Earth!" },
            { id: "mercury", label: "Mercury", emoji: "🪨",  distance: 1, sublabel: "Closest to the Sun — scorching days and freezing nights!" },
            { id: "venus",   label: "Venus",   emoji: "🌫️", distance: 2, sublabel: "Hottest planet — thick clouds trap heat like a greenhouse" },
            { id: "earth",   label: "Earth",   emoji: "🌍",  distance: 3, sublabel: "Home! The only planet known to have liquid water and life" },
            { id: "mars",    label: "Mars",    emoji: "🔴",  distance: 4, sublabel: "The Red Planet — has the tallest volcano in the solar system" },
            { id: "jupiter", label: "Jupiter", emoji: "🟤",  distance: 5, sublabel: "Biggest planet — that swirling storm is older than your great-great-grandparents!" },
            { id: "saturn",  label: "Saturn",  emoji: "💍",  distance: 6, sublabel: "The ring master — its rings are made of billions of chunks of ice and rock" },
            { id: "uranus",  label: "Uranus",  emoji: "🧊",  distance: 7, sublabel: "Ice giant that rolls — it spins on its side like a bowling ball!" },
            { id: "neptune", label: "Neptune", emoji: "🔵",  distance: 8, sublabel: "The windiest planet — storms top 2,000 km/h, faster than any hurricane on Earth" },
          ],
        },
        quiz: {
          title: "Quick Check!",
          question: "Which planet is third from the Sun?",
          options: ["Mars", "Venus", "Earth", "Mercury"],
          correctIndex: 2,
          questionPool: [
            { question: "Which planet is third from the Sun?",              options: ["Mars", "Venus", "Earth", "Mercury"],           correctIndex: 2, difficulty: "easy" },
            { question: "What's the very first planet — closest to the Sun?", options: ["Earth", "Mercury", "Venus", "Mars"],           correctIndex: 1, difficulty: "easy" },
            { question: "Which planet comes right after Mars?",             options: ["Saturn", "Neptune", "Jupiter", "Uranus"],      correctIndex: 2, difficulty: "easy" },
            { question: "How many planets are in our solar system?",        options: ["7", "9", "10", "8"],                           correctIndex: 3, difficulty: "easy" },
            { question: "Which planet has famous rings made of ice?",       options: ["Jupiter", "Uranus", "Saturn", "Neptune"],      correctIndex: 2, difficulty: "hard" },
            { question: "Which planet is the biggest in our solar system?", options: ["Earth", "Saturn", "Neptune", "Jupiter"],       correctIndex: 3, difficulty: "hard" },
            { question: "What's special about Uranus compared to other planets?", options: ["It has rings", "It spins on its side", "It has the most moons", "It's closest to the Sun"], correctIndex: 1, difficulty: "hard" },
            { question: "Which planet is known for having the fastest winds?", options: ["Mars", "Jupiter", "Uranus", "Neptune"],     correctIndex: 3, difficulty: "hard" },
          ],
        },
      },
      {
        id: "ss-sorter",
        conceptId: "Planet Order",
        title: "Planet Sorter Challenge",
        objective: "Prove you know the order by dragging all 8 planets to their correct orbits",
        diagram: {
          title: "Put the Planets in Order!",
          layout: "sorter",
          nodes: [],
        },
        // No quiz — completing the sorter IS the success event
      },
    ],
  },

  // ── Algebra ────────────────────────────────────────────────────────────────
  {
    id: "algebra",
    label: "Solving Simple Equations",
    description: "Learn what equations are and how to solve them",
    concepts: ["Solving Equations"],
    steps: [
      {
        id: "alg-intro",
        conceptId: "Solving Equations",
        title: "What is an Equation?",
        objective: "Understand that an equation is a balance — both sides must be equal",
        diagram: {
          title: "An Equation is a Balance",
          layout: "flow",
          nodes: [
            { id: "left",   label: "Left Side",    emoji: "⬅️", order: 1, sublabel: "One side of the equals sign — like x + 3" },
            { id: "equals", label: "= (Balance)",  emoji: "⚖️", order: 2, sublabel: "The equals sign means both sides weigh the same!" },
            { id: "right",  label: "Right Side",   emoji: "➡️", order: 3, sublabel: "The other side — like 7. So x + 3 = 7" },
          ],
        },
        quiz: {
          title: "Equation Check!",
          question: "In x + 3 = 7, what does the = sign mean?",
          options: ["Add these together", "Both sides are the same", "The answer is x", "Subtract 3"],
          correctIndex: 1,
          questionPool: [
            { question: "In x + 3 = 7, what does the = sign mean?",   options: ["Add these together", "Both sides are the same", "The answer is x", "Subtract 3"],   correctIndex: 1, difficulty: "easy" },
            { question: "What is the LEFT side of x + 5 = 12?",       options: ["12", "x + 5", "5", "The equals sign"],                                               correctIndex: 1, difficulty: "easy" },
            { question: "Which of these is a valid equation?",        options: ["x + 3", "= 7", "x + 3 = 7", "3 + 7"],                                               correctIndex: 2, difficulty: "easy" },
            { question: "If both sides of an equation must balance, what does x + 0 = 5 tell us?", options: ["x = 0", "x = 5", "x = 10", "We can't know"], correctIndex: 1, difficulty: "hard" },
          ],
        },
      },
      {
        id: "alg-solve",
        conceptId: "Solving Equations",
        title: "Solving Step by Step",
        objective: "Learn to find x by doing the same thing to both sides",
        diagram: {
          title: "Solving x + 3 = 7",
          layout: "flow",
          nodes: [
            { id: "start",  label: "Start: x + 3 = 7", emoji: "📝", order: 1, sublabel: "We need to find what x is — x is the mystery number" },
            { id: "undo",   label: "Undo the +3",       emoji: "➖", order: 2, sublabel: "Subtract 3 from BOTH sides to keep the balance" },
            { id: "result", label: "x = 4",             emoji: "🎉", order: 3, sublabel: "7 minus 3 is 4 — so x must equal 4!" },
            { id: "check",  label: "Check: 4 + 3 = 7 ✓", emoji: "✅", order: 4, sublabel: "Plug it back in — it works perfectly!" },
          ],
        },
        quiz: {
          title: "Solve It!",
          question: "Solve: x + 5 = 12. What is x?",
          options: ["5", "7", "12", "17"],
          correctIndex: 1,
          questionPool: [
            { question: "Solve: x + 5 = 12. What is x?",  options: ["5", "7", "12", "17"],  correctIndex: 1, difficulty: "easy" },
            { question: "Solve: x + 1 = 9. What is x?",   options: ["1", "10", "8", "9"],   correctIndex: 2, difficulty: "easy" },
            { question: "Solve: x + 6 = 14. What is x?",  options: ["6", "14", "20", "8"],  correctIndex: 3, difficulty: "easy" },
            { question: "Solve: x + 9 = 20. What is x?",  options: ["9", "29", "11", "20"], correctIndex: 2, difficulty: "hard" },
            { question: "Solve: x + 7 = 7. What is x?",   options: ["7", "14", "0", "1"],   correctIndex: 2, difficulty: "hard" },
          ],
        },
      },
      {
        id: "alg-mastery",
        conceptId: "Solving Equations",
        title: "Equation Master",
        objective: "Solve a slightly harder equation on your own",
        diagram: {
          title: "Solving 2x = 10",
          layout: "flow",
          nodes: [
            { id: "start",  label: "Start: 2x = 10", emoji: "📝", order: 1, sublabel: "2x means 2 times x — we need to undo the multiply" },
            { id: "undo",   label: "Undo the ×2",    emoji: "➗", order: 2, sublabel: "Divide BOTH sides by 2 to keep the balance" },
            { id: "result", label: "x = 5",          emoji: "🎉", order: 3, sublabel: "10 divided by 2 is 5 — x equals 5!" },
            { id: "check",  label: "Check: 2×5 = 10 ✓", emoji: "✅", order: 4, sublabel: "Plug it back in — perfect!" },
          ],
        },
        quiz: {
          title: "Final Challenge!",
          question: "Solve: 3x = 15. What is x?",
          options: ["3", "5", "12", "15"],
          correctIndex: 1,
          questionPool: [
            { question: "Solve: 3x = 15. What is x?",   options: ["3", "5", "12", "15"],  correctIndex: 1, difficulty: "easy" },
            { question: "Solve: 2x = 8. What is x?",    options: ["2", "8", "4", "16"],   correctIndex: 2, difficulty: "easy" },
            { question: "Solve: 4x = 20. What is x?",   options: ["4", "20", "16", "5"],  correctIndex: 3, difficulty: "hard" },
            { question: "Solve: 5x = 35. What is x?",   options: ["5", "7", "35", "30"],  correctIndex: 1, difficulty: "hard" },
            { question: "Solve: 6x = 42. What is x?",   options: ["6", "42", "7", "36"],  correctIndex: 2, difficulty: "hard" },
          ],
        },
      },
    ],
  },
];
