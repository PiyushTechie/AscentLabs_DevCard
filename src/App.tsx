import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BlurText } from './components/BlurText'
import { ContributionGraph } from './components/ContributionGraph'
import { DevCardSkeleton } from './components/DevCardSkeleton'
import { ErrorState } from './components/ErrorState'
import { LanguageChart } from './components/LanguageChart'
import { Navbar, type ThemeMode } from './components/Navbar'
import { ProfileCard } from './components/ProfileCard'
import { RepoList } from './components/RepoList'
import { SearchBar } from './components/SearchBar'
import { fetchDevCardData, type DevCardData } from './services/github'

export function App() {
  const [data, setData] = useState<DevCardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [lastQuery, setLastQuery] = useState('octocat')
  const [theme, setTheme] = useState<ThemeMode>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('devcard-theme', theme)
    } catch {

    }
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const handleSearch = useCallback(async (username: string) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLastQuery(username)
    setIsLoading(true)
    setError(null)

    try {
      const result = await fetchDevCardData(username, controller.signal)
      setData(result)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return
      }
      setData(null)
      setError(err)
    } finally {
      if (abortRef.current === controller) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    abortRef.current = controller

    fetchDevCardData('octocat', controller.signal)
      .then((result) => {
        setData(result)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return
        }
        setData(null)
        setError(err)
      })
      .finally(() => {
        if (abortRef.current === controller) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [])

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-zinc-50 bg-grid-zinc dark:bg-zinc-950">
      <Navbar theme={theme} onToggleTheme={toggleTheme} />

      <main className="relative mx-auto flex max-w-6xl flex-col gap-6 px-3.5 py-7 sm:gap-8 sm:px-6 sm:py-10 lg:py-12">

        <header className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50">
            <BlurText
              text="DevCard"
              effect="blur"
              animateBy="letters"
              direction="top"
              staggerFrom="start"
              trigger="view"
              delay={90}
              stepDuration={0.35}
              blur={10}
              distance={50}
            />
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
            Enter any GitHub username to inspect their developer profile, top
            starred repositories, and language breakdown in real time.
          </p>

          <div className="mt-7 w-full">
            <SearchBar
              onSearch={handleSearch}
              isLoading={isLoading}
              initialValue="octocat"
            />
          </div>
        </header>

        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <DevCardSkeleton />
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <ErrorState
                error={error}
                onRetry={() => void handleSearch(lastQuery)}
              />
            </motion.div>
          ) : data ? (
            <motion.div
              key={data.user.login}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <ProfileCard user={data.user} totalStars={data.totalStars} />
                </div>
                <div className="lg:col-span-5">
                  <LanguageChart
                    languages={data.languages}
                    analyzedRepoCount={data.analyzedRepoCount}
                  />
                </div>
              </div>

              {data.contributions && (
                <ContributionGraph
                  username={data.user.login}
                  createdAt={data.user.created_at}
                  initialContributions={data.contributions}
                />
              )}

              <RepoList repos={data.topRepos} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </main>
    </div>
  )
}

export default App
