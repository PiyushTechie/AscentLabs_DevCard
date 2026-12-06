import { ArrowUpRight, BookMarked, FolderGit2, GitFork, Star } from 'lucide-react'
import { sanitizeExternalUrl } from '../lib/utils'
import { getLanguageColor, type GitHubRepo } from '../services/github'

interface RepoListProps {
  repos: GitHubRepo[]
}

function formatUpdatedDate(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  })
}

export function RepoList({ repos }: RepoListProps) {
  if (repos.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200/80 bg-white/90 p-8 text-center dark:border-white/[0.08] dark:bg-zinc-900/70">
        <FolderGit2 className="mx-auto h-7 w-7 text-zinc-400 dark:text-zinc-600" />
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
          This developer has no public repositories yet.
        </p>
      </div>
    )
  }

  return (
    <section aria-labelledby="top-repos-heading" className="space-y-3.5">
      <div className="flex items-baseline justify-between">
        <h3
          id="top-repos-heading"
          className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
        >
          Top Repositories
        </h3>
        <span className="text-xs text-zinc-500">
          {repos.length} repositories · sorted by stars
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {repos.map((repo) => {
          const langColor = repo.language
            ? getLanguageColor(repo.language)
            : '#a1a1aa'
          const updatedLabel = formatUpdatedDate(repo.updated_at)

          const safeRepoUrl =
            sanitizeExternalUrl(repo.html_url) ?? 'https://github.com'

          return (
            <a
              key={repo.id}
              href={safeRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full flex-col justify-between rounded-xl border border-zinc-200/80 bg-white/90 p-4 focus:outline-none sm:p-5 dark:border-white/[0.08] dark:bg-zinc-900/70"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <BookMarked className="h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
                    <h4 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {repo.name}
                    </h4>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
                </div>

                <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-[13px] leading-5 text-zinc-500 dark:text-zinc-400">
                  {repo.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
                <div className="flex items-center gap-3.5 tabular-nums">
                  {repo.language && (
                    <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: langColor }}
                      />
                      {repo.language}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5" />
                    {repo.stargazers_count.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="h-3.5 w-3.5" />
                    {repo.forks_count.toLocaleString()}
                  </span>
                </div>

                {updatedLabel && (
                  <span className="shrink-0 text-[11px] text-zinc-400 dark:text-zinc-500">
                    {updatedLabel}
                  </span>
                )}
              </div>
            </a>
          )
        })}
      </div>
    </section>
  )
}
