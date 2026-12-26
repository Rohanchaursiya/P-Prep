import { Link } from 'react-router-dom'
import type { Course, Technology } from '../../types/question'
import styles from './NextTechnology.module.css'

export function NextTechnology({ course, tech }: { course: Course; tech: Technology }) {
  const { technologies } = course
  const next = technologies[(technologies.indexOf(tech) + 1) % technologies.length]
  if (next === tech) return null

  return (
    <Link to={`/${course.id}/${next.id}`} className={styles.next}>
      <span className={styles.inner}>
        <span>Next technology</span>
        <span className={styles.name}>{next.name} →</span>
      </span>
    </Link>
  )
}
