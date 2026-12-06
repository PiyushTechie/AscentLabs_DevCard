import { AlertTriangle, Clock, RefreshCw, UserX, WifiOff } from 'lucide-react'
import { GitHubApiError } from '../services/github'
import { Button } from './ui/button'
import { Card } from './ui/card'

interface ErrorStateProps {
  error: unknown
  onRetry?: () => void
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const apiError = error instanceof GitHubApiError ? error : null

  let Icon = AlertTriangle
  let title = 'Something went wrong'
  let message =
    error instanceof Error
      ? error.message
      : 'An unexpected error occurred while contacting GitHub.'
  let accentClass =
    'border-rose-500/25 bg-rose-500/5 text-rose-700 dark:text-rose-300'
  let iconBg = 'bg-rose-500/15 text-rose-600 dark:text-rose-400'

  if (apiError?.code === 'NOT_FOUND') {
    Icon = UserX
    title = 'Developer not found'
    message = apiError.message
    accentClass =
      'border-amber-500/30 bg-amber-500/5 text-amber-800 dark:border-amber-500/25 dark:text-amber-200'
    iconBg = 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
  } else if (apiError?.code === 'RATE_LIMITED') {
    Icon = Clock
    title = 'GitHub API rate limit reached'
    message = apiError.message
    accentClass =
      'border-orange-500/30 bg-orange-500/5 text-orange-800 dark:border-orange-500/25 dark:text-orange-200'
    iconBg = 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
  } else if (apiError?.code === 'NETWORK_ERROR') {
    Icon = WifiOff
    title = 'Network connection issue'
    message = apiError.message
  }

  return (
    <Card
      role="alert"
      className={`mx-auto max-w-xl p-6 text-center ${accentClass}`}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-200 bg-white dark:border-white/[0.08] dark:bg-zinc-900/80">
        <div className={`rounded-xl p-2 ${iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <h2 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        {title}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        {message}
      </p>
      {onRetry && apiError?.code !== 'NOT_FOUND' && (
        <div className="mt-5">
          <Button variant="ghost" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </Button>
        </div>
      )}
    </Card>
  )
}
