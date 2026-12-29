import { applyMove, endRound, newGame, winners } from '../src/game/engine.js'
import { chooseMove } from '../src/game/bots.js'

/** Share of games won by bot `a` against bot `b`, seats alternating. */
export function winRate(a: string, b: string, games: number) {
  let k = 42
  const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647)
  let wins = 0
  for (let g = 0; g < games; g++) {
    const ids = g % 2 ? [a, b] : [b, a]
    let s = newGame(ids.map((botId) => ({ name: botId, kind: 'bot' as const, botId })), g * 31 + 7)
    while (s.phase !== 'over') s = s.phase === 'tiling' ? endRound(s) : applyMove(s, chooseMove(s, ids[s.turn], rnd))
    const w = winners(s)
    if (w.includes(ids.indexOf(a))) wins += 1 / w.length
  }
  return wins / games
}
