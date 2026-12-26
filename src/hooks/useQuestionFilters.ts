import { useDeferredValue, useMemo, useState } from 'react'
import { filterQuestions, NO_FILTERS, type QuestionFilters } from '../services/filterQuestions'
import type { Question } from '../types/question'

export function useQuestionFilters(questions: Question[]) {
  const [filters, setFilters] = useState<QuestionFilters>(NO_FILTERS)
  const applied = useDeferredValue(filters)
  const visible = useMemo(() => filterQuestions(questions, applied), [questions, applied])

  return {
    filters,
    visible,
    updateFilters: (change: Partial<QuestionFilters>) =>
      setFilters((prev) => ({ ...prev, ...change })),
    clearFilters: () => setFilters(NO_FILTERS),
  }
}
