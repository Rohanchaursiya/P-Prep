import { Link } from 'react-router-dom'
import { countKnown, useKnown } from '../../services/progress'
import { countQuestions } from '../../services/questions'
import type { Course } from '../../types/question'
import styles from './CourseCard.module.css'

export function CourseCard({ course }: { course: Course }) {
  const known = useKnown()
  const { id, name, technologies } = course
  const isEmpty = technologies.length === 0
  const knownCount = technologies.reduce((sum, tech) => sum + countKnown(known, course, tech), 0)

  return (
    <article className={styles.card} data-empty={isEmpty}>
      <h2 className={styles.title}>{name}</h2>
      <p className={styles.count}>
        {isEmpty
          ? 'Coming soon'
          : `${countQuestions(technologies).toLocaleString('en')} questions` +
            (knownCount > 0 ? `, ${knownCount.toLocaleString('en')} known` : '')}
      </p>
      {!isEmpty && (
        <ul className={styles.technologies}>
          {technologies.map((tech) => (
            <li key={tech.id}>
              <Link to={`/${id}/${tech.id}`} className={styles.technology}>
                {tech.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {/* This link's click area covers the whole card. */}
      <Link to={`/${id}`} className={styles.browse}>
        Browse {name} <span aria-hidden="true">→</span>
      </Link>
    </article>
  )
}
