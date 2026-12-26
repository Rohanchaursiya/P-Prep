import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useActiveSection } from '../../hooks/useActiveSection'
import type { TopicGroup } from '../../services/filterQuestions'
import styles from './TopicNav.module.css'

export function TopicNav({ groups }: { groups: TopicGroup[] }) {
  const activeId = useActiveSection(groups.map((group) => group.id))
  const nav = useRef<HTMLElement>(null)

  // Keeps the current topic in view inside the menu, without moving the page.
  useEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>('[aria-current]')
    if (!nav.current || !link) return
    nav.current.scrollLeft = link.offsetLeft - 16
    nav.current.scrollTop = link.offsetTop - nav.current.clientHeight / 2
  }, [activeId])

  return (
    <nav ref={nav} className={styles.nav} aria-label="Topics">
      {groups.map((group) => (
        <Link
          key={group.id}
          to={{ hash: group.id }}
          replace
          className={styles.link}
          aria-current={group.id === activeId ? 'location' : undefined}
        >
          <span>{group.topic}</span>
          <span className={styles.count}>{group.questions.length}</span>
        </Link>
      ))}
    </nav>
  )
}
