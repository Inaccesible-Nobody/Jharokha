import { useState } from 'react'
import { applyMove, canPlace, colFor, endRound, FLOOR, newGame, type GameState } from '../game/engine'
import { themeById } from '../art/themes'
import { usePrefs } from '../prefs'
import { chime, clink, crack, fanfare, wakeAudio } from '../audio'
import { Board } from './Board'
import { Market, type Pick } from './Market'

/** A small arranged game so each lesson shows exactly one idea. */
function scene(): GameState {
  const s = newGame([{ name: 'You', kind: 'human' }, { name: 'Noor', kind: 'bot', botId: 'noor' }], 11)
  s.turn = 0
  s.plates = [[0, 0, 2, 4], [1, 1, 1, 3], [2, 2, 3, 4], [0, 1, 3, 4], [2, 3, 3, 4]]
  return s
}
interface Step { title: string; text: string; want?: 'pick' | 'row'; ok?: (p: Pick | null, row?: number) => boolean; nudge?: string }
const STEPS: Step[] = [
  { title: 'Your goal', text: 'Fill your palace wall with tiles and earn the most points. On the left is your wall. The rows to its right are your workbench, where tiles wait until a row is full.' },
  { title: 'Take a set', text: 'On your turn, take every tile of one motif from a single plate. The first plate holds two “{tile}” tiles. Tap one of them.', want: 'pick', ok: (p) => p?.src === 0 && p.color === 0, nudge: 'Tap one of the two matching tiles on the first plate.' },
  { title: 'Place the set', text: 'The whole set goes in one workbench row, and a row holds only one motif. Put your two tiles in the second row to fill it exactly.', want: 'row', ok: (_, r) => r === 1, nudge: 'The second row has exactly two spaces.' },
  { title: 'The courtyard', text: 'The tiles you left behind slid into the courtyard. Anyone can take a set from there. The first to do so also takes the sun tile: they start the next round, but the sun fills a rubble space.' },
  { title: 'Mind the rubble', text: "Tiles that don't fit fall into the rubble and cost points. Take the three matching tiles from the second plate and put them in the first row to see it happen.", want: 'pick', ok: (p) => p?.src === 1 && p.color === 1, nudge: 'Take the set of three from the second plate.' },
  { title: 'Mind the rubble', text: 'Now choose the first row. It has room for only one.', want: 'row', ok: (_, r) => r === 0, nudge: 'Choose the first row for this example.' },
  { title: 'Mind the rubble', text: 'Two tiles broke, costing 1 point each at the end of the round. The more rubble you collect, the more each piece costs.' },
  { title: 'Setting the wall', text: 'When every tile is taken, each full row sends one tile to its matching place on the wall. A tile alone scores 1. If it touches others, it scores the length of each line it joins, across and down.' },
  { title: 'Finishing', text: 'The game lasts at least five rounds, and ends after the round in which someone completes a row across the wall. Bonuses: 2 points for each full row, 7 for each full column, and 10 for setting all five of one motif.' },
]
const LAST = STEPS.length - 1

export function Tutorial({ onExit, onPlay }: { onExit: () => void; onPlay: () => void }) {
  const { theme } = usePrefs()
  const [step, setStep] = useState(0)
  const [s, setS] = useState(scene)
  const [pick, setPick] = useState<Pick | null>(null)
  const [nudge, setNudge] = useState('')
  const now = STEPS[step]

  const go = (n: number) => {
    setNudge(''); setStep(n)
    if (n === 7) {
      // Skip ahead to the end of a round, with neighbours already on the wall.
      const t = structuredClone(s)
      t.phase = 'tiling'
      t.players[0].wall[1][colFor(1, 0) + 1] = true
      t.players[0].wall[2][colFor(1, 0)] = true
      const done = endRound(t)
      setS(done)
      done.settled![0].placed.forEach((x, i) => chime(x.points, 0.1 + i * 0.38))
    }
    if (n === LAST) fanfare()
  }
  const onPick = (p: Pick) => {
    if (now.want !== 'pick') return
    if (!now.ok!(p)) { setNudge(now.nudge!); return }
    clink(); setPick(p); go(step + 1)
  }
  const onRow = (row: number) => {
    if (now.want !== 'row' || !pick) return
    if (!now.ok!(pick, row)) { setNudge(now.nudge!); return }
    const next = applyMove(s, { ...pick, row })
    next.turn = 0
    row === 0 ? crack() : clink()
    setS(next); setPick(null); go(step + 1)
  }
  return (
    <main className="game learn ring" onPointerDown={wakeAudio}>
      <header className="bar"><button className="textlink" onClick={onExit}>Exit</button><p className="note">How to play</p><span className="round">{step + 1} of {STEPS.length}</span></header>
      <section className="lesson" aria-live="polite">
        <h2>{now.title}</h2><p>{now.text.replace('{tile}', themeById(theme).tiles[0].name)}</p>
        {nudge && <p className="nudge">{nudge}</p>}
        <div className="steps">
          {step > 0 && !now.want && step < LAST && ![3, 6, 7].includes(step) && <button className="secondary" onClick={() => go(step - 1)}>Back</button>}
          {!now.want && step < LAST && <button className="primary" onClick={() => go(step + 1)}>Next</button>}
          {step === LAST && <button className="primary" onClick={onPlay}>Play a game</button>}
        </div>
      </section>
      <section className={`table ${now.want === 'pick' ? 'spot' : ''}`} aria-label="Plates and courtyard">
        <Market plates={s.plates} center={s.center} lamp={s.lampInCenter} names={themeById(theme).tiles.map((t) => t.name)} pick={pick} canPick={now.want === 'pick'} onPick={onPick} />
      </section>
      <section className="mine" aria-label="Your board">
        <Board player={s.players[0]} seat={0} settled={step === 7 ? s.settled?.[0] : null}
          legal={now.want === 'row' && pick ? (r) => r !== FLOOR && canPlace(s.players[0], pick.color, r) : undefined} onRow={onRow} />
      </section>
    </main>
  )
}
