import { useCallback, useEffect, useState } from 'react'
import { catalog, loadQuestions } from '../services/questions'
import type { Question } from '../types/question'

const MAX_ANSWER_LENGTH = 320

const pick = <T,>(items: T[]): T | undefined => items[Math.floor(Math.random() * items.length)]

export interface LiveQuestion {
  question: Question
  to: string
}

async function pickQuestion(): Promise<LiveQuestion | null> {
  const course = pick(catalog.courses.filter((item) => item.technologies.length > 0))
  const tech = course && pick(course.technologies)
  if (!tech) return null
  const questions = await loadQuestions(course.id, tech.id)
  // Short text answers only, so the panel keeps its size.
  const question = pick(
    questions.filter((q) => q.answer.length <= MAX_ANSWER_LENGTH && !/^(\||```)/m.test(q.answer)),
  )
  return question ? { question, to: `/${course.id}/${tech.id}#${question.id}` } : null
}

/** A random question with a short answer, and a way to get another. */
export function useLiveQuestion() {
  const [live, setLive] = useState<LiveQuestion | null>(null)

  const next = useCallback(() => {
    pickQuestion().then(
      (picked) => picked && setLive(picked),
      () => {}, // Offline: keep the current question.
    )
  }, [])

  useEffect(next, [next])

  return { live, next }
}
