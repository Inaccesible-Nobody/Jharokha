// Multiplayer rooms. The server owns every game: browsers only send intentions,
// and the shared rules engine decides what happens.
import { createHash, randomInt, randomUUID } from 'node:crypto'
import { applyMove, endRound, newGame, type GameState, type Move } from '../src/game/engine.js'
import { BOTS, chooseMove } from '../src/game/bots.js'

export interface RoomSeat { name: string; kind: 'human' | 'bot'; botId?: string; key?: string }
export interface RoomData { seats: RoomSeat[]; game: GameState | null; since: number }
export interface Row { code: string; version: number; data: RoomData }
export interface Store {
  get(code: string): Promise<Row | null>
  insert(row: Row): Promise<boolean>
  /** Saves only if the stored version is still `was`. */
  update(row: Row, was: number): Promise<boolean>
  announce(code: string, version: number): Promise<void>
}
export interface RoomView {
  code: string
  version: number
  you: number
  host: number
  seats: { name: string; kind: 'human' | 'bot'; botId?: string }[]
  game: GameState | null
  /** ms until the server will accept a `tick` (bot move, round end, or timeout) */
  wait: number | null
  /** ms left before a bot steps in for the current human */
  clock: number | null
}

export const TURN_MS = 90_000
const BOT_MS = 1100, TILING_MS = 1000, SETTLE_MS = 2600
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export class RoomError extends Error {
  constructor(message: string, public status = 400) { super(message) }
}
const digest = (t: string) => createHash('sha256').update(t).digest('hex')
const cleanName = (v: unknown) => {
  const s = String(v ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 16)
  if (!s) throw new RoomError('Enter a name to play')
  return s
}

/** ms after `since` at which the game may move on without the current player. */
function dueAfter(d: RoomData): number | null {
  const g = d.game
  if (!g || g.phase === 'over') return null
  if (g.phase === 'tiling') return TILING_MS
  const settle = g.settled ? SETTLE_MS : 0
  return settle + (d.seats[g.turn].kind === 'bot' ? BOT_MS : TURN_MS)
}

function view(row: Row, you: number, now: number): RoomView {
  const { seats, game, since } = row.data
  const due = dueAfter(row.data)
  const wait = due === null ? null : Math.max(0, since + due - now)
  const human = game?.phase === 'draft' && seats[game.turn].kind === 'human'
  return {
    code: row.code, version: row.version, you, wait,
    clock: human ? wait : null,
    host: seats.findIndex((s) => s.kind === 'human'),
    seats: seats.map(({ name, kind, botId }) => ({ name, kind, botId })),
    // The order of the bag and the shuffle seed stay secret.
    game: game && { ...game, seed: 0, bag: game.bag.map(() => 0) },
  }
}

export async function handle(body: Record<string, unknown>, store: Store, now = Date.now()): Promise<{ room: RoomView; token?: string }> {
  const action = String(body.action ?? '')

  if (action === 'create') {
    const token = randomUUID()
    const seat: RoomSeat = { name: cleanName(body.name), kind: 'human', key: digest(token) }
    for (let i = 0; i < 6; i++) {
      const code = Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
      const row: Row = { code, version: 1, data: { seats: [seat], game: null, since: now } }
      if (await store.insert(row)) return { room: view(row, 0, now), token }
    }
    throw new RoomError('Could not open a room. Try again.', 503)
  }

  const code = String(body.code ?? '').toUpperCase().trim()
  if (!/^[A-Z0-9]{5}$/.test(code)) throw new RoomError('Room codes are 5 letters or numbers')
  const row = await store.get(code)
  if (!row) throw new RoomError('No room has that code', 404)
  const d: RoomData = structuredClone(row.data)
  let token: string | undefined
  let you: number

  const save = async () => {
    const next: Row = { code, version: row.version + 1, data: d }
    if (!(await store.update(next, row.version))) throw new RoomError('The table just changed. Try again.', 409)
    await store.announce(code, next.version).catch(() => {}) // players also poll
    return { room: view(next, you, now), token }
  }

  if (action === 'join') {
    if (d.game) throw new RoomError('That game has already started')
    if (d.seats.length >= 4) throw new RoomError('That room is full')
    token = randomUUID()
    you = d.seats.push({ name: cleanName(body.name), kind: 'human', key: digest(token) }) - 1
    return save()
  }

  const key = digest(String(body.token ?? ''))
  you = d.seats.findIndex((s) => s.key === key)
  if (you < 0) throw new RoomError('You are not seated in this room', 403)
  const host = d.seats.findIndex((s) => s.kind === 'human')
  const hostOnly = () => { if (you !== host) throw new RoomError('Only the host can do that', 403) }
  const lobbyOnly = () => { if (d.game) throw new RoomError('The game has already started') }

  switch (action) {
    case 'get':
      return { room: view(row, you, now) }
    case 'addBot': {
      hostOnly(); lobbyOnly()
      const bot = BOTS.find((b) => b.id === body.botId)
      if (!bot || d.seats.some((s) => s.botId === bot.id)) throw new RoomError('Pick a different bot')
      if (d.seats.length >= 4) throw new RoomError('The room is full')
      d.seats.push({ name: bot.name, kind: 'bot', botId: bot.id })
      return save()
    }
    case 'removeSeat': {
      hostOnly(); lobbyOnly()
      const i = Number(body.seat)
      if (!d.seats[i] || i === you) throw new RoomError('That seat cannot be removed')
      d.seats.splice(i, 1)
      return save()
    }
    case 'start':
      hostOnly()
      if (d.game && d.game.phase !== 'over') throw new RoomError('The game has already started')
      if (d.seats.length < 2) throw new RoomError('You need at least two players')
      d.game = newGame(d.seats, randomInt(2 ** 31))
      break
    case 'move': {
      if (!d.game || d.game.phase !== 'draft' || d.game.turn !== you) throw new RoomError('It is not your turn', 409)
      const move: Move = { src: Number(body.src), color: Number(body.color), row: Number(body.row) }
      try { d.game = applyMove(d.game, move) } catch { throw new RoomError('That move is not allowed') }
      break
    }
    case 'tick': {
      const due = dueAfter(d)
      // Early or late ticks are harmless; just report where things stand.
      if (due === null || Number(body.version) !== row.version || now < d.since + due) return { room: view(row, you, now) }
      d.game = d.game!.phase === 'tiling' ? endRound(d.game!) : applyMove(d.game!, chooseMove(d.game!, d.seats[d.game!.turn].botId))
      break
    }
    case 'leave':
      if (!d.game) d.seats.splice(you, 1)
      else {
        d.seats[you] = { name: d.seats[you].name, kind: 'bot', botId: 'noor' }
        d.game.players[you].kind = 'bot'
        d.game.players[you].botId = 'noor'
      }
      break
    default:
      throw new RoomError('Unknown action')
  }
  d.since = now
  return save()
}

export async function respond(req: Request, store: Store): Promise<Response> {
  const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
  try {
    const text = await req.text()
    if (text.length > 2000) throw new RoomError('Request too large', 413)
    let body: unknown
    try { body = JSON.parse(text) } catch { throw new RoomError('Bad request') }
    if (!body || typeof body !== 'object') throw new RoomError('Bad request')
    return json(await handle(body as Record<string, unknown>, store))
  } catch (e) {
    if (e instanceof RoomError) return json({ error: e.message }, e.status)
    console.error(e)
    return json({ error: 'The server had a problem. Try again.' }, 500)
  }
}

/** Used by `npm run dev` and the tests, so multiplayer works without Supabase. */
export function memoryStore(): Store {
  const rows = new Map<string, string>()
  return {
    async get(code) { const r = rows.get(code); return r ? JSON.parse(r) : null },
    async insert(row) { if (rows.has(row.code)) return false; rows.set(row.code, JSON.stringify(row)); return true },
    async update(row, was) {
      const cur = rows.get(row.code)
      if (!cur || JSON.parse(cur).version !== was) return false
      rows.set(row.code, JSON.stringify(row)); return true
    },
    async announce() {},
  }
}
