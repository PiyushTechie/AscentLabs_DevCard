import NumberFlow from '@number-flow/react'
import {
  ArrowUpRight,
  Building2,
  Calendar,
  Link as LinkIcon,
  MapPin,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { sanitizeExternalUrl } from '../lib/utils'
import type { GitHubUser } from '../services/github'
import { SpotlightCard } from './ui/spotlight-card'

interface ProfileCardProps {
  user: GitHubUser
  totalStars: number
}

function RollingStatNumber({
  value,
  duration,
}: {
  value: number
  duration: number
}) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const id = requestAnimationFrame(() => setDisplay(value))
    return () => cancelAnimationFrame(id)
  }, [value])

  return (
    <NumberFlow
      value={display}
      format={{ notation: 'compact' }}
      trend={1}
      transformTiming={{ duration, easing: 'ease-out' }}
      spinTiming={{ duration, easing: 'ease-out' }}
      opacityTiming={{ duration: Math.round(duration * 0.55), easing: 'ease-out' }}
    />
  )
}

export function ProfileCard({ user, totalStars }: ProfileCardProps) {
  const joinedYear = new Date(user.created_at).getFullYear()
  const safeProfileUrl =
    sanitizeExternalUrl(user.html_url) ?? 'https://github.com'
  const safeBlogUrl = sanitizeExternalUrl(user.blog)

  const stats = [
    {
      label: 'Followers',
      value: user.followers,
      raw: user.followers.toLocaleString(),
      duration: 550,
    },
    {
      label: 'Following',
      value: user.following,
      raw: user.following.toLocaleString(),
      duration: 800,
    },
    {
      label: 'Public Repos',
      value: user.public_repos,
      raw: user.public_repos.toLocaleString(),
      duration: 1050,
    },
    {
      label: 'Recent Stars',
      value: totalStars,
      raw: totalStars.toLocaleString(),
      duration: 1300,
    },
  ]

  return (
    <SpotlightCard className="flex h-full flex-col justify-between overflow-hidden">
      <div className="p-4 pb-4 sm:p-6 sm:pb-5">

        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
            <img
              src={user.avatar_url}
              alt={`${user.login}'s GitHub avatar`}
              className="h-16 w-16 shrink-0 rounded-2xl border border-zinc-200 bg-white object-cover shadow-xs sm:h-20 sm:w-20 dark:border-white/10 dark:bg-zinc-900"
            />
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
                {user.name || user.login}
              </h2>
              <a
                href={safeProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600 transition-colors hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                @{user.login}
              </a>
            </div>
          </div>

          <div className="flex flex-wrap shrink-0 items-center gap-2">
            {Number.isFinite(joinedYear) && (
              <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-600 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-300">
                <Calendar className="h-3 w-3 text-zinc-400 dark:text-zinc-500" />
                Joined {joinedYear}
              </span>
            )}
            <a
              href={safeProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:text-emerald-600 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-200 dark:hover:text-emerald-300"
            >
              GitHub
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>

        {user.bio ? (
          <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            {user.bio}
          </p>
        ) : (
          <p className="mt-4 text-sm italic text-zinc-400 dark:text-zinc-500">
            No bio provided on GitHub.
          </p>
        )}

        {(user.company || user.location || user.blog) && (
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            {user.company && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 dark:border-white/[0.06] dark:bg-zinc-950/60">
                <Building2 className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                {user.company}
              </span>
            )}
            {user.location && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 dark:border-white/[0.06] dark:bg-zinc-950/60">
                <MapPin className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                {user.location}
              </span>
            )}
            {safeBlogUrl && user.blog && (
              <a
                href={safeBlogUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 text-zinc-700 transition-colors hover:text-emerald-600 dark:border-white/[0.06] dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:text-emerald-300"
              >
                <LinkIcon className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                <span className="max-w-[180px] truncate">{user.blog}</span>
              </a>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-px border-t border-zinc-200/80 bg-zinc-200/70 sm:grid-cols-4 dark:border-white/[0.08] dark:bg-white/[0.07]">
        {stats.map((stat) => (
          <div
            key={stat.label}
            title={stat.raw}
            className="bg-zinc-50/90 px-4 py-3 dark:bg-zinc-950/75"
          >
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {stat.label}
            </div>
            <div className="mt-0.5 text-base font-bold tabular-nums text-zinc-900 sm:text-lg dark:text-zinc-100">
              <RollingStatNumber value={stat.value} duration={stat.duration} />
            </div>
          </div>
        ))}
      </div>
    </SpotlightCard>
  )
}
