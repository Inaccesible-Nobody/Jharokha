import { createClient } from '@supabase/supabase-js'
import { projectUrl } from '../src/net/address.js'
import { RoomError, type Row, type Store } from './rooms.js'

/** Setup mistakes get a message that names the setting; the rest stay generic. */
export function explain(error: { code?: string; message: string }): Error {
  const say = (what: string) => { console.error(error); return new RoomError(`Online play needs a setup fix: ${what}`, 503) }
  if (error.code === 'PGRST125') return say('check VITE_SUPABASE_URL')
  if (error.code === 'PGRST205' || error.code === '42P01') return say('run supabase/schema.sql in Supabase')
  if (error.code === '42501' || /api key|jwt/i.test(error.message)) return say('check SUPABASE_SECRET_KEY')
  return Object.assign(new Error(error.message), { code: error.code })
}

export function supabaseStore(url: string, secret: string): Store {
  const db = createClient(projectUrl(url), secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const table = () => db.from('rooms')
  return {
    async get(code) {
      const { data, error } = await table().select('code,version,data').eq('code', code).maybeSingle()
      if (error) throw explain(error)
      return data as Row | null
    },
    async insert(row) {
      // Opportunistic clean-up of rooms nobody has touched for two days.
      await table().delete().lt('updated_at', new Date(Date.now() - 2 * 864e5).toISOString())
      const { error } = await table().insert(row)
      if (error?.code === '23505') return false
      if (error) throw explain(error)
      return true
    },
    async update(row, was) {
      const { data, error } = await table()
        .update({ version: row.version, data: row.data, updated_at: new Date().toISOString() })
        .eq('code', row.code).eq('version', was).select('code')
      if (error) throw explain(error)
      return data.length === 1
    },
    async announce(code, version) {
      // Carries only a version number; players then fetch their own view.
      const channel = db.channel(`room:${code}`)
      await channel.httpSend('changed', { version })
      await db.removeChannel(channel)
    },
  }
}
