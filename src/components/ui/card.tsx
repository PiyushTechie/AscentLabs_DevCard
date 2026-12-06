import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export function Card({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-zinc-200/80 bg-white/95 shadow-[0_8px_30px_rgba(0,0,0,0.05)] dark:border-white/[0.08] dark:bg-zinc-900/90 dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)]',
        className,
      )}
      {...props}
    />
  )
}
