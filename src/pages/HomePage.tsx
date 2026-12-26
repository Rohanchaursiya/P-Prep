import { CourseCard } from '../components/courses/CourseCard'
import { Hero } from '../components/home/Hero'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { catalog, countQuestions } from '../services/questions'
import styles from './HomePage.module.css'

const total = countQuestions(catalog.courses.flatMap((course) => course.technologies))

export function HomePage() {
  useDocumentTitle()

  return (
    <>
      <Hero questionCount={total} />
      <div className={styles.courses}>
        {catalog.courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>
    </>
  )
}
