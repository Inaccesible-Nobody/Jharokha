import { createClient } from '@supabase/supabase-js'
import type { Row, Store } from './rooms.js'

export function supabaseStore(url: string, secret: string): Store {
  const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const table = () => db.from('rooms')
  return {
    async get(code) {
      const { data, error } = await table().select('code,version,data').eq('code', code).maybeSingle()
      if (error) throw error
      return data as Row | null
    },
    async insert(row) {
      // Opportunistic clean-up of rooms nobody has touched for two days.
      await table().delete().lt('updated_at', new Date(Date.now() - 2 * 864e5).toISOString())
      const { error } = await table().insert(row)
      if (error?.code === '23505') return false
      if (error) throw error
      return true
    },
    async update(row, was) {
      const { data, error } = await table()
        .update({ version: row.version, data: row.data, updated_at: new Date().toISOString() })
        .eq('code', row.code).eq('version', was).select('code')
      if (error) throw error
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
