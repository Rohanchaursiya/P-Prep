import type { ComponentProps } from 'react'
import styles from './Button.module.css'

interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'outline' | 'solid'
}

export function Button({ variant = 'outline', ...props }: ButtonProps) {
  return <button type="button" {...props} className={styles.button} data-variant={variant} />
}
