export interface GitHubUserSuggestion {
  id: number
  login: string
  avatar_url: string
  type: string
}

export interface GitHubUser {
  login: string
  name: string | null
  avatar_url: string
  html_url: string
  bio: string | null
  company: string | null
  location: string | null
  blog: string | null
  followers: number
  following: number
  public_repos: number
  created_at: string
}

export interface GitHubRepo {
  id: number
  name: string
  full_name: string
  html_url: string
  description: string | null
  stargazers_count: number
  forks_count: number
  language: string | null
  fork: boolean
  updated_at: string
  topics?: string[]
}

export interface LanguageStat {
  language: string
  count: number
  percentage: number
  color: string
}

export interface ContributionDay {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

export interface StreakInfo {
  days: number
  startDate: string | null
  endDate: string | null
}

export interface ContributionData {
  days: ContributionDay[]
  total: number
  startDate: string
  endDate: string
  busiestDay: { date: string; count: number } | null
  longestStreak: StreakInfo
  currentStreak: StreakInfo
}

export interface DevCardData {
  user: GitHubUser
  topRepos: GitHubRepo[]
  languages: LanguageStat[]
  totalStars: number
  analyzedRepoCount: number
  contributions: ContributionData | null
}

export type GitHubErrorCode =
  | 'INVALID_USERNAME'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'API_ERROR'

export class GitHubApiError extends Error {
  readonly code: GitHubErrorCode
  readonly status?: number
  readonly resetAt?: Date

  constructor(
    code: GitHubErrorCode,
    message: string,
    options?: { status?: number; resetAt?: Date },
  ) {
    super(message)
    this.name = 'GitHubApiError'
    this.code = code
    this.status = options?.status
    this.resetAt = options?.resetAt
  }
}

const GITHUB_API_BASE = 'https://api.github.com'
const GITHUB_USERNAME_REGEX = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

export function isValidGitHubUsername(username: string): boolean {
  return GITHUB_USERNAME_REGEX.test(username)
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572A5',
  Rust: '#dea584',
  Go: '#00ADD8',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Shell: '#89e051',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  Lua: '#000080',
  Zig: '#ec915c',
  Elixir: '#6e4a7e',
  Haskell: '#5e5086',
  Scala: '#c22d40',
  R: '#198CE7',
  JupyterNotebook: '#DA5B0B',
  'Jupyter Notebook': '#DA5B0B',
  Dockerfile: '#384d54',
}

export function getLanguageColor(language: string): string {
  return LANGUAGE_COLORS[language] ?? '#8b5cf6'
}

function parseRateLimitReset(headers: Headers): Date | undefined {
  const resetHeader = headers.get('X-RateLimit-Reset')
  if (!resetHeader) return undefined
  const seconds = Number(resetHeader)
  if (!Number.isFinite(seconds) || seconds <= 0) return undefined
  return new Date(seconds * 1000)
}

function buildRateLimitMessage(resetAt?: Date): string {
  if (!resetAt) {
    return 'GitHub API rate limit reached for unauthenticated requests. Please try again in a few minutes.'
  }
  const timeStr = resetAt.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  return `GitHub API rate limit reached (60 requests/hour). Rate limit resets around ${timeStr}.`
}

async function handleApiResponse<T>(
  response: Response,
  username: string,
): Promise<T> {
  if (response.ok) {
    return (await response.json()) as T
  }

  if (response.status === 404) {
    throw new GitHubApiError(
      'NOT_FOUND',
      `No GitHub user found matching "@${username}". Check the spelling and try again.`,
      { status: 404 },
    )
  }

  const remaining = response.headers.get('X-RateLimit-Remaining')
  if (
    response.status === 429 ||
    (response.status === 403 && remaining === '0') ||
    response.status === 403
  ) {
    const resetAt = parseRateLimitReset(response.headers)
    throw new GitHubApiError('RATE_LIMITED', buildRateLimitMessage(resetAt), {
      status: response.status,
      resetAt,
    })
  }

  throw new GitHubApiError(
    'API_ERROR',
    `GitHub API returned an unexpected error (HTTP ${response.status}). Please try again.`,
    { status: response.status },
  )
}

export function computeLanguageBreakdown(repos: GitHubRepo[]): {
  languages: LanguageStat[]
  analyzedRepoCount: number
} {
  const nonForks = repos.filter((repo) => !repo.fork)
  const sourceRepos = nonForks.length > 0 ? nonForks : repos

  const counts = new Map<string, number>()
  for (const repo of sourceRepos) {
    if (!repo.language) continue
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1)
  }

  const totalWithLanguage = Array.from(counts.values()).reduce(
    (sum, n) => sum + n,
    0,
  )

  if (totalWithLanguage === 0) {
    return { languages: [], analyzedRepoCount: sourceRepos.length }
  }

  const languages: LanguageStat[] = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([language, count]) => ({
      language,
      count,
      percentage: Math.round((count / totalWithLanguage) * 1000) / 10,
      color: getLanguageColor(language),
    }))

  return { languages, analyzedRepoCount: totalWithLanguage }
}

export function selectTopRepositories(
  repos: GitHubRepo[],
  limit = 6,
): GitHubRepo[] {
  const nonForks = repos.filter((repo) => !repo.fork)
  const pool = nonForks.length > 0 ? nonForks : repos

  return [...pool]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, limit)
}

export function computeContributionStats(
  rawDays: ContributionDay[],
): ContributionData | null {
  if (rawDays.length === 0) return null

  const days = [...rawDays].sort((a, b) => a.date.localeCompare(b.date))
  let total = 0
  let busiestDay: { date: string; count: number } | null = null

  let longestStreak: StreakInfo = { days: 0, startDate: null, endDate: null }
  let runDays = 0
  let runStart: string | null = null

  for (const day of days) {
    total += day.count

    if (!busiestDay || day.count > busiestDay.count) {
      busiestDay = { date: day.date, count: day.count }
    }

    if (day.count > 0) {
      if (runDays === 0) {
        runStart = day.date
      }
      runDays += 1
      if (runDays > longestStreak.days) {
        longestStreak = {
          days: runDays,
          startDate: runStart,
          endDate: day.date,
        }
      }
    } else {
      runDays = 0
      runStart = null
    }
  }

  let currentDays = 0
  let currentStart: string | null = null
  let currentEnd: string | null = null
  let idx = days.length - 1

  if (idx >= 0 && days[idx].count === 0) {
    idx -= 1
  }
  while (idx >= 0 && days[idx].count > 0) {
    if (currentDays === 0) {
      currentEnd = days[idx].date
    }
    currentStart = days[idx].date
    currentDays += 1
    idx -= 1
  }

  return {
    days,
    total,
    startDate: days[0].date,
    endDate: days[days.length - 1].date,
    busiestDay: busiestDay && busiestDay.count > 0 ? busiestDay : null,
    longestStreak,
    currentStreak: {
      days: currentDays,
      startDate: currentStart,
      endDate: currentEnd,
    },
  }
}

export async function fetchContributionsByYear(
  rawUsername: string,
  year: number | 'last' = 'last',
  signal?: AbortSignal,
): Promise<ContributionData | null> {
  const username = rawUsername.trim().replace(/^@/, '')
  if (!username) return null
  const encoded = encodeURIComponent(username)

  try {
    const res = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${encoded}?y=${year}`,
      { signal },
    )
    if (!res.ok) return null
    const payload = (await res.json()) as {
      contributions?: Array<{
        date: string
        count: number
        level: number
      }>
    }
    if (!Array.isArray(payload.contributions)) return null

    const normalized: ContributionDay[] = payload.contributions.map((d) => ({
      date: d.date,
      count: d.count,
      level: Math.min(4, Math.max(0, d.level)) as 0 | 1 | 2 | 3 | 4,
    }))
    return computeContributionStats(normalized)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    return null
  }
}

const suggestionCache = new Map<string, GitHubUserSuggestion[]>()

export async function searchGitHubUsers(
  rawQuery: string,
  signal?: AbortSignal,
): Promise<GitHubUserSuggestion[]> {
  const query = rawQuery
    .trim()
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9\s._-]/g, '')
    .slice(0, 50)
  if (query.length < 2) return []

  const cacheKey = query.toLowerCase()
  const cached = suggestionCache.get(cacheKey)
  if (cached) return cached

  try {
    const res = await fetch(
      `${GITHUB_API_BASE}/search/users?q=${encodeURIComponent(query)}&per_page=6`,
      {
        headers: { Accept: 'application/vnd.github+json' },
        signal,
      },
    )
    if (!res.ok) return []

    const data = (await res.json()) as {
      items?: GitHubUserSuggestion[]
    }
    const items = Array.isArray(data.items) ? data.items : []
    suggestionCache.set(cacheKey, items)
    return items
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    return []
  }
}

export async function fetchDevCardData(
  rawUsername: string,
  signal?: AbortSignal,
): Promise<DevCardData> {
  const username = rawUsername.trim().replace(/^@/, '')
  if (!username) {
    throw new GitHubApiError(
      'INVALID_USERNAME',
      'Please enter a GitHub username to look up.',
    )
  }
  if (!isValidGitHubUsername(username)) {
    throw new GitHubApiError(
      'INVALID_USERNAME',
      'GitHub usernames may only contain letters, numbers, or single hyphens (max 39 characters).',
    )
  }

  const encoded = encodeURIComponent(username)
  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
  }

  let userRes: Response
  let reposRes: Response
  let contributionsPromise: Promise<ContributionData | null>

  try {
    contributionsPromise = fetchContributionsByYear(username, 'last', signal)
    ;[userRes, reposRes] = await Promise.all([
      fetch(`${GITHUB_API_BASE}/users/${encoded}`, { headers, signal }),
      fetch(
        `${GITHUB_API_BASE}/users/${encoded}/repos?per_page=100&sort=updated`,
        { headers, signal },
      ),
    ])
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    throw new GitHubApiError(
      'NETWORK_ERROR',
      'Unable to reach GitHub right now. Check your internet connection and try again.',
    )
  }

  const user = await handleApiResponse<GitHubUser>(userRes, username)
  const repos = await handleApiResponse<GitHubRepo[]>(reposRes, username)
  const contributions = await contributionsPromise

  const topRepos = selectTopRepositories(repos, 6)
  const { languages, analyzedRepoCount } = computeLanguageBreakdown(repos)
  const totalStars = repos.reduce((sum, repo) => sum + repo.stargazers_count, 0)

  return {
    user,
    topRepos,
    languages,
    totalStars,
    analyzedRepoCount,
    contributions,
  }
}
