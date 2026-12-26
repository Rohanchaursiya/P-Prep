import type { Level, Question } from '../types/question'
import { questionKey } from './progress'

export interface QuestionFilters {
  level: Level | ''
  search: string
  /** Keys of known questions to leave out. */
  hidden: ReadonlySet<string> | null
}

export const NO_FILTERS: QuestionFilters = { level: '', search: '', hidden: null }

/** Empty values match everything. Search needs every word, in any order. */
export function filterQuestions(
  questions: Question[],
  { level, search, hidden }: QuestionFilters,
): Question[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  return questions.filter((question) => {
    if (level && question.level !== level) return false
    if (hidden?.has(questionKey(question))) return false
    if (words.length === 0) return true
    const text = `${question.subtopic ?? ''} ${question.question} ${question.answer} ${question.example ?? ''}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

export interface TopicGroup {
  /** Also the section's id in the page, so links can jump to it. */
  id: string
  topic: string
  questions: Question[]
}

/** Groups questions in the given topic order, leaving out empty topics. */
export function groupByTopic(topics: string[], questions: Question[]): TopicGroup[] {
  return topics
    .map((topic) => ({
      id: topic.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      topic,
      questions: questions.filter((question) => question.topic === topic),
    }))
    .filter((group) => group.questions.length > 0)
}
