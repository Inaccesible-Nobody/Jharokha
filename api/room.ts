import { respond, type Store } from '../server/rooms.js'
import { supabaseStore } from '../server/supabase.js'

let store: Store | undefined

export async function POST(req: Request): Promise<Response> {
  const url = process.env.VITE_SUPABASE_URL, secret = process.env.SUPABASE_SECRET_KEY
  if (!url || !secret) return Response.json({ error: 'Online play is not set up yet' }, { status: 503 })
  try { store ??= supabaseStore(url, secret) }
  catch (e) { console.error(e); return Response.json({ error: 'Online play needs a setup fix: check VITE_SUPABASE_URL' }, { status: 503 }) }
  return respond(req, store)
}
