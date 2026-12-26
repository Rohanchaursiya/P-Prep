export const LEVELS = ['Basic', 'Intermediate', 'Advanced'] as const

export type Level = (typeof LEVELS)[number]

/** One question. Each file in src/data/<course>/ is an array of these. */
export interface Question {
  id: string
  course: string
  technology: string
  topic: string
  /** Null until content/ defines one. */
  subtopic: string | null
  level: Level
  /** Markdown */
  question: string
  /** Markdown: everything before the first code block. */
  answer: string
  /** Markdown: from the first code block of the note, or else from content/. */
  example: string | null
}

export interface Technology {
  id: string
  name: string
  topics: string[]
  questionCount: number
}

export interface Course {
  id: string
  name: string
  technologies: Technology[]
}

/** Shape of src/data/catalog.json. */
export interface Catalog {
  courses: Course[]
}

/** One row of src/data/search.json. */
export interface SearchEntry {
  /** Link that opens the question. */
  to: string
  technology: string
  subtopic: string
  question: string
}
