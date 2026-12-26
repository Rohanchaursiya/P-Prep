import { Link, NavLink } from 'react-router-dom'
import { catalog } from '../../services/questions'
import styles from './Header.module.css'

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.brand}>
          P-Prep
        </Link>
        <nav aria-label="Courses" className={styles.nav}>
          {catalog.courses.map((course) => (
            <NavLink key={course.id} to={`/${course.id}`} className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}>
              {course.name}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
