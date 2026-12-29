import { useCallback, useEffect, useRef, useState } from 'react'
import type { RoomView } from '../../server/rooms'
import { projectUrl } from './address'
import type { Move } from '../game/engine'

const SEAT = 'jharokha:seat'
interface Saved { code: string; token: string }
const saved = (): Saved | null => { try { return JSON.parse(sessionStorage.getItem(SEAT) ?? 'null') } catch { return null } }

async function call(body: object): Promise<{ room: RoomView; token?: string }> {
  let res: Response
  try { res = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) }
  catch { throw new Error('No connection. Check your internet and try again.') }
  const data = await res.json().catch(() => ({ error: 'Online play is unavailable right now' }))
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status })
  return data
}

/** Live-updates hint from Supabase. Polling below covers us when it is absent. */
function listen(code: string, ping: () => void) {
  const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  let stop = () => {}, dead = false
  if (url && key) void import('@supabase/supabase-js').then(({ createClient }) => {
    if (dead) return
    const db = createClient(projectUrl(url), key, { auth: { persistSession: false } })
    db.channel(`room:${code}`).on('broadcast', { event: 'changed' }, ping).subscribe()
    stop = () => void db.removeAllChannels()
  })
  return { live: Boolean(url && key), stop: () => { dead = true; stop() } }
}

export function useOnline() {
  const [room, setRoom] = useState<RoomView | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const seat = useRef<Saved | null>(saved())
  const take = useCallback((r: RoomView) => setRoom((old) => (old && old.code === r.code && old.version > r.version ? old : r)), [])

  const drop = useCallback(() => { seat.current = null; sessionStorage.removeItem(SEAT); setRoom(null) }, [])
  const refresh = useCallback(async () => {
    if (!seat.current) return
    try { take((await call({ action: 'get', ...seat.current })).room); setError('') }
    catch (e) {
      const status = (e as { status?: number }).status
      if (status === 403 || status === 404) drop()
      setError((e as Error).message)
    }
  }, [take, drop])

  const act = useCallback(async (action: string, extra: object = {}) => {
    setBusy(true); setError('')
    try {
      const out = await call({ action, ...seat.current, ...extra })
      if (out.token) {
        seat.current = { code: out.room.code, token: out.token }
        sessionStorage.setItem(SEAT, JSON.stringify(seat.current))
      }
      take(out.room)
      return true
    } catch (e) { setError((e as Error).message); void refresh(); return false }
    finally { setBusy(false) }
  }, [take, refresh])

  // Resume after a refresh, then follow the room.
  const code = room?.code
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    if (!code) return
    const line = listen(code, () => void refresh())
    const poll = setInterval(() => { if (!document.hidden) void refresh() }, line.live ? 6000 : 1200)
    const wake = () => { if (!document.hidden) void refresh() }
    document.addEventListener('visibilitychange', wake)
    return () => { line.stop(); clearInterval(poll); document.removeEventListener('visibilitychange', wake) }
  }, [code, refresh])

  // Whoever is watching nudges the server when a bot, round end or timeout is due.
  const version = room?.version, wait = room?.wait
  useEffect(() => {
    if (wait == null || !seat.current) return
    const t = setTimeout(() => {
      call({ action: 'tick', ...seat.current, version }).then((o) => take(o.room)).catch(() => {})
    }, wait + 60 + Math.random() * 200)
    return () => clearTimeout(t)
  }, [version, wait, take])

  return {
    room, error, busy,
    create: (name: string) => act('create', { name }),
    join: (c: string, name: string) => act('join', { code: c, name }),
    addBot: (botId: string) => act('addBot', { botId }),
    removeSeat: (i: number) => act('removeSeat', { seat: i }),
    start: () => act('start'),
    move: (m: Move) => act('move', m),
    leave: async () => { if (seat.current) await call({ action: 'leave', ...seat.current }).catch(() => {}); drop(); setError('') },
  }
}
export type Online = ReturnType<typeof useOnline>
