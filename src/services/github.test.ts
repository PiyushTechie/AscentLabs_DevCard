import { afterEach, describe, expect, it, vi } from 'vitest'
import { sanitizeExternalUrl } from '../lib/utils'
import {
  computeContributionStats,
  computeLanguageBreakdown,
  fetchDevCardData,
  GitHubApiError,
  isValidGitHubUsername,
  selectTopRepositories,
  type ContributionDay,
  type GitHubRepo,
} from './github'

const makeRepo = (overrides: Partial<GitHubRepo>): GitHubRepo => ({
  id: 1,
  name: 'sample',
  full_name: 'octocat/sample',
  html_url: 'https://github.com/octocat/sample',
  description: 'A sample repo',
  stargazers_count: 10,
  forks_count: 2,
  language: 'TypeScript',
  fork: false,
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
})

describe('computeLanguageBreakdown', () => {
  it('computes sorted percentages across non-fork repos', () => {
    const repos: GitHubRepo[] = [
      makeRepo({ id: 1, language: 'TypeScript', fork: false }),
      makeRepo({ id: 2, language: 'TypeScript', fork: false }),
      makeRepo({ id: 3, language: 'Python', fork: false }),
      makeRepo({ id: 4, language: 'Rust', fork: true }), 
      makeRepo({ id: 5, language: null, fork: false }),
    ]

    const result = computeLanguageBreakdown(repos)
    expect(result.analyzedRepoCount).toBe(3)
    expect(result.languages).toHaveLength(2)
    expect(result.languages[0]).toMatchObject({
      language: 'TypeScript',
      count: 2,
      percentage: 66.7,
    })
    expect(result.languages[1]).toMatchObject({
      language: 'Python',
      count: 1,
      percentage: 33.3,
    })
  })
})

describe('selectTopRepositories', () => {
  it('sorts by stars descending and limits results', () => {
    const repos: GitHubRepo[] = [
      makeRepo({ id: 1, name: 'low', stargazers_count: 5 }),
      makeRepo({ id: 2, name: 'high', stargazers_count: 500 }),
      makeRepo({ id: 3, name: 'mid', stargazers_count: 50 }),
    ]

    const top = selectTopRepositories(repos, 2)
    expect(top.map((r) => r.name)).toEqual(['high', 'mid'])
  })
})

describe('computeContributionStats', () => {
  it('computes total, busiest day, longest streak, and current streak', () => {
    const days: ContributionDay[] = [
      { date: '2026-01-01', count: 2, level: 1 },
      { date: '2026-01-02', count: 5, level: 2 },
      { date: '2026-01-03', count: 10, level: 4 },
      { date: '2026-01-04', count: 0, level: 0 },
      { date: '2026-01-05', count: 3, level: 1 },
      { date: '2026-01-06', count: 4, level: 2 },
    ]

    const stats = computeContributionStats(days)
    expect(stats).not.toBeNull()
    expect(stats?.total).toBe(24)
    expect(stats?.busiestDay).toEqual({ date: '2026-01-03', count: 10 })
    expect(stats?.longestStreak).toEqual({
      days: 3,
      startDate: '2026-01-01',
      endDate: '2026-01-03',
    })
    expect(stats?.currentStreak).toEqual({
      days: 2,
      startDate: '2026-01-05',
      endDate: '2026-01-06',
    })
  })
})

describe('fetchDevCardData', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('throws INVALID_USERNAME for blank input', async () => {
    await expect(fetchDevCardData('   ')).rejects.toMatchObject({
      code: 'INVALID_USERNAME',
    })
  })

  it('rejects malformed GitHub usernames and unsafe external URLs', async () => {
    expect(isValidGitHubUsername('torvalds')).toBe(true)
    expect(isValidGitHubUsername('-bad-user')).toBe(false)
    expect(isValidGitHubUsername('user/../../etc')).toBe(false)

    await expect(fetchDevCardData('../evil')).rejects.toMatchObject({
      code: 'INVALID_USERNAME',
    })

    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(sanitizeExternalUrl('data:text/html,<script>')).toBeNull()
    expect(sanitizeExternalUrl('https://github.com/octocat')).toBe(
      'https://github.com/octocat',
    )
    expect(sanitizeExternalUrl('piyushgarg.dev')).toBe(
      'https://piyushgarg.dev/',
    )
  })

  it('throws NOT_FOUND when GitHub returns 404', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Not Found' }), {
          status: 404,
        }),
      ),
    )

    await expect(fetchDevCardData('nonexistent-user-xyz')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    })
  })

  it('throws RATE_LIMITED with reset time on 403 rate limit', async () => {
    const resetEpoch = Math.floor(Date.now() / 1000) + 1800
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'API rate limit exceeded' }), {
          status: 403,
          headers: {
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(resetEpoch),
          },
        }),
      ),
    )

    try {
      await fetchDevCardData('octocat')
      expect.unreachable('Should have thrown')
    } catch (err) {
      expect(err).toBeInstanceOf(GitHubApiError)
      const apiErr = err as GitHubApiError
      expect(apiErr.code).toBe('RATE_LIMITED')
      expect(apiErr.resetAt).toBeInstanceOf(Date)
    }
  })

  it('returns user profile, top repos, and language stats on success', async () => {
    const mockUser = {
      login: 'octocat',
      name: 'The Octocat',
      avatar_url: 'https://avatars.githubusercontent.com/u/583231?v=4',
      html_url: 'https://github.com/octocat',
      bio: 'GitHub mascot',
      company: '@github',
      location: 'San Francisco',
      blog: 'https://github.blog',
      followers: 12000,
      following: 9,
      public_repos: 8,
      created_at: '2011-01-25T18:44:36Z',
    }
    const mockRepos = [
      makeRepo({ id: 1, name: 'Hello-World', stargazers_count: 2500, language: 'Ruby' }),
      makeRepo({ id: 2, name: 'Spoon-Knife', stargazers_count: 1200, language: 'HTML' }),
    ]

    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.includes('/repos')) {
          return Promise.resolve(new Response(JSON.stringify(mockRepos), { status: 200 }))
        }
        return Promise.resolve(new Response(JSON.stringify(mockUser), { status: 200 }))
      }),
    )

    const data = await fetchDevCardData('@octocat')
    expect(data.user.login).toBe('octocat')
    expect(data.topRepos[0].name).toBe('Hello-World')
    expect(data.totalStars).toBe(3700)
    expect(data.languages).toHaveLength(2)
  })
})
