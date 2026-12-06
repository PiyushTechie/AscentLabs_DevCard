import { Code2 } from 'lucide-react'
import { useState } from 'react'
import type { LanguageStat } from '../services/github'
import { SpotlightCard } from './ui/spotlight-card'

interface LanguageChartProps {
  languages: LanguageStat[]
  analyzedRepoCount: number
}

export function LanguageChart({
  languages,
  analyzedRepoCount,
}: LanguageChartProps) {
  const [activeLanguage, setActiveLanguage] = useState<string | null>(null)

  const topLanguages = languages.slice(0, 6)
  const otherLanguages = languages.slice(6)
  const otherCount = otherLanguages.reduce((sum, l) => sum + l.count, 0)
  const otherPct =
    Math.round(otherLanguages.reduce((sum, l) => sum + l.percentage, 0) * 10) /
    10

  const chartItems: LanguageStat[] =
    otherCount > 0
      ? [
          ...topLanguages,
          {
            language: 'Other',
            count: otherCount,
            percentage: otherPct,
            color: '#71717a',
          },
        ]
      : topLanguages

  const highlighted =
    chartItems.find((item) => item.language === activeLanguage) ??
    chartItems[0] ??
    null

  const radius = 44
  const circumference = 2 * Math.PI * radius
  const segments = chartItems.reduce<
    Array<{
      item: LanguageStat
      dashArray: string
      dashOffset: number
      nextPct: number
    }>
  >((acc, item) => {
    const startPct = acc.length > 0 ? acc[acc.length - 1].nextPct : 0
    const sliceLength = (item.percentage / 100) * circumference
    acc.push({
      item,
      dashArray: `${Math.max(sliceLength - 2, 1)} ${circumference}`,
      dashOffset: -(startPct / 100) * circumference,
      nextPct: startPct + item.percentage,
    })
    return acc
  }, [])

  return (
    <SpotlightCard className="flex h-full flex-col justify-between p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="rounded-lg border border-zinc-200 bg-zinc-100 p-1.5 text-emerald-600 dark:border-white/[0.08] dark:bg-zinc-950/80 dark:text-emerald-400">
            <Code2 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Language Breakdown
            </h3>
            <p className="text-xs text-zinc-500">
              Across {analyzedRepoCount} source{' '}
              {analyzedRepoCount === 1 ? 'repo' : 'repos'}
            </p>
          </div>
        </div>
      </div>

      {chartItems.length === 0 ? (
        <div className="my-auto py-8 text-center text-sm text-zinc-500">
          No primary language data available for this profile.
        </div>
      ) : (
        <>
          <div className="my-5 flex flex-col items-center gap-5 sm:flex-row">

            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 112 112"
                className="h-full w-full -rotate-90"
                aria-label="Language breakdown chart"
              >
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  className="stroke-zinc-200 dark:stroke-white/[0.06]"
                  strokeWidth="12"
                />
                {segments.map(({ item, dashArray, dashOffset }) => {
                  const isActive = highlighted?.language === item.language

                  return (
                    <circle
                      key={item.language}
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke={item.color}
                      strokeWidth={isActive ? 14 : 11}
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="butt"
                      className="cursor-pointer transition-all duration-200"
                      style={{
                        opacity: activeLanguage && !isActive ? 0.35 : 1,
                      }}
                      onMouseEnter={() => setActiveLanguage(item.language)}
                      onMouseLeave={() => setActiveLanguage(null)}
                    />
                  )
                })}
              </svg>
              {highlighted && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="max-w-[72px] truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    {highlighted.language}
                  </span>
                  <span className="text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {highlighted.percentage}%
                  </span>
                </div>
              )}
            </div>

            <ul className="w-full space-y-2">
              {chartItems.map((item) => {
                const isActive = activeLanguage === item.language
                return (
                  <li
                    key={item.language}
                    onMouseEnter={() => setActiveLanguage(item.language)}
                    onMouseLeave={() => setActiveLanguage(null)}
                    className={`flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors ${
                      isActive
                        ? 'bg-zinc-100 dark:bg-white/[0.06]'
                        : 'hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate text-zinc-700 dark:text-zinc-200">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate">{item.language}</span>
                    </span>
                    <span className="ml-2 shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400">
                      {item.percentage}%{' '}
                      <span className="text-zinc-400 dark:text-zinc-600">
                        ({item.count})
                      </span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="flex h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800/80">
            {chartItems.map((item) => (
              <div
                key={item.language}
                style={{
                  width: `${item.percentage}%`,
                  backgroundColor: item.color,
                }}
                title={`${item.language}: ${item.percentage}%`}
                className="h-full transition-opacity duration-200"
              />
            ))}
          </div>
        </>
      )}
    </SpotlightCard>
  )
}
