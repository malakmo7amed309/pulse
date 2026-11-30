import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, loadProfile } from '../lib/api'
import type { Profile } from '../lib/types'

type Value = { login: string; profile: Profile | null; loading: boolean; error: string; reload: () => void }
const Ctx = createContext<Value | null>(null)

export function ProfileProvider({ login, forceSample, children }: { login: string; forceSample: boolean; children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let off = false
    setLoading(true); setError(''); setProfile(null)
    loadProfile(login, forceSample)
      .then((p) => { if (!off) { setProfile(p); setLoading(false) } })
      .catch((e) => { if (!off) { setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); setLoading(false) } })
    return () => { off = true }
  }, [login, forceSample, tick])
  const reload = useCallback(() => setTick((t) => t + 1), [])
  const value = useMemo(() => ({ login, profile, loading, error, reload }), [login, profile, loading, error, reload])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export function useProfileState() { const v = useContext(Ctx); if (!v) throw new Error('ProfileProvider missing'); return v }
export function useProfile(): Profile { const v = useProfileState(); if (!v.profile) throw new Error('profile not loaded'); return v.profile }
