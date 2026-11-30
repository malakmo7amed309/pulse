export type User = {
  login: string; name: string | null; avatar_url: string; html_url: string; bio: string | null
  public_repos: number; followers: number; following: number; created_at: string
  location: string | null; company: string | null; blog: string | null
}
export type Repo = {
  id: number; name: string; full_name: string; description: string | null; html_url: string
  homepage: string | null; language: string | null; stargazers_count: number; forks_count: number
  open_issues_count: number; size: number; fork: boolean; archived: boolean; topics: string[]
  license: string | null; pushed_at: string; created_at: string; has_pages: boolean
}
export type Ev = {
  id: string; type: string; created_at: string; repo: string
  action?: string | null; ref_type?: string | null; title?: string | null
}
export type Day = { date: string; count: number }
export type Profile = {
  user: User; repos: Repo[]; events: Ev[]
  calendar: Day[] | null        // full year, only with a token (GraphQL)
  calendarTotal: number | null
  source: 'live' | 'sample'
  authed: boolean
}
