import { useSyncExternalStore } from 'react'

export interface Prefs { name: string; theme: string; sound: boolean; music: boolean; games: number; wins: number; best: number }
const KEY = 'jharokha:prefs'
const initial: Prefs = { name: '', theme: 'mughal', sound: true, music: true, games: 0, wins: 0, best: 0 }

let value: Prefs = initial
try { value = { ...initial, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { /* storage blocked: keep defaults */ }
const subs = new Set<() => void>()

export const prefs = {
  get: () => value,
  set(patch: Partial<Prefs>) {
    value = { ...value, ...patch }
    try { localStorage.setItem(KEY, JSON.stringify(value)) } catch { /* not saved */ }
    subs.forEach((f) => f())
  },
}
export const usePrefs = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, prefs.get)

export const isUnlocked = (theme: string, p: Prefs) =>
  theme === 'jaipur' ? p.games >= 1 : theme === 'kutch' ? p.wins >= 1 : theme === 'kerala' ? p.best >= 60 : true
