import { useEffect } from 'react'

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | P-Prep` : 'P-Prep'
  }, [title])
}
