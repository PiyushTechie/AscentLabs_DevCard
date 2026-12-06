import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  spotlightColor?: string
}

export function SpotlightCard({
  children,
  className,
  spotlightColor: _spotlightColor,
  ...props
}: SpotlightCardProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white/95 shadow-[0_8px_30px_rgba(0,0,0,0.05)] dark:border-white/[0.08] dark:bg-zinc-900/90 dark:shadow-none',
        className,
      )}
      {...props}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}
