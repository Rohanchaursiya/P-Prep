import { memo } from 'react'
import { questionKey, toggleKnown } from '../../services/progress'
import type { Question } from '../../types/question'
import { Markdown } from '../common/Markdown'
import styles from './QuestionItem.module.css'

interface QuestionItemProps {
  question: Question
  open: boolean
  known: boolean
  onToggle: (id: string) => void
}

// Memoised so opening one answer does not redraw the whole list.
export const QuestionItem = memo(function QuestionItem({
  question,
  open,
  known,
  onToggle,
}: QuestionItemProps) {
  const { id, level, subtopic, answer, example } = question
  const number = id.split('-').pop()
  const answerId = `answer-${id}`

  return (
    <li id={id} className={styles.item} data-open={open} data-known={known}>
      <div className={styles.row}>
        <h3 className={styles.heading}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-controls={open ? answerId : undefined}
            onClick={() => onToggle(id)}
          >
            <span className={styles.number}>{number}</span>
            <span>
              <span className={styles.text}>
                <Markdown inline>{question.question}</Markdown>
              </span>
              <span className={styles.meta}>
                <span className={styles.level} data-level={level}>
                  {level}
                </span>
                {subtopic && <span>{subtopic}</span>}
              </span>
            </span>
          </button>
        </h3>
        <button
          type="button"
          className={styles.known}
          aria-pressed={known}
          aria-label={`Question ${number} known`}
          title={known ? 'Marked as known' : 'Mark as known'}
          onClick={() => toggleKnown(questionKey(question))}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12.5l4 4 8-9" />
          </svg>
        </button>
      </div>
      {open && (
        <div id={answerId} className={styles.answer}>
          <Markdown>{answer}</Markdown>
          {example && (
            <div className={styles.example}>
              <p className={styles.exampleLabel}>Example</p>
              <Markdown>{example}</Markdown>
            </div>
          )}
        </div>
      )}
    </li>
  )
})
