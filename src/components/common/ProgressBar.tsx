import styles from './ProgressBar.module.css'

interface ProgressBarProps {
  value: number
  max: number
}

/** Decorative: always show the same numbers as text beside it. */
export function ProgressBar({ value, max }: ProgressBarProps) {
  return (
    <span className={styles.track} aria-hidden="true">
      <span className={styles.fill} style={{ transform: `scaleX(${max ? value / max : 0})` }} />
    </span>
  )
}
