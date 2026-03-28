export interface DiagramBlueprint {
  title: string;
  /** "sorter" renders the interactive PlanetSorter drag-and-drop game */
  layout: "orbital" | "flow" | "list" | "grid" | "sorter";
  nodes: {
    id: string;
    label: string;
    emoji?: string;
    sublabel?: string;
    role?: string;
    distance?: number;
    order?: number;
  }[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  /** Used by BKT to select difficulty: low mastery → easy, high → hard */
  difficulty: "easy" | "hard";
}

export interface QuizBlueprint {
  title: string;
  /** Fallback question shown if no pool or BKT data available */
  question: string;
  options: string[];
  correctIndex: number;
  /** Pool of questions — server picks one based on BKT mastery each session */
  questionPool?: QuizQuestion[];
}

export interface LessonStep {
  id: string;
  conceptId: string;
  title: string;
  objective: string;
  diagram?: DiagramBlueprint;
  quiz?: QuizBlueprint;
}

export interface Topic {
  id: string;
  label: string;
  description: string;
  /** Ordered list of concept names tracked by BKT */
  concepts: string[];
  /** Ordered lesson roadmap — steps Iris follows */
  steps: LessonStep[];
}

export interface EventEntry {
  id: string;
  ts: string;
  type: "system" | "engage" | "bkt" | "tutor" | "warn";
  label: string;
  detail?: string;
}

export type MasteryMap = Record<string, number>;
