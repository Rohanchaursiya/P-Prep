import { useSyncExternalStore } from 'react'

/** A value kept in this browser and shared by every component that uses it. */
export function createStored<T>(key: string, read: (saved: unknown) => T) {
  const listeners = new Set<() => void>()

  const load = (): T => {
    try {
      return read(JSON.parse(localStorage.getItem(key) ?? 'null'))
    } catch {
      return read(null)
    }
  }
  let value = load()

  const notify = () => listeners.forEach((listener) => listener())
  // Keeps other open tabs up to date.
  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return
    value = load()
    notify()
  })

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  return {
    get: () => value,
    set(next: T, saved: unknown = next) {
      value = next
      try {
        localStorage.setItem(key, JSON.stringify(saved))
      } catch {
        // Storage is blocked or full: the value still lasts until the page closes.
      }
      notify()
    },
    use: () => useSyncExternalStore(subscribe, () => value),
  }
}
