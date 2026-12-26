import { Link } from 'react-router-dom'
import { countKnown, useKnown } from '../../services/progress'
import type { Course } from '../../types/question'
import { ProgressBar } from '../common/ProgressBar'
import styles from './TechnologyList.module.css'

export function TechnologyList({ course }: { course: Course }) {
  const known = useKnown()

  return (
    <ul className={styles.list}>
      {course.technologies.map((tech) => {
        const knownCount = countKnown(known, course, tech)
        return (
          <li key={tech.id}>
            <Link to={`/${course.id}/${tech.id}`} className={styles.row}>
              <h2 className={styles.name}>
                <span>{tech.name}</span>
              </h2>
              <span className={styles.topics}>{tech.topics.slice(0, 4).join(', ')} and more</span>
              <span className={styles.progress}>
                {knownCount > 0
                  ? `${knownCount} of ${tech.questionCount} known`
                  : `${tech.questionCount} questions`}
                <ProgressBar value={knownCount} max={tech.questionCount} />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
