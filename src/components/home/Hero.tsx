import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { useLastRead } from '../../services/progress'
import styles from './Hero.module.css'
import { QuestionSearch } from './QuestionSearch'

const LiveQuestion = lazy(() =>
  import('./LiveQuestion').then((module) => ({ default: module.LiveQuestion })),
)

interface HeroProps {
  questionCount: number
}

export function Hero({ questionCount }: HeroProps) {
  const lastRead = useLastRead()

  return (
    <div className={styles.hero}>
      <div className={styles.inner}>
        <div className={styles.pitch}>
          <h1 className={styles.title}>
            Know <span className={styles.slab}>the answer</span> before they ask
          </h1>
          <p className={styles.lead}>
            {questionCount.toLocaleString('en')} developer interview questions, each with a clear
            answer and an example.
          </p>
          <QuestionSearch />
          {lastRead && (
            <p>
              <Link to={lastRead.to} className={styles.continue}>
                Continue with {lastRead.label}
              </Link>
            </p>
          )}
        </div>
        <Suspense fallback={<div className={styles.placeholder} />}>
          <LiveQuestion />
        </Suspense>
      </div>
    </div>
  )
}
