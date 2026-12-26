import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import styles from './PageHeader.module.css'

interface PageHeaderProps {
  title: string
  description?: string
  back?: { to: string; label: string }
  /** Shown beside the title on wide screens. */
  children?: ReactNode
}

export function PageHeader({ title, description, back, children }: PageHeaderProps) {
  return (
    <div className={styles.band}>
      <div className={styles.inner}>
        <div className={styles.text}>
          {back && (
            <Link to={back.to} className={styles.back}>
              ← {back.label}
            </Link>
          )}
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {children && <div className={styles.aside}>{children}</div>}
      </div>
    </div>
  )
}
