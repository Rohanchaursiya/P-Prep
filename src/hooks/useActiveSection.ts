import { useEffect, useState } from 'react'

/** Returns the id of the section currently being read near the top of the screen. */
export function useActiveSection(ids: string[]): string {
  const [activeId, setActiveId] = useState('')
  const key = ids.join(' ')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((entry) => entry.isIntersecting)
        if (entered) setActiveId(entered.target.id)
      },
      // Watches a thin band 25% of the way down the screen.
      { rootMargin: '-25% 0px -74% 0px' },
    )
    for (const id of key.split(' ')) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [key])

  return ids.includes(activeId) ? activeId : (ids[0] ?? '')
}
