import type { Course, Question, Technology } from '../types/question'
import { createStored } from './storage'

const known = createStored<ReadonlySet<string>>(
  'p-prep:known',
  (saved) => new Set(Array.isArray(saved) ? saved.filter((key) => typeof key === 'string') : []),
)

export interface LastRead {
  to: string
  label: string
}

const lastRead = createStored<LastRead | null>('p-prep:last', (saved) => {
  const value = saved as LastRead | null
  return typeof value?.to === 'string' && typeof value.label === 'string' ? value : null
})

export const useKnown = known.use
export const useLastRead = lastRead.use
export const saveLastRead = (value: LastRead) => lastRead.set(value)

export function questionKey(question: Pick<Question, 'course' | 'id'>): string {
  return `${question.course}/${question.id}`
}

export function toggleKnown(key: string) {
  const next = new Set(known.get())
  if (!next.delete(key)) next.add(key)
  known.set(next, [...next])
}

export function countKnown(keys: ReadonlySet<string>, course: Course, tech: Technology): number {
  const prefix = questionKey({ course: course.name, id: tech.id })
  let count = 0
  for (const key of keys) if (key.slice(0, key.lastIndexOf('-')) === prefix) count++
  return Math.min(count, tech.questionCount)
}
