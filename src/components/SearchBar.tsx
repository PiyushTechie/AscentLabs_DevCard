import { AnimatePresence, motion, type Variants } from 'framer-motion'
import { Loader2, Search, Send } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  searchGitHubUsers,
  type GitHubUserSuggestion,
} from '../services/github'

interface SearchBarProps {
  onSearch: (username: string) => void
  isLoading: boolean
  initialValue?: string
}

function useDebounce<T>(value: T, delay = 250): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      window.clearTimeout(timer)
    }
  }, [value, delay])

  return debouncedValue
}

const DEFAULT_USERS: GitHubUserSuggestion[] = [
  {
    id: 583231,
    login: 'octocat',
    avatar_url: 'https://avatars.githubusercontent.com/u/583231?v=4',
    type: 'User',
  },
  {
    id: 1024025,
    login: 'torvalds',
    avatar_url: 'https://avatars.githubusercontent.com/u/1024025?v=4',
    type: 'User',
  },
  {
    id: 810438,
    login: 'gaearon',
    avatar_url: 'https://avatars.githubusercontent.com/u/810438?v=4',
    type: 'User',
  },
  {
    id: 170270,
    login: 'sindresorhus',
    avatar_url: 'https://avatars.githubusercontent.com/u/170270?v=4',
    type: 'User',
  },
  {
    id: 124599,
    login: 'shadcn',
    avatar_url: 'https://avatars.githubusercontent.com/u/124599?v=4',
    type: 'User',
  },
]

const containerVariants: Variants = {
  hidden: { opacity: 0, height: 0 },
  show: {
    opacity: 1,
    height: 'auto',
    transition: {
      height: { duration: 0.35 },
      staggerChildren: 0.06,
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: {
      height: { duration: 0.25 },
      opacity: { duration: 0.18 },
    },
  },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25 },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.15 },
  },
}

export function SearchBar({
  onSearch,
  isLoading,
  initialValue = '',
}: SearchBarProps) {
  const [query, setQuery] = useState(initialValue)
  const [isFocused, setIsFocused] = useState(false)
  const [hasTyped, setHasTyped] = useState(false)
  const [suggestions, setSuggestions] = useState<GitHubUserSuggestion[]>([])
  const [isSearchingUsers, setIsSearchingUsers] = useState(false)
  const [highlightedIdx, setHighlightedIdx] = useState(-1)

  const debouncedQuery = useDebounce(query, 260)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    function handleGlobalKeyDown(e: globalThis.KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setIsFocused(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const clean = debouncedQuery.trim().replace(/^@/, '')
    if (!isFocused || !hasTyped || clean.length < 2) {
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    let cancelled = false

    Promise.resolve()
      .then(() => {
        if (!cancelled) setIsSearchingUsers(true)
        return searchGitHubUsers(clean, controller.signal)
      })
      .then((items) => {
        if (!cancelled) {
          setSuggestions(items)
          setHighlightedIdx(-1)
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (!cancelled) setSuggestions([])
      })
      .finally(() => {
        if (!cancelled && abortRef.current === controller) {
          setIsSearchingUsers(false)
        }
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [debouncedQuery, isFocused, hasTyped])

  const cleanQuery = query.trim().replace(/^@/, '')
  const activeActions =
    hasTyped && cleanQuery.length >= 2 ? suggestions : DEFAULT_USERS

  function handleInputChange(e: ChangeEvent<HTMLInputElement>) {
    const val = e.target.value
    setQuery(val)
    setHasTyped(true)
    if (val.trim().replace(/^@/, '').length < 2) {
      abortRef.current?.abort()
      setSuggestions([])
      setIsSearchingUsers(false)
    }
  }

  function selectUser(username: string) {
    setQuery(username)
    setHasTyped(false)
    setIsFocused(false)
    setHighlightedIdx(-1)
    onSearch(username)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (highlightedIdx >= 0 && activeActions[highlightedIdx]) {
      selectUser(activeActions[highlightedIdx].login)
      return
    }
    setIsFocused(false)
    setHasTyped(false)
    onSearch(query)
  }

  function handleInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!isFocused || activeActions.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIdx((prev) => (prev + 1) % activeActions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIdx((prev) =>
        prev <= 0 ? activeActions.length - 1 : prev - 1,
      )
    } else if (e.key === 'Escape') {
      setIsFocused(false)
      inputRef.current?.blur()
    }
  }

  return (
    <div ref={wrapperRef} className="relative mx-auto w-full max-w-2xl text-left">
      <form onSubmit={handleSubmit}>
        <label
          htmlFor="github-username-search"
          className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400"
        >
          Search GitHub Developers
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            id="github-username-search"
            type="text"
            placeholder="Type a GitHub username..."
            value={query}
            onChange={handleInputChange}
            onFocus={() => setIsFocused(true)}
            onKeyDown={handleInputKeyDown}
            autoComplete="off"
            spellCheck={false}
            className="h-11 w-full rounded-xl border border-zinc-200 bg-white/95 pl-3.5 pr-11 text-sm text-zinc-900 shadow-xs transition-colors placeholder:text-zinc-400 focus:border-emerald-500/60 focus:outline-none sm:h-13 sm:pl-4 sm:pr-12 sm:text-base dark:border-white/[0.1] dark:bg-zinc-900/90 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-500/50"
          />

          <button
            type="submit"
            disabled={isLoading}
            aria-label={query.length > 0 ? 'Search username' : 'Search'}
            className="absolute right-4 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center text-zinc-400 transition-colors hover:text-zinc-700 cursor-pointer dark:text-zinc-500 dark:hover:text-zinc-200"
          >
            {isLoading || isSearchingUsers ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-500 dark:text-emerald-400" />
            ) : (
              <AnimatePresence mode="popLayout" initial={false}>
                {query.length > 0 ? (
                  <motion.div
                    key="send"
                    initial={{ y: -14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 14, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Send className="h-4 w-4" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="search"
                    initial={{ y: -14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 14, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Search className="h-4 w-4" />
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </button>
        </div>
      </form>

      <AnimatePresence>
        {isFocused && (
          <motion.div
            className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-950"
            variants={containerVariants}
            initial="hidden"
            animate="show"
            exit="exit"
          >
            <motion.ul className="max-h-64 overflow-y-auto p-1">
              {activeActions.length > 0 ? (
                activeActions.map((action, idx) => {
                  const isHighlighted = highlightedIdx === idx
                  return (
                    <motion.li
                      key={action.id}
                      variants={itemVariants}
                      layout
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        selectUser(action.login)
                      }}
                      className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 transition-colors ${
                        isHighlighted
                          ? 'bg-zinc-100 dark:bg-zinc-900'
                          : 'hover:bg-zinc-100 dark:hover:bg-zinc-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={action.avatar_url}
                          alt=""
                          className="h-5 w-5 shrink-0 rounded-full border border-zinc-200 object-cover dark:border-zinc-800"
                        />
                        <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          @{action.login}
                        </span>
                        <span className="shrink-0 text-xs text-zinc-400">
                          {action.type}
                        </span>
                      </div>
                      <span className="ml-2 shrink-0 text-xs text-zinc-400">
                        Inspect
                      </span>
                    </motion.li>
                  )
                })
              ) : (
                <motion.li
                  variants={itemVariants}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    selectUser(cleanQuery)
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
                >
                  <span>
                    {isSearchingUsers
                      ? `Searching GitHub for "@${cleanQuery}"...`
                      : `Press Enter to search "@${cleanQuery}"`}
                  </span>
                </motion.li>
              )}
            </motion.ul>

            <div className="border-t border-zinc-100 px-3 py-2 dark:border-zinc-800">
              <div className="flex items-center justify-between text-[11px] text-zinc-500 sm:text-xs">
                <span className="hidden sm:inline">Press ⌘K to focus search</span>
                <span className="sm:hidden">Tap a developer to inspect</span>
                <span>ESC to cancel</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
