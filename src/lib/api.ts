import type { Day, Ev, Profile, Repo, User } from './types'
import u1 from '../sample/user1.json'
import r1 from '../sample/repos1.json'
import e1 from '../sample/events1.json'
import u2 from '../sample/user2.json'
import r2 from '../sample/repos2.json'
import e2 from '../sample/events2.json'

const API = 'https://api.github.com'
const TOKEN_KEY = 'pulsegh.token'

export const samples: Record<string, Profile> = {
  [u1.login.toLowerCase()]: { user: u1 as User, repos: r1 as Repo[], events: e1 as Ev[], calendar: null, calendarTotal: null, source: 'sample', authed: false },
  [u2.login.toLowerCase()]: { user: u2 as User, repos: r2 as Repo[], events: e2 as Ev[], calendar: null, calendarTotal: null, source: 'sample', authed: false },
}

export const getToken = () => sessionStorage.getItem(TOKEN_KEY)
export const setToken = (t: string) => sessionStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY)

export class ApiError extends Error {
  kind: 'notfound' | 'ratelimit' | 'badtoken' | 'network' | 'other'
  constructor(kind: ApiError['kind'], message: string) { super(message); this.kind = kind }
}

async function gh<T>(path: string, token: string | null): Promise<T> {
  let res: Response
  try {
    res = await fetch(API + path, { headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } })
  } catch {
    throw new ApiError('network', 'Cannot reach GitHub. Check your connection and try again.')
  }
  if (res.status === 404) throw new ApiError('notfound', 'No GitHub user with that name.')
  if (res.status === 401) throw new ApiError('badtoken', 'That token was not accepted by GitHub.')
  if (res.status === 403 || res.status === 429) {
    const reset = Number(res.headers.get('x-ratelimit-reset'))
    const when = reset ? new Date(reset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'later'
    throw new ApiError('ratelimit', `GitHub rate limit reached for anonymous use. It resets around ${when}. Connect a token for a much higher limit, or try a demo profile.`)
  }
  if (!res.ok) throw new ApiError('other', `GitHub answered with an error (${res.status}).`)
  return res.json() as Promise<T>
}

async function calendar(login: string, token: string): Promise<{ days: Day[]; total: number } | null> {
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`
  try {
    const res = await fetch(API + '/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables: { login } }),
    })
    if (!res.ok) return null
    const j = await res.json()
    const cal = j?.data?.user?.contributionsCollection?.contributionCalendar
    if (!cal) return null
    const days: Day[] = cal.weeks.flatMap((w: { contributionDays: { date: string; contributionCount: number }[] }) =>
      w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })))
    return { days, total: cal.totalContributions }
  } catch { return null }
}

const slimRepo = (r: any): Repo => ({
  id: r.id, name: r.name, full_name: r.full_name, description: r.description, html_url: r.html_url,
  homepage: r.homepage, language: r.language, stargazers_count: r.stargazers_count, forks_count: r.forks_count,
  open_issues_count: r.open_issues_count, size: r.size, fork: r.fork, archived: r.archived, topics: r.topics ?? [],
  license: r.license?.spdx_id ?? null, pushed_at: r.pushed_at, created_at: r.created_at, has_pages: r.has_pages,
})
const slimEv = (e: any): Ev => ({
  id: e.id, type: e.type, created_at: e.created_at, repo: e.repo?.name ?? '',
  action: e.payload?.action, ref_type: e.payload?.ref_type, title: e.payload?.pull_request?.title ?? e.payload?.issue?.title ?? null,
})

export async function loadProfile(login: string, forceSample = false): Promise<Profile> {
  const key = login.toLowerCase()
  if (forceSample && samples[key]) return samples[key]
  const token = getToken()
  try {
    const user = await gh<User>(`/users/${encodeURIComponent(login)}`, token)
    const pages = Math.min(3, Math.ceil(user.public_repos / 100) || 1)
    const [repoPages, eventPages] = await Promise.all([
      Promise.all(Array.from({ length: pages }, (_, i) => gh<any[]>(`/users/${user.login}/repos?per_page=100&sort=pushed&page=${i + 1}`, token))),
      Promise.all([1, 2, 3].map((p) => gh<any[]>(`/users/${user.login}/events/public?per_page=100&page=${p}`, token).catch(() => []))),
    ])
    const cal = token ? await calendar(user.login, token) : null
    return {
      user: { ...user, bio: user.bio ?? null },
      repos: repoPages.flat().map(slimRepo),
      events: eventPages.flat().map(slimEv),
      calendar: cal?.days ?? null,
      calendarTotal: cal?.total ?? null,
      source: 'live',
      authed: !!token,
    }
  } catch (e) {
    if (e instanceof ApiError && (e.kind === 'ratelimit' || e.kind === 'network') && samples[key]) {
      return { ...samples[key] }
    }
    throw e
  }
}

const readmeCache = new Map<string, boolean>()

/** One request per repository, so it is only used for the short list on Insights, never for a whole account. */
export async function hasReadme(fullName: string, token: string | null): Promise<boolean> {
  const hit = readmeCache.get(fullName)
  if (hit !== undefined) return hit
  try {
    await gh<unknown>(`/repos/${fullName}/readme`, token)
    readmeCache.set(fullName, true)
    return true
  } catch (e) {
    if (e instanceof ApiError && e.kind === 'notfound') { readmeCache.set(fullName, false); return false }
    return true // rate limit or network: say nothing rather than invent a missing README
  }
}

export async function whoAmI(token: string): Promise<string> {
  const u = await gh<User>('/user', token)
  return u.login
}
