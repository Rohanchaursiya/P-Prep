import { useCallback, useState } from 'react'

/** Tracks which answers are open, by question id. */
export function useOpenAnswers() {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set())

  const open = useCallback((id: string) => setOpenIds((prev) => new Set(prev).add(id)), [])

  const toggle = useCallback((id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }, [])

  return {
    openIds,
    open,
    toggle,
    openAll: (ids: string[]) => setOpenIds(new Set(ids)),
    closeAll: () => setOpenIds(new Set()),
  }
}
