import { describe, expect, it } from 'vitest'
import {
  applyMove, canPlace, colFor, colorAt, COURTYARD, endRound, FLOOR, LAMP, legalMoves, newGame,
  placementScore, wallBonus, winners, type GameState,
} from '../src/game/engine.js'

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `P${i}`, kind: 'human' as const }))
const wall = (...cells: [number, number][]) => {
  const w = Array.from({ length: 5 }, () => Array(5).fill(false) as boolean[])
  cells.forEach(([r, c]) => (w[r][c] = true))
  return w
}
const inPlay = (s: GameState) =>
  s.bag.length + s.lid.length + s.center.length + s.plates.flat().length +
  s.players.reduce((n, p) => n + p.floor.filter((c) => c !== LAMP).length +
    p.lines.reduce((a, l) => a + (l?.count ?? 0), 0) + p.wall.flat().filter(Boolean).length, 0)

describe('setup', () => {
  it.each([[2, 5], [3, 7], [4, 9]])('%i players get %i plates of four', (n, plates) => {
    const s = newGame(seats(n), 1)
    expect(s.plates).toHaveLength(plates)
    expect(s.plates.every((p) => p.length === 4)).toBe(true)
    expect(inPlay(s)).toBe(100)
  })
  it('has every motif once per row and column', () => {
    for (let r = 0; r < 5; r++) {
      expect(new Set([0, 1, 2, 3, 4].map((c) => colorAt(r, c))).size).toBe(5)
      expect(new Set([0, 1, 2, 3, 4].map((c) => colorAt(c, r))).size).toBe(5)
      for (let k = 0; k < 5; k++) expect(colorAt(r, colFor(r, k))).toBe(k)
    }
  })
})

describe('drafting', () => {
  const base = () => {
    const s = newGame(seats(2), 3)
    s.turn = 0
    s.plates[0] = [1, 1, 1, 2]
    return s
  }
  it('takes one colour, pushes the rest to the courtyard and overflows to rubble', () => {
    const s = applyMove(base(), { src: 0, color: 1, row: 1 })
    expect(s.players[0].lines[1]).toEqual({ color: 1, count: 2 })
    expect(s.players[0].floor).toEqual([1])
    expect(s.center).toEqual([2])
    expect(s.turn).toBe(1)
  })
  it('gives the lamp to the first player into the courtyard', () => {
    let s = applyMove(base(), { src: 0, color: 1, row: 2 })
    s = applyMove(s, { src: COURTYARD, color: 2, row: 0 })
    expect(s.players[1].floor).toEqual([LAMP])
    expect(s.nextFirst).toBe(1)
    expect(s.lampInCenter).toBe(false)
  })
  it('keeps the lamp when the rubble is already full', () => {
    const s = base()
    s.center = [4]
    s.players[0].floor = [0, 0, 0, 0, 0, 0, 0]
    const n = applyMove(s, { src: COURTYARD, color: 4, row: 0 })
    expect(n.players[0].floor).toHaveLength(7)
    expect(n.players[0].floor).toContain(LAMP)
  })
  it('refuses mixed lines, full lines and motifs already on the wall', () => {
    const p = base().players[0]
    p.lines[1] = { color: 0, count: 1 }
    p.lines[2] = { color: 3, count: 3 }
    p.wall[0][colFor(0, 1)] = true
    expect(canPlace(p, 1, 1)).toBe(false)
    expect(canPlace(p, 3, 2)).toBe(false)
    expect(canPlace(p, 1, 0)).toBe(false)
    expect(canPlace(p, 1, FLOOR)).toBe(true)
    expect(() => applyMove(base(), { src: 0, color: 4, row: 0 })).toThrow()
  })
  it('never mutates the previous state', () => {
    const s = base()
    const before = JSON.stringify(s)
    applyMove(s, { src: 0, color: 1, row: 1 })
    expect(JSON.stringify(s)).toBe(before)
  })
})

describe('scoring', () => {
  it('scores lone tiles, runs and crossings', () => {
    expect(placementScore(wall([2, 2]), 2, 2)).toBe(1)
    expect(placementScore(wall([2, 1], [2, 2], [2, 3]), 2, 2)).toBe(3)
    expect(placementScore(wall([2, 1], [2, 2], [1, 2], [3, 2]), 2, 2)).toBe(5)
    expect(placementScore(wall([2, 0], [2, 2]), 2, 2)).toBe(1)
  })
  it('settles full lines, applies rubble and never goes below zero', () => {
    const s = newGame(seats(2), 5)
    s.phase = 'tiling'
    s.players[0].lines[1] = { color: 0, count: 2 }
    s.players[0].lines[3] = { color: 2, count: 2 }
    s.players[1].floor = [LAMP, 1, 1]
    const n = endRound(s)
    expect(n.players[0].score).toBe(1)
    expect(n.players[0].wall[1][colFor(1, 0)]).toBe(true)
    expect(n.players[0].lines[3]).toEqual({ color: 2, count: 2 })
    expect(n.players[1].score).toBe(0)
    expect(n.settled![1].penalty).toBe(-4)
  })
  it('awards row, column and motif bonuses', () => {
    const row = [0, 1, 2, 3, 4].map((c) => [0, c] as [number, number])
    const col = [0, 1, 2, 3, 4].map((r) => [r, 0] as [number, number])
    const motif = [0, 1, 2, 3, 4].map((r) => [r, colFor(r, 3)] as [number, number])
    expect(wallBonus(wall(...row)).total).toBe(2)
    expect(wallBonus(wall(...col)).total).toBe(7)
    expect(wallBonus(wall(...motif)).total).toBe(10)
  })
  it('ends the game on a finished row and breaks ties on rows', () => {
    const s = newGame(seats(2), 5)
    s.phase = 'tiling'
    for (let c = 0; c < 5; c++) if (c !== 0) s.players[0].wall[0][c] = true
    s.players[0].lines[0] = { color: colorAt(0, 0), count: 1 }
    const n = endRound(s)
    expect(n.phase).toBe('over')
    expect(n.players[0].score).toBe(7)
    n.players[1].score = 7
    expect(winners(n)).toEqual([0])
  })
})

describe('whole games', () => {
  it.each([2, 3, 4])('%i-player random games finish with all 100 tiles accounted for', (n) => {
    for (let g = 0; g < 15; g++) {
      let s = newGame(seats(n), g * 97 + n)
      let k = g + 1
      const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647)
      for (let i = 0; s.phase !== 'over'; i++) {
        if (i > 3000) throw new Error('game did not finish')
        if (s.phase === 'tiling') s = endRound(s)
        else {
          const all = legalMoves(s)
          const m = all.filter((x) => x.row !== FLOOR)
          const pool = m.length ? m : all
          s = applyMove(s, pool[Math.floor(rnd() * pool.length)])
        }
        expect(inPlay(s)).toBe(100)
      }
    }
  })
})

