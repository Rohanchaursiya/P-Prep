import { countKnown, useKnown } from '../../services/progress'
import type { Course, Technology } from '../../types/question'
import { ProgressBar } from '../common/ProgressBar'
import styles from './TechnologyProgress.module.css'

export function TechnologyProgress({ course, tech }: { course: Course; tech: Technology }) {
  const count = countKnown(useKnown(), course, tech)

  return (
    <div className={styles.progress}>
      <p>
        <strong className={styles.count}>{count}</strong> of {tech.questionCount} known
      </p>
      <ProgressBar value={count} max={tech.questionCount} />
    </div>
  )
}
