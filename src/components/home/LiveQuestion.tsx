import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuestion } from '../../hooks/useLiveQuestion'
import { Button } from '../common/Button'
import { Markdown } from '../common/Markdown'
import styles from './LiveQuestion.module.css'

export function LiveQuestion() {
  const { live, next } = useLiveQuestion()
  const [revealedId, setRevealedId] = useState('')
  const question = live?.question
  const revealed = question !== undefined && question.id === revealedId

  return (
    <section className={styles.panel} aria-label="Try a question">
      {question && (
        <>
          <p className={styles.source}>
            {question.technology}, {question.level.toLowerCase()}
          </p>
          <div aria-live="polite" className={styles.body}>
            <h2 className={styles.question}>
              <Markdown inline>{question.question}</Markdown>
            </h2>
            {revealed ? (
              <div className={styles.answer}>
                <Markdown>{question.answer}</Markdown>
              </div>
            ) : (
              <p className={styles.prompt}>Say your answer out loud, then check it.</p>
            )}
          </div>
          <div className={styles.actions}>
            {/* One button for both steps, so keyboard focus stays in place. */}
            <Button variant="solid" onClick={() => (revealed ? next() : setRevealedId(question.id))}>
              {revealed ? 'Next question' : 'Show answer'}
            </Button>
            {revealed && <Link to={live.to}>See the example</Link>}
          </div>
        </>
      )}
    </section>
  )
}
