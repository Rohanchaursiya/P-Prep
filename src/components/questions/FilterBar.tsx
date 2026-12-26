import type { QuestionFilters } from '../../services/filterQuestions'
import { LEVELS } from '../../types/question'
import styles from './FilterBar.module.css'

interface FilterBarProps {
  filters: QuestionFilters
  onChange: (change: Partial<QuestionFilters>) => void
}

export function FilterBar({ filters, onChange }: FilterBarProps) {
  return (
    <search className={styles.bar}>
      <input
        type="search"
        className={styles.search}
        aria-label="Search questions and answers"
        placeholder="Search questions and answers"
        value={filters.search}
        onChange={(event) => onChange({ search: event.target.value })}
      />
      <div className={styles.levels} role="group" aria-label="Level">
        {(['', ...LEVELS] as const).map((level) => (
          <button
            key={level}
            type="button"
            className={styles.level}
            aria-pressed={filters.level === level}
            onClick={() => onChange({ level })}
          >
            {level || 'All'}
          </button>
        ))}
      </div>
    </search>
  )
}
