import { useEffect, useState } from 'react'
import { applyMove, endRound, isLegal, newGame, type GameState, type Move, type Seat } from '../game/engine'
import { chooseMove } from '../game/bots'

const KEY = 'jharokha:solo'
const read = (): GameState | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { return null } }
export const hasSaved = () => { const s = read(); return !!s && s.phase !== 'over' }
export const clearSaved = () => { try { localStorage.removeItem(KEY) } catch { /* storage blocked */ } }

export function useLocalGame(active: boolean) {
  const [state, setState] = useState<GameState | null>(null)
  useEffect(() => {
    if (!active || !state) return
    try {
      if (state.phase === 'over') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, JSON.stringify(state))
    } catch { /* storage blocked: play on without saving */ }
    const settle = state.settled ? 2600 : 0
    let t = 0
    if (state.phase === 'tiling') t = window.setTimeout(() => setState(endRound(state)), 1000)
    else if (state.phase === 'draft' && state.players[state.turn].kind === 'bot')
      t = window.setTimeout(() => setState(applyMove(state, chooseMove(state, state.players[state.turn].botId))), settle + 1100)
    return () => clearTimeout(t)
  }, [state, active])
  return {
    state,
    start: (seats: Seat[]) => setState(newGame(seats, (Math.random() * 2 ** 31) | 0)),
    resume: () => setState(read()),
    move: (m: Move) => setState((s) => (s && s.players[s.turn].kind === 'human' && isLegal(s, m) ? applyMove(s, m) : s)),
  }
}
