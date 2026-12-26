import { useCallback, useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useOpenAnswers } from '../../hooks/useOpenAnswers'
import { useQuestionFilters } from '../../hooks/useQuestionFilters'
import { groupByTopic } from '../../services/filterQuestions'
import { saveLastRead, useKnown } from '../../services/progress'
import type { Question } from '../../types/question'
import { Button } from '../common/Button'
import { Notice } from '../common/Notice'
import { FilterBar } from './FilterBar'
import styles from './QuestionBrowser.module.css'
import { TopicNav } from './TopicNav'
import { TopicSection } from './TopicSection'

interface QuestionBrowserProps {
  questions: Question[]
  topics: string[]
}

export function QuestionBrowser({ questions, topics }: QuestionBrowserProps) {
  const { pathname, hash } = useLocation()
  const known = useKnown()
  const { filters, visible, updateFilters, clearFilters } = useQuestionFilters(questions)
  const { openIds, open, toggle, openAll, closeAll } = useOpenAnswers()
  const groups = useMemo(() => groupByTopic(topics, visible), [topics, visible])
  const allOpen = visible.every((question) => openIds.has(question.id))

  // Questions load after the page, so links to a question or topic are followed here.
  useEffect(() => {
    const id = hash.slice(1)
    if (!id) return
    if (questions.some((question) => question.id === id)) open(id)
    document.getElementById(id)?.scrollIntoView()
  }, [hash, questions, open])

  const handleToggle = useCallback(
    (id: string) => {
      toggle(id)
      saveLastRead({
        to: `${pathname}#${id}`,
        label: `${questions[0].technology}, question ${id.split('-').pop()}`,
      })
    },
    [toggle, pathname, questions],
  )

  return (
    <div className={styles.columns}>
      <TopicNav groups={groups} />
      <div className={styles.content}>
        <FilterBar filters={filters} onChange={updateFilters} />
        <div className={styles.summary}>
          <p role="status">
            {visible.length} of {questions.length} questions
          </p>
          <div className={styles.actions}>
            {/* Hides what is known now; questions marked later stay until this is pressed again. */}
            <Button
              aria-pressed={filters.hidden !== null}
              onClick={() => updateFilters({ hidden: filters.hidden ? null : known })}
            >
              Hide known
            </Button>
            {visible.length > 0 && (
              <Button onClick={() => (allOpen ? closeAll() : openAll(visible.map((q) => q.id)))}>
                {allOpen ? 'Hide all answers' : 'Show all answers'}
              </Button>
            )}
          </div>
        </div>
        {visible.length > 0 ? (
          groups.map((group) => (
            <TopicSection key={group.id} group={group} openIds={openIds} onToggle={handleToggle} />
          ))
        ) : (
          <Notice title="No questions match">
            <p>Try fewer words, another level, or show the questions you know.</p>
            <Button onClick={clearFilters}>Clear filters</Button>
          </Notice>
        )}
      </div>
    </div>
  )
}
