import { respond, type Store } from '../server/rooms.js'
import { supabaseStore } from '../server/supabase.js'

let store: Store | undefined

export async function POST(req: Request): Promise<Response> {
  const url = process.env.VITE_SUPABASE_URL, secret = process.env.SUPABASE_SECRET_KEY
  if (!url || !secret) return Response.json({ error: 'Online play is not set up yet' }, { status: 503 })
  store ??= supabaseStore(url, secret)
  return respond(req, store)
}
