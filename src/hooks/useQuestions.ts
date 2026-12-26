import { useEffect, useState } from 'react'
import { loadQuestions } from '../services/questions'
import type { Question } from '../types/question'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; questions: Question[] }

/** Loads once per mount. Give the component a key to load another technology. */
export function useQuestions(courseId: string, techId: string): State {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let active = true
    loadQuestions(courseId, techId).then(
      (questions) => active && setState({ status: 'ready', questions }),
      () => active && setState({ status: 'error' }),
    )
    return () => {
      active = false
    }
  }, [courseId, techId])

  return state
}
