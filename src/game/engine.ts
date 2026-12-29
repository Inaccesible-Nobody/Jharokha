// Pure rules engine shared by the browser and the server. No DOM, no I/O.

export const SIZE = 5
export const FLOOR = 5 // row index meaning "straight to the rubble"
export const COURTYARD = -1 // source index of the shared courtyard
export const LAMP = -1 // the first-player lamp when it sits in the rubble
export const PENALTIES = [-1, -1, -2, -2, -2, -3, -3]
export const BONUS = { row: 2, column: 7, motif: 10 }

export interface Line { color: number; count: number }
export interface Player {
  name: string
  kind: 'human' | 'bot'
  botId?: string
  score: number
  lines: (Line | null)[]
  wall: boolean[][]
  floor: number[]
}
export interface Move { src: number; color: number; row: number }
export interface Placed { row: number; col: number; points: number }
export interface Settled { placed: Placed[]; penalty: number }
export interface Bonus { rows: number; columns: number; motifs: number; total: number }
export interface GameState {
  players: Player[]
  plates: number[][]
  center: number[]
  lampInCenter: boolean
  bag: number[]
  lid: number[]
  turn: number
  nextFirst: number
  round: number
  phase: 'draft' | 'tiling' | 'over'
  version: number
  seed: number
  last: (Move & { player: number; count: number }) | null
  settled: Settled[] | null
  bonuses: Bonus[] | null
}

/** Motif painted at a wall position: each row steps two columns along. */
export const colorAt = (row: number, col: number) => (((col - 2 * row) % SIZE) + SIZE) % SIZE
export const colFor = (row: number, color: number) => (color + 2 * row) % SIZE

function random(s: GameState): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0
  let t = s.seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function shuffle(s: GameState, a: number[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
}

function deal(s: GameState) {
  s.plates = Array.from({ length: s.players.length * 2 + 1 }, () => {
    const plate: number[] = []
    while (plate.length < 4) {
      if (!s.bag.length) {
        if (!s.lid.length) break
        s.bag = s.lid
        s.lid = []
        shuffle(s, s.bag)
      }
      plate.push(s.bag.pop()!)
    }
    return plate.sort()
  })
  s.center = []
  s.lampInCenter = true
}

export interface Seat { name: string; kind: 'human' | 'bot'; botId?: string }

export function newGame(seats: Seat[], seed: number): GameState {
  if (seats.length < 2 || seats.length > 4) throw new Error('A game needs 2 to 4 players')
  const s: GameState = {
    players: seats.map(({ name, kind, botId }) => ({
      name, kind, botId, score: 0,
      lines: Array(SIZE).fill(null),
      wall: Array.from({ length: SIZE }, () => Array(SIZE).fill(false)),
      floor: [],
    })),
    plates: [], center: [], lampInCenter: true,
    bag: Array.from({ length: 100 }, (_, i) => i % SIZE), lid: [],
    turn: 0, nextFirst: 0, round: 1, phase: 'draft', version: 0, seed: seed | 0,
    last: null, settled: null, bonuses: null,
  }
  shuffle(s, s.bag)
  s.turn = s.nextFirst = Math.floor(random(s) * seats.length)
  deal(s)
  return s
}

export const source = (s: GameState, src: number) => (src === COURTYARD ? s.center : s.plates[src] ?? [])

export function canPlace(p: Player, color: number, row: number): boolean {
  if (row === FLOOR) return true
  if (!Number.isInteger(row) || row < 0 || row >= SIZE) return false
  if (p.wall[row][colFor(row, color)]) return false
  const line = p.lines[row]
  return !line || (line.color === color && line.count <= row)
}

export function isLegal(s: GameState, m: Move): boolean {
  return s.phase === 'draft' && source(s, m.src).includes(m.color) && canPlace(s.players[s.turn], m.color, m.row)
}

export function legalMoves(s: GameState): Move[] {
  const out: Move[] = []
  if (s.phase !== 'draft') return out
  for (let src = COURTYARD; src < s.plates.length; src++)
    for (const color of new Set(source(s, src)))
      for (let row = 0; row <= FLOOR; row++)
        if (canPlace(s.players[s.turn], color, row)) out.push({ src, color, row })
  return out
}

// Hand-written because the bots copy thousands of states per move.
const clone = (s: GameState): GameState => ({
  ...s,
  players: s.players.map((p) => ({
    ...p,
    lines: p.lines.map((l) => l && { ...l }),
    wall: p.wall.map((r) => r.slice()),
    floor: p.floor.slice(),
  })),
  plates: s.plates.map((x) => x.slice()),
  center: s.center.slice(),
  bag: s.bag.slice(),
  lid: s.lid.slice(),
})

function drop(s: GameState, p: Player, color: number) {
  if (p.floor.length < PENALTIES.length) p.floor.push(color)
  else s.lid.push(color)
}

export function applyMove(state: GameState, m: Move): GameState {
  if (!isLegal(state, m)) throw new Error('That move is not allowed')
  const s = clone(state)
  const p = s.players[s.turn]
  const from = source(s, m.src)
  const count = from.filter((c) => c === m.color).length
  const rest = from.filter((c) => c !== m.color)

  if (m.src === COURTYARD) {
    s.center = rest
    if (s.lampInCenter) {
      s.lampInCenter = false
      s.nextFirst = s.turn
      // The lamp always takes a rubble space, displacing the last tile if full.
      if (p.floor.length >= PENALTIES.length) s.lid.push(p.floor.pop()!)
      p.floor.push(LAMP)
    }
  } else {
    s.plates[m.src] = []
    s.center = [...s.center, ...rest].sort()
  }

  let left = count
  if (m.row !== FLOOR) {
    const have = p.lines[m.row]?.count ?? 0
    const fit = Math.min(m.row + 1 - have, left)
    p.lines[m.row] = { color: m.color, count: have + fit }
    left -= fit
  }
  while (left-- > 0) drop(s, p, m.color)

  s.last = { ...m, player: s.turn, count }
  s.settled = null
  s.version++
  if (!s.center.length && s.plates.every((x) => !x.length)) s.phase = 'tiling'
  else s.turn = (s.turn + 1) % s.players.length
  return s
}

/** Points for a tile just set at (row, col): the runs it joins in each direction. */
export function placementScore(wall: boolean[][], row: number, col: number): number {
  const run = (dr: number, dc: number) => {
    let n = 0
    for (let r = row + dr, c = col + dc; wall[r]?.[c]; r += dr, c += dc) n++
    return n
  }
  const h = run(0, -1) + run(0, 1)
  const v = run(-1, 0) + run(1, 0)
  return h || v ? (h ? h + 1 : 0) + (v ? v + 1 : 0) : 1
}

export const floorPenalty = (p: Player) => PENALTIES.slice(0, p.floor.length).reduce((a, b) => a + b, 0)

export function wallBonus(wall: boolean[][]): Bonus {
  const idx = [...Array(SIZE).keys()]
  const rows = idx.filter((r) => wall[r].every(Boolean)).length
  const columns = idx.filter((c) => idx.every((r) => wall[r][c])).length
  const motifs = idx.filter((k) => idx.every((r) => wall[r][colFor(r, k)])).length
  return { rows, columns, motifs, total: rows * BONUS.row + columns * BONUS.column + motifs * BONUS.motif }
}

export function endRound(state: GameState): GameState {
  if (state.phase !== 'tiling') throw new Error('The round is still being played')
  const s = clone(state)
  s.settled = s.players.map((p) => {
    const placed: Placed[] = []
    p.lines.forEach((line, row) => {
      if (!line || line.count <= row) return
      const col = colFor(row, line.color)
      p.wall[row][col] = true
      const points = placementScore(p.wall, row, col)
      p.score += points
      placed.push({ row, col, points })
      for (let i = 0; i < row; i++) s.lid.push(line.color)
      p.lines[row] = null
    })
    const penalty = floorPenalty(p)
    p.score = Math.max(0, p.score + penalty)
    s.lid.push(...p.floor.filter((c) => c !== LAMP))
    p.floor = []
    return { placed, penalty }
  })
  s.last = null
  s.version++
  if (s.players.some((p) => p.wall.some((r) => r.every(Boolean)))) {
    s.phase = 'over'
    s.bonuses = s.players.map((p) => {
      const b = wallBonus(p.wall)
      p.score += b.total
      return b
    })
    return s
  }
  s.round++
  s.phase = 'draft'
  s.turn = s.nextFirst
  deal(s)
  return s
}

/** Winning seats: best score, then most finished rows; an exact tie is shared. */
export function winners(s: GameState): number[] {
  const key = s.players.map((p) => p.score * 10 + wallBonus(p.wall).rows)
  const best = Math.max(...key)
  return key.flatMap((k, i) => (k === best ? [i] : []))
}
