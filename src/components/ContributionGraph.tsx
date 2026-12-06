import NumberFlow from '@number-flow/react'
import { motion, useInView } from 'framer-motion'
import { Box, LayoutGrid, Loader2, Play } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  fetchContributionsByYear,
  type ContributionData,
  type ContributionDay,
} from '../services/github'
import { SpotlightCard } from './ui/spotlight-card'

interface ContributionGraphProps {
  username: string
  createdAt: string
  initialContributions: ContributionData
}

type ViewMode = '3d' | '2d'

const CURRENT_YEAR = new Date().getFullYear()

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-zinc-200/80 dark:bg-zinc-800/80',
  1: 'bg-emerald-200 dark:bg-emerald-950/90',
  2: 'bg-emerald-400 dark:bg-emerald-700',
  3: 'bg-emerald-500 dark:bg-emerald-500',
  4: 'bg-emerald-700 dark:bg-emerald-400',
}

function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

function formatFullDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatRange(start: string | null, end: string | null): string {
  if (!start || !end) return '—'
  if (start === end) return formatFullDate(start)
  return `${formatShortDate(start)} – ${formatShortDate(end)}`
}

function AnimatedNumber({
  value,
  active,
  triggerKey,
  duration = 900,
}: {
  value: number
  active: boolean
  triggerKey: number
  duration?: number
}) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!active) return
    const resetId = requestAnimationFrame(() => {
      setDisplay(0)
      requestAnimationFrame(() => setDisplay(value))
    })
    return () => cancelAnimationFrame(resetId)
  }, [value, active, triggerKey])

  return (
    <NumberFlow
      value={display}
      trend={1}
      transformTiming={{ duration, easing: 'ease-out' }}
      spinTiming={{ duration, easing: 'ease-out' }}
      opacityTiming={{ duration: Math.round(duration * 0.55), easing: 'ease-out' }}
    />
  )
}

export function ContributionGraph({
  username,
  createdAt,
  initialContributions,
}: ContributionGraphProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('3d')
  const [selectedYear, setSelectedYear] = useState<'last' | number>('last')
  const [contributions, setContributions] =
    useState<ContributionData>(initialContributions)
  const [isLoadingYear, setIsLoadingYear] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [animationKey, setAnimationKey] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const yearAbortRef = useRef<AbortController | null>(null)
  const isInView = useInView(containerRef, { once: true, amount: 0.15 })

  const availableYears = useMemo(() => {
    const joinedYear = Math.min(
      CURRENT_YEAR,
      Math.max(2008, new Date(createdAt).getFullYear() || CURRENT_YEAR),
    )
    const years: Array<'last' | number> = ['last']
    for (let y = CURRENT_YEAR; y >= joinedYear; y -= 1) {
      years.push(y)
    }
    return years
  }, [createdAt])

  useEffect(() => {
    return () => yearAbortRef.current?.abort()
  }, [])

  async function handleSelectYear(year: 'last' | number) {
    if (year === selectedYear && !isLoadingYear) return
    yearAbortRef.current?.abort()
    const controller = new AbortController()
    yearAbortRef.current = controller

    setSelectedYear(year)
    setSelectedIndex(null)
    setIsLoadingYear(true)

    try {
      const nextData = await fetchContributionsByYear(
        username,
        year,
        controller.signal,
      )
      if (nextData) {
        setContributions(nextData)
        setAnimationKey((k) => k + 1)
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return
      }
    } finally {
      if (yearAbortRef.current === controller) {
        setIsLoadingYear(false)
      }
    }
  }

  const { weeks, monthLabels, maxCount, positionByIndex } = useMemo(() => {
    const days = contributions.days
    if (days.length === 0) {
      return {
        weeks: [] as Array<
          Array<{ day: ContributionDay; index: number } | null>
        >,
        monthLabels: [] as Array<{ weekIndex: number; label: string }>,
        maxCount: 1,
        positionByIndex: new Map<
          number,
          { weekIndex: number; dayIndex: number }
        >(),
      }
    }

    const [y, m, d] = days[0].date.split('-').map(Number)
    const firstWeekday = new Date(y, m - 1, d).getDay()

    const padded: Array<{ day: ContributionDay; index: number } | null> = [
      ...Array.from({ length: firstWeekday }, () => null),
      ...days.map((day, index) => ({ day, index })),
    ]

    const groupedWeeks: Array<
      Array<{ day: ContributionDay; index: number } | null>
    > = []
    for (let i = 0; i < padded.length; i += 7) {
      const slice = padded.slice(i, i + 7)
      while (slice.length < 7) slice.push(null)
      groupedWeeks.push(slice)
    }

    const posMap = new Map<number, { weekIndex: number; dayIndex: number }>()
    groupedWeeks.forEach((week, weekIndex) => {
      week.forEach((cell, dayIndex) => {
        if (cell) {
          posMap.set(cell.index, { weekIndex, dayIndex })
        }
      })
    })

    const labels: Array<{ weekIndex: number; label: string }> = []
    let lastMonth = -1
    groupedWeeks.forEach((week, weekIndex) => {
      const firstReal = week.find((cell) => cell !== null)
      if (!firstReal) return
      const [, monthNum] = firstReal.day.date.split('-').map(Number)
      if (monthNum !== lastMonth) {
        const monthName = new Date(2026, monthNum - 1, 1).toLocaleDateString(
          'en-US',
          { month: 'short' },
        )
        labels.push({ weekIndex, label: monthName })
        lastMonth = monthNum
      }
    })

    const peak = days.reduce((mCount, item) => Math.max(mCount, item.count), 1)
    return {
      weeks: groupedWeeks,
      monthLabels: labels,
      maxCount: peak,
      positionByIndex: posMap,
    }
  }, [contributions.days])

  const activeDay =
    selectedIndex !== null ? contributions.days[selectedIndex] ?? null : null

  function handleGridKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (contributions.days.length === 0) return
    const current = selectedIndex ?? contributions.days.length - 1
    let next = current

    if (e.key === 'ArrowRight')
      next = Math.min(contributions.days.length - 1, current + 7)
    else if (e.key === 'ArrowLeft') next = Math.max(0, current - 7)
    else if (e.key === 'ArrowDown')
      next = Math.min(contributions.days.length - 1, current + 1)
    else if (e.key === 'ArrowUp') next = Math.max(0, current - 1)
    else return

    e.preventDefault()
    setSelectedIndex(next)
  }

  const halfW = 7.2
  const halfH = 3.8
  const originX = 76
  const originY = 58
  const svgWidth = Math.max(540, weeks.length * halfW + 135)
  const svgHeight = Math.max(290, weeks.length * halfH + 105)

  const activePos =
    selectedIndex !== null ? positionByIndex.get(selectedIndex) ?? null : null
  const active3DCoords =
    activeDay && activePos
      ? (() => {
          const isoX =
            originX + (activePos.weekIndex - activePos.dayIndex) * halfW
          const isoY =
            originY + (activePos.weekIndex + activePos.dayIndex) * halfH
          const barHeight =
            activeDay.count === 0
              ? 2.2
              : 5 + Math.round((activeDay.count / maxCount) * 44)
          return {
            leftPct: (isoX / svgWidth) * 100,
            topPct: ((isoY - barHeight) / svgHeight) * 100,
          }
        })()
      : null

  return (
    <div ref={containerRef}>
      <SpotlightCard className="p-4 sm:p-6">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-semibold text-zinc-900 sm:text-base dark:text-zinc-100">
              <span className="tabular-nums">
                <AnimatedNumber
                  value={contributions.total}
                  active={isInView}
                  triggerKey={animationKey}
                />
              </span>{' '}
              {selectedYear === 'last'
                ? 'contributions in the last year'
                : `contributions in ${selectedYear}`}
            </h3>
            {isLoadingYear && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500 dark:text-emerald-400" />
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAnimationKey((k) => k + 1)}
              title="Replay contribution animation"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer dark:border-white/[0.08] dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <Play className="h-3 w-3" />
              <span className="hidden sm:inline">Replay</span>
            </button>

            <div
              role="group"
              aria-label="Contribution view mode"
              className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100/80 p-0.5 dark:border-white/[0.08] dark:bg-zinc-950/70"
            >
              <button
                type="button"
                onClick={() => {
                  setViewMode('2d')
                  setAnimationKey((k) => k + 1)
                }}
                aria-label="2D grid view"
                title="2D Grid View"
                className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                  viewMode === '2d'
                    ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('3d')
                  setAnimationKey((k) => k + 1)
                }}
                aria-label="3D skyline view"
                title="3D Skyline View"
                className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Contribution year"
          className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {availableYears.map((year) => {
            const isActive = selectedYear === year
            return (
              <button
                key={year}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => void handleSelectYear(year)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500'
                    : 'border border-zinc-200/80 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-zinc-950/60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
              >
                {year === 'last' ? 'Last year' : year}
              </button>
            )
          })}
        </div>

        {viewMode === '3d' ? (
          <div className="mt-4 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">

            <div className="overflow-x-auto pt-4 lg:col-span-9">
              <div
                tabIndex={0}
                onKeyDown={handleGridKeyDown}
                onMouseLeave={() => setSelectedIndex(null)}
                aria-label="3D GitHub contribution skyline. Use arrow keys to explore."
                className="relative min-w-[520px] focus:outline-none"
              >
                {activeDay && active3DCoords && (
                  <div
                    style={{
                      left: `${active3DCoords.leftPct}%`,
                      top: `${active3DCoords.topPct}%`,
                    }}
                    className={`pointer-events-none absolute z-20 -translate-y-[calc(100%+8px)] whitespace-nowrap rounded-lg border border-zinc-200 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white shadow-lg dark:border-white/15 dark:bg-zinc-100 dark:text-zinc-950 ${
                      active3DCoords.leftPct < 18
                        ? 'translate-x-0'
                        : active3DCoords.leftPct > 82
                          ? '-translate-x-full'
                          : '-translate-x-1/2'
                    }`}
                  >
                    <span className="font-semibold tabular-nums">
                      {activeDay.count}{' '}
                      {activeDay.count === 1 ? 'contribution' : 'contributions'}
                    </span>{' '}
                    <span className="text-zinc-300 dark:text-zinc-600">
                      on {formatFullDate(activeDay.date)}
                    </span>
                  </div>
                )}
                <svg
                  key={`iso-${animationKey}`}
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="h-auto w-full select-none"
                >

                  {monthLabels.map((m) => {
                    const lx = originX + (m.weekIndex - 7.3) * halfW
                    const ly = originY + (m.weekIndex + 7.3) * halfH + 8
                    return (
                      <text
                        key={`${m.weekIndex}-${m.label}`}
                        x={lx}
                        y={ly}
                        textAnchor="end"
                        className="fill-zinc-400 text-[9px] font-medium dark:fill-zinc-500"
                      >
                        {m.label}
                      </text>
                    )
                  })}

                  {weeks.map((week, weekIndex) =>
                    week.map((cell, dayIndex) => {
                      if (!cell) return null
                      const isoX = originX + (weekIndex - dayIndex) * halfW
                      const isoY = originY + (weekIndex + dayIndex) * halfH
                      const barHeight =
                        cell.day.count === 0
                          ? 2.2
                          : 5 + Math.round((cell.day.count / maxCount) * 44)
                      const isSelected = selectedIndex === cell.index

                      const topPts = `${isoX},${isoY - barHeight} ${isoX + halfW},${isoY + halfH - barHeight} ${isoX},${isoY + 2 * halfH - barHeight} ${isoX - halfW},${isoY + halfH - barHeight}`
                      const leftPts = `${isoX - halfW},${isoY + halfH - barHeight} ${isoX},${isoY + 2 * halfH - barHeight} ${isoX},${isoY + 2 * halfH} ${isoX - halfW},${isoY + halfH}`
                      const rightPts = `${isoX},${isoY + 2 * halfH - barHeight} ${isoX + halfW},${isoY + halfH - barHeight} ${isoX + halfW},${isoY + halfH} ${isoX},${isoY + 2 * halfH}`

                      const lvl = cell.day.level
                      const strokeColor = isSelected
                        ? 'var(--iso-stroke-selected)'
                        : 'var(--iso-stroke)'

                      return (
                        <motion.g
                          key={cell.day.date}
                          initial={{ opacity: 0, y: 20 }}
                          animate={
                            isInView
                              ? { opacity: 1, y: 0 }
                              : { opacity: 0, y: 20 }
                          }
                          transition={{
                            duration: 0.42,
                            delay: weekIndex * 0.015 + dayIndex * 0.014,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          onMouseEnter={() => setSelectedIndex(cell.index)}
                          onClick={() => setSelectedIndex(cell.index)}
                          className="cursor-pointer"
                        >
                          <polygon
                            points={leftPts}
                            fill={`var(--iso-${lvl}-left)`}
                            stroke={strokeColor}
                            strokeWidth={isSelected ? 1 : 0.35}
                          />
                          <polygon
                            points={rightPts}
                            fill={`var(--iso-${lvl}-right)`}
                            stroke={strokeColor}
                            strokeWidth={isSelected ? 1 : 0.35}
                          />
                          <polygon
                            points={topPts}
                            fill={`var(--iso-${lvl}-top)`}
                            stroke={strokeColor}
                            strokeWidth={isSelected ? 1.1 : 0.35}
                          />
                        </motion.g>
                      )
                    }),
                  )}
                </svg>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-zinc-200/80 pt-4 sm:grid-cols-4 lg:col-span-3 lg:grid-cols-1 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0 dark:border-white/[0.08]">
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {selectedYear === 'last' ? '1 year total' : `${selectedYear} total`}
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    <AnimatedNumber
                      value={contributions.total}
                      active={isInView}
                      triggerKey={animationKey}
                      duration={650}
                    />
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    contributions
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  {formatRange(contributions.startDate, contributions.endDate)}
                </div>
              </div>

              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Busiest day
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    <AnimatedNumber
                      value={
                        contributions.busiestDay
                          ? contributions.busiestDay.count
                          : 0
                      }
                      active={isInView}
                      triggerKey={animationKey}
                      duration={850}
                    />
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    contributions
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  {contributions.busiestDay
                    ? formatFullDate(contributions.busiestDay.date)
                    : 'No activity'}
                </div>
              </div>

              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Longest streak
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    <AnimatedNumber
                      value={contributions.longestStreak.days}
                      active={isInView}
                      triggerKey={animationKey}
                      duration={1050}
                    />
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {contributions.longestStreak.days === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  {formatRange(
                    contributions.longestStreak.startDate,
                    contributions.longestStreak.endDate,
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Current streak
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    <AnimatedNumber
                      value={contributions.currentStreak.days}
                      active={isInView}
                      triggerKey={animationKey}
                      duration={1250}
                    />
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {contributions.currentStreak.days === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  {contributions.currentStreak.days > 0
                    ? formatRange(
                        contributions.currentStreak.startDate,
                        contributions.currentStreak.endDate,
                      )
                    : 'No active streak'}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>

            <div className="mt-5 overflow-x-auto pb-2">
              <div
                tabIndex={0}
                onKeyDown={handleGridKeyDown}
                aria-label="GitHub contribution heatmap. Use arrow keys to explore daily activity."
                className="inline-block min-w-full focus:outline-none"
              >
                <div className="mb-1.5 flex pl-8 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <div
                    className="grid gap-[3px]"
                    style={{
                      gridTemplateColumns: `repeat(${weeks.length}, minmax(11px, 1fr))`,
                    }}
                  >
                    {weeks.map((_, weekIdx) => {
                      const match = monthLabels.find(
                        (m) => m.weekIndex === weekIdx,
                      )
                      return (
                        <span
                          key={weekIdx}
                          className="w-[11px] whitespace-nowrap"
                        >
                          {match ? match.label : ''}
                        </span>
                      )
                    })}
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <div className="grid grid-rows-7 gap-[3px] pr-1 text-[10px] leading-[11px] text-zinc-400 dark:text-zinc-500">
                    <span className="h-[11px]" />
                    <span className="h-[11px]">Mon</span>
                    <span className="h-[11px]" />
                    <span className="h-[11px]">Wed</span>
                    <span className="h-[11px]" />
                    <span className="h-[11px]">Fri</span>
                    <span className="h-[11px]" />
                  </div>

                  <div
                    key={`grid-${animationKey}`}
                    onMouseLeave={() => setSelectedIndex(null)}
                    className="relative grid gap-[3px]"
                    style={{
                      gridTemplateColumns: `repeat(${weeks.length}, 11px)`,
                    }}
                  >
                    {activeDay && activePos && (
                      <div
                        style={{
                          left: `${activePos.weekIndex * 14 + 5.5}px`,
                          top: `${activePos.dayIndex * 14}px`,
                        }}
                        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[calc(100%+8px)] whitespace-nowrap rounded-lg border border-zinc-200 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white shadow-lg dark:border-white/15 dark:bg-zinc-100 dark:text-zinc-950"
                      >
                        <span className="font-semibold tabular-nums">
                          {activeDay.count}{' '}
                          {activeDay.count === 1
                            ? 'contribution'
                            : 'contributions'}
                        </span>{' '}
                        <span className="text-zinc-300 dark:text-zinc-600">
                          on {formatFullDate(activeDay.date)}
                        </span>
                      </div>
                    )}
                    {weeks.map((week, weekIndex) => (
                      <div
                        key={weekIndex}
                        className="grid grid-rows-7 gap-[3px]"
                      >
                        {week.map((cell, dayIndex) => {
                          if (!cell) {
                            return (
                              <div
                                key={`empty-${weekIndex}-${dayIndex}`}
                                className="h-[11px] w-[11px]"
                              />
                            )
                          }

                          const isSelected = selectedIndex === cell.index
                          return (
                            <motion.button
                              key={cell.day.date}
                              type="button"
                              initial={{ opacity: 0, scale: 0 }}
                              animate={
                                isInView
                                  ? { opacity: 1, scale: [0, 1.35, 1] }
                                  : { opacity: 0, scale: 0 }
                              }
                              whileHover={{ scale: 1.35 }}
                              transition={{
                                duration: 0.42,
                                delay: weekIndex * 0.022 + dayIndex * 0.02,
                                ease: 'easeOut',
                              }}
                              onMouseEnter={() => setSelectedIndex(cell.index)}
                              onFocus={() => setSelectedIndex(cell.index)}
                              onClick={() => setSelectedIndex(cell.index)}
                              aria-label={`${cell.day.count} contributions on ${formatFullDate(cell.day.date)}`}
                              className={`h-[11px] w-[11px] rounded-[2.5px] cursor-pointer focus:outline-none ${
                                LEVEL_CLASSES[cell.day.level]
                              } ${
                                isSelected
                                  ? 'ring-2 ring-emerald-500 ring-offset-1 ring-offset-white dark:ring-emerald-400 dark:ring-offset-zinc-900'
                                  : ''
                              }`}
                            />
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-zinc-200/80 pt-5 sm:grid-cols-4 dark:border-white/[0.08]">
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {selectedYear === 'last' ? '1 year total' : `${selectedYear} total`}
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    <AnimatedNumber
                      value={contributions.total}
                      active={isInView}
                      triggerKey={animationKey}
                    />
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    contributions
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  {formatRange(contributions.startDate, contributions.endDate)}
                </div>
              </div>

              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Busiest day
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    <AnimatedNumber
                      value={
                        contributions.busiestDay
                          ? contributions.busiestDay.count
                          : 0
                      }
                      active={isInView}
                      triggerKey={animationKey}
                    />
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    contributions
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  {contributions.busiestDay
                    ? formatFullDate(contributions.busiestDay.date)
                    : 'No activity'}
                </div>
              </div>

              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Longest streak
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    <AnimatedNumber
                      value={contributions.longestStreak.days}
                      active={isInView}
                      triggerKey={animationKey}
                      duration={1050}
                    />
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {contributions.longestStreak.days === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  {formatRange(
                    contributions.longestStreak.startDate,
                    contributions.longestStreak.endDate,
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Current streak
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    <AnimatedNumber
                      value={contributions.currentStreak.days}
                      active={isInView}
                      triggerKey={animationKey}
                      duration={1250}
                    />
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {contributions.currentStreak.days === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  {contributions.currentStreak.days > 0
                    ? formatRange(
                        contributions.currentStreak.startDate,
                        contributions.currentStreak.endDate,
                      )
                    : 'No active streak'}
                </div>
              </div>
            </div>
          </>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/60 pt-3 text-xs text-zinc-500 dark:border-white/[0.06] dark:text-zinc-400">
          <span>Hover a day for details · arrow keys to explore</span>

          <div className="flex items-center gap-1.5 text-[11px]">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={`h-[11px] w-[11px] rounded-[2.5px] ${LEVEL_CLASSES[lvl]}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </SpotlightCard>
    </div>
  )
}
