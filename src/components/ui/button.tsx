import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost'
}

export function Button({
  className,
  variant = 'primary',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[0_1px_0_0_rgba(255,255,255,0.2)_inset,0_4px_14px_rgba(16,185,129,0.32)] hover:from-emerald-400 hover:to-emerald-500 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
    ghost:
      'border border-zinc-200 bg-white/80 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 active:scale-[0.98] dark:border-white/[0.08] dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-white',
  }

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-150 cursor-pointer',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}
