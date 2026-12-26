import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadSearchIndex, searchEntries } from '../../services/search'
import type { SearchEntry } from '../../types/question'
import styles from './QuestionSearch.module.css'

const MAX_RESULTS = 6

export function QuestionSearch() {
  const [text, setText] = useState('')
  const [entries, setEntries] = useState<SearchEntry[] | null>(null)
  const [failed, setFailed] = useState(false)
  const applied = useDeferredValue(text)
  const results = useMemo(() => searchEntries(entries ?? [], applied), [entries, applied])

  // The index is downloaded only when someone starts to search.
  const load = () => {
    if (entries) return
    setFailed(false)
    loadSearchIndex().then(setEntries, () => setFailed(true))
  }

  const status = () => {
    if (failed) return 'Search could not be loaded. Check your connection and type again.'
    if (!entries) return 'Loading…'
    if (results.length === 0) return 'No questions match. Try fewer words.'
    if (results.length > MAX_RESULTS) return `First ${MAX_RESULTS} of ${results.length} questions`
    return results.length === 1 ? '1 question' : `${results.length} questions`
  }

  return (
    <search className={styles.search}>
      <input
        type="search"
        className={styles.input}
        aria-label="Search all questions"
        placeholder="Search all questions"
        value={text}
        onFocus={load}
        onChange={(event) => {
          setText(event.target.value)
          load()
        }}
      />
      {text.trim() && (
        <div className={styles.results}>
          <p role="status" className={styles.status}>
            {status()}
          </p>
          <ul className={styles.list}>
            {results.slice(0, MAX_RESULTS).map((entry) => (
              <li key={entry.to}>
                <Link to={entry.to} className={styles.result}>
                  <span className={styles.question}>{entry.question.replaceAll('`', '')}</span>
                  <span className={styles.source}>
                    {entry.technology}, {entry.subtopic}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </search>
  )
}
