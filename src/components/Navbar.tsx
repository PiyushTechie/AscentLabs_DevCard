import { motion } from 'framer-motion'
import { ExternalLink, Moon, Sun } from 'lucide-react'

export type ThemeMode = 'dark' | 'light'

interface NavbarProps {
  theme: ThemeMode
  onToggleTheme: () => void
}

export function Navbar({ theme, onToggleTheme }: NavbarProps) {
  const isDark = theme === 'dark'

  return (
    <nav
      aria-label="Primary navigation"
      className={`sticky top-0 z-50 border-b backdrop-blur-sm ${
        isDark
          ? 'border-white/[0.08] bg-zinc-950/95'
          : 'border-zinc-200/80 bg-white/95'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3.5 sm:h-18 sm:px-6">

        <a
          href="#"
          className="flex shrink-0 items-center focus:outline-none"
        >
          <img
            src="/logo.png"
            alt="DevCard"
            className="h-9 w-auto object-contain sm:h-12 md:h-14"
          />
        </a>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <a
            href="https://docs.github.com/en/rest"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-zinc-50/80 px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors duration-200 hover:border-emerald-500/40 sm:px-3.5 sm:py-1.5 sm:text-xs dark:border-white/[0.08] dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:border-emerald-400/40"
          >
            <span className="relative block h-4 overflow-hidden leading-4">
              <span className="block transition-transform duration-200 ease-out group-hover:-translate-y-full">
                GitHub API
              </span>
              <span
                aria-hidden="true"
                className="block text-emerald-600 transition-transform duration-200 ease-out group-hover:-translate-y-full dark:text-emerald-400"
              >
                GitHub API
              </span>
            </span>
            <ExternalLink className="h-3 w-3 text-zinc-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-600 dark:text-zinc-500 dark:group-hover:text-emerald-400" />
          </a>

          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={onToggleTheme}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            className="relative grid h-9 w-[64px] grid-cols-2 items-center rounded-full border border-zinc-200 bg-zinc-100 p-[3px] transition-colors cursor-pointer focus:outline-none dark:border-white/[0.1] dark:bg-zinc-900"
          >

            <motion.span
              aria-hidden="true"
              animate={{ x: isDark ? 0 : 28 }}
              transition={{ type: 'spring', stiffness: 520, damping: 32 }}
              className="pointer-events-none absolute left-[3px] top-[3px] h-7 w-7 rounded-full bg-white shadow-sm dark:bg-zinc-800"
            />

            <span className="relative z-10 flex h-7 w-7 items-center justify-center">
              <Moon
                className={`h-3.5 w-3.5 transition-colors ${
                  isDark
                    ? 'text-white'
                    : 'text-zinc-400'
                }`}
              />
            </span>

            <span className="relative z-10 flex h-7 w-7 items-center justify-center">
              <Sun
                className={`h-3.5 w-3.5 transition-colors ${
                  !isDark
                    ? 'text-zinc-900'
                    : 'text-zinc-500'
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </nav>
  )
}
