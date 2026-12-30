import { useCallback, useEffect, useRef, useState } from 'react'
import { freshState, merge, type State } from './engine'
import type { Group, User } from './cloud'

export const CLOUD = !!import.meta.env.VITE_FIREBASE_API_KEY
const KEY = 'dermity.v1', keyFor = (uid?: string) => uid ? `${KEY}.${uid}` : KEY
const load = (k: string): State => { try { const s = JSON.parse(localStorage.getItem(k) ?? 'null'); return s ? { ...freshState(), ...s } : freshState() } catch { return freshState() } }
const save = (k: string, s: State) => { try { localStorage.setItem(k, JSON.stringify(s)); return true } catch { return false } }

type Cloud = typeof import('./cloud')
export interface Store {
  state: State; update: (f: (s: State) => State) => void
  user: User | null; ready: boolean; cloud: Cloud | null; group: Group | null; setGroup: (g: Group | null) => void
  sync: 'off' | 'saving' | 'saved' | 'offline'; stored: boolean
}

export function useStore(): Store {
  const [state, setState] = useState(() => load(KEY))
  const [user, setUser] = useState<User | null>(null)
  const [cloud, setCloud] = useState<Cloud | null>(null)
  const [ready, setReady] = useState(!CLOUD)
  const [group, setGroup] = useState<Group | null>(null)
  const [status, setStatus] = useState<Store['sync']>('off')
  const [stored, setStored] = useState(true)
  const now = useRef(state), uid = useRef<string | undefined>(undefined), timer = useRef(0), mod = useRef<Cloud | null>(null)

  const put = useCallback((s: State) => { now.current = s; setState(s); setStored(save(keyFor(uid.current), s)) }, [])
  const push = useCallback(async () => {
    const id = uid.current; clearTimeout(timer.current)
    if (!id || !mod.current) return
    setStatus('saving')
    try {
      const out = await mod.current.sync(id, now.current)
      if (uid.current !== id) return // signed out meanwhile
      put(merge(now.current, out.state)); setStatus('saved')
      if (!out.group) setGroup(null)
      else { const code = out.group, name = await mod.current.groupName(code); if (uid.current === id) setGroup(g => g?.code === code ? g : { code, name: name ?? 'League' }) }
    } catch { if (uid.current === id) setStatus('offline') }
  }, [put])
  const update = useCallback((f: (s: State) => State) => {
    put(f(now.current))
    if (uid.current) { clearTimeout(timer.current); timer.current = window.setTimeout(push, 1500) }
  }, [put, push])

  useEffect(() => {
    if (!CLOUD) return
    let stop = () => {}, gone = false
    import('./cloud').then(m => {
      if (gone) return
      mod.current = m; setCloud(m)
      stop = m.watchUser(async u => {
        const guest = uid.current ? null : now.current
        clearTimeout(timer.current); uid.current = u?.uid; setUser(u); setGroup(null)
        if (!u) { setStatus('off'); put(load(KEY)) }
        else {
          // Progress made before signing in moves into the account, then leaves this shared slot.
          const mine = load(keyFor(u.uid)), s = guest ? merge(mine, guest) : mine
          put(s.name ? s : { ...s, name: (u.displayName ?? '').slice(0, 30) })
          try { localStorage.removeItem(KEY) } catch { /* storage blocked */ }
          // Someone set up on this device can start at once. Otherwise wait, in case their account already has a profile.
          if (now.current.profileAt) void push(); else { setReady(false); await push() }
        }
        setReady(true)
      })
    }).catch(() => setReady(true))
    const retry = () => void push(), hide = () => { if (document.visibilityState === 'hidden') void push() }
    addEventListener('online', retry); document.addEventListener('visibilitychange', hide)
    return () => { gone = true; stop(); removeEventListener('online', retry); document.removeEventListener('visibilitychange', hide) }
  }, [push, put])

  return { state, update, user, ready, cloud, group, setGroup, sync: status, stored }
}
