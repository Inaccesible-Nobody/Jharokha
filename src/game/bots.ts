import {
  applyMove, canPlace, colFor, FLOOR, floorPenalty, legalMoves, placementScore, SIZE,
  type GameState, type Move, type Player,
} from './engine.js'

export type Level = 'Easy' | 'Medium' | 'Hard'
export interface BotInfo { id: string; name: string; level: Level; role: string; style: string }

export const BOTS: BotInfo[] = [
  { id: 'chhotu', name: 'Chhotu', level: 'Easy', role: 'Tea-stall apprentice', style: 'Grabs whatever looks shiny.' },
  { id: 'tara', name: 'Tara', level: 'Easy', role: 'Kite maker', style: 'Loves big handfuls, forgets the rubble.' },
  { id: 'noor', name: 'Noor', level: 'Medium', role: 'Garden architect', style: 'Builds tall, tidy columns.' },
  { id: 'veer', name: 'Veer', level: 'Medium', role: 'Caravan trader', style: 'Leaves awkward piles for you.' },
  { id: 'kesar', name: 'Ustad Kesar', level: 'Hard', role: 'Master mosaicist', style: 'Reads your next move before you do.' },
]
export const botById = (id?: string) => BOTS.find((b) => b.id === id) ?? BOTS[2]

interface Weights { column: number; motif: number }

/** Rough worth of a board as it stands, as if the round ended soon. */
function appraise(p: Player, w: Weights): number {
  const wall = p.wall.map((r) => [...r])
  let v = 0
  p.lines.forEach((line, row) => {
    if (!line) return
    const col = colFor(row, line.color)
    const full = line.count > row
    if (full) {
      wall[row][col] = true
      v += placementScore(wall, row, col) + 0.4
    } else {
      // Unfinished lines carry over, but they clog the workbench.
      const share = line.count / (row + 1)
      v += share * (0.8 + 0.3 * placementScore(wall, row, col)) - 0.35 * (row + 1 - line.count)
    }
    const weight = full ? 1 : 0.4 * (line.count / (row + 1))
    let inCol = 0, inMotif = 0
    for (let r = 0; r < SIZE; r++) {
      if (wall[r][col]) inCol++
      if (wall[r][colFor(r, line.color)]) inMotif++
    }
    v += weight * (w.column * inCol + w.motif * inMotif + 0.12 * wall[row].filter(Boolean).length)
  })
  return v + floorPenalty(p) * 1.05
}

export function chooseMove(s: GameState, botId: string | undefined, rnd: () => number = Math.random): Move {
  const moves = legalMoves(s)
  const me = s.turn
  const bot = botById(botId)
  const w: Weights = bot.id === 'noor' ? { column: 0.6, motif: 0.15 } : { column: 0.35, motif: 0.3 }

  if (bot.level === 'Easy' && rnd() < 0.3) {
    const sane = moves.filter((m) => m.row !== FLOOR)
    const pool = sane.length ? sane : moves
    return pool[Math.floor(rnd() * pool.length)]
  }

  const base = appraise(s.players[me], w)
  const scored = moves.map((move) => {
    const next = applyMove(s, move)
    let value = appraise(next.players[me], w) - base
    if (bot.id === 'tara') value += next.last!.count * 0.7
    if (bot.level === 'Easy') value += (rnd() - 0.5) * 4
    return { move, value, next }
  }).sort((a, b) => b.value - a.value)

  if (bot.level === 'Hard' || bot.id === 'veer') {
    const bite = bot.level === 'Hard' ? 0.55 : 0.3
    for (const c of scored.slice(0, bot.level === 'Hard' ? 14 : 6)) {
      if (c.next.phase !== 'draft') continue
      const rival = c.next.players[c.next.turn]
      const rivalBase = appraise(rival, w)
      let best = -Infinity
      for (const r of legalMoves(c.next)) {
        if (!canPlace(rival, r.color, r.row)) continue
        const after = applyMove(c.next, r)
        best = Math.max(best, appraise(after.players[c.next.turn], w) - rivalBase)
      }
      c.value -= bite * best
    }
    const top = scored.slice(0, bot.level === 'Hard' ? 14 : 6)
    return top.reduce((a, b) => (b.value > a.value ? b : a)).move
  }
  return scored[0].move
}
