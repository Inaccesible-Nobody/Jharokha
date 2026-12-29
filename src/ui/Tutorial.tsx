import { useState } from 'react'
import { applyMove, colFor, COURTYARD, endRound, newGame, type GameState } from '../game/engine'
import { themeById } from '../art/themes'
import { usePrefs } from '../prefs'
import { chime, fanfare, pick as pickSound, wakeAudio } from '../audio'
import { Board } from './Board'
import { useFlights } from './flights'
import { Market, type Pick } from './Market'

/** A small arranged game: every tap below is a real move in it. */
function scene(): GameState {
  const s = newGame([{ name: 'You', kind: 'human' }, { name: 'Noor', kind: 'bot', botId: 'noor' }], 11)
  s.turn = 0
  s.plates = [[0, 0, 2, 4], [1, 1, 1, 3], [2, 2, 3, 4], [0, 1, 3, 4], [2, 3, 3, 4]]
  // Neighbours for the scoring step
  s.players[0].wall[1][colFor(1, 0) + 1] = true
  s.players[0].wall[2][colFor(1, 0)] = true
  return s
}
interface Step { title: string; text: string; take?: Pick; row?: number; settle?: number[]; show?: 'score' | 'bonus' }
const STEPS: Step[] = [
  { title: 'Tap the glowing tiles', text: 'You take every matching tile on a plate.', take: { src: 0, color: 0 } },
  { title: 'Tap the glowing row', text: 'Your two tiles fill it exactly.', row: 1 },
  { title: 'Now take from the middle', text: 'Leftovers land here. The first to take one also gets the sun: go first next round, but lose a point.', take: { src: COURTYARD, color: 2 } },
  { title: 'Start a longer row', text: 'You can fill it over several turns, with one design per row.', row: 2 },
  { title: 'Take all three', text: "Let's see what happens when tiles don't fit.", take: { src: 1, color: 1 } },
  { title: 'Drop them in the top row', text: 'It only has room for one.', row: 0 },
  { title: 'Tap a full row', text: 'The extra tiles became rubble, which loses points. When a round ends, each full row sends one tile to your wall.', settle: [0, 1] },
  { title: 'Build tiles side by side', text: 'A tile on its own scored 1. The one touching its neighbours scored 4.', show: 'score' },
  { title: "You're ready!", text: 'Full rows, columns and sets of five earn bonuses. The first full row across ends the game. Most points wins!', show: 'bonus' },
]

export function Tutorial({ onExit, onPlay }: { onExit: () => void; onPlay: () => void }) {
  const { theme } = usePrefs()
  const [step, setStep] = useState(0)
  const [s, setS] = useState(scene)
  const [pick, setPick] = useState<Pick | null>(null)
  const [misses, setMisses] = useState(0)
  const capture = useFlights(s, 0)
  const now = STEPS[step], last = step === STEPS.length - 1
  const rows = now.settle ?? (now.row === undefined ? [] : [now.row])

  const next = () => { setMisses(0); setStep(step + 1); if (step + 1 === STEPS.length - 1) fanfare() }
  const onPick = (p: Pick) => {
    if (p.src !== now.take?.src || p.color !== now.take.color) { setMisses(misses + 1); return }
    pickSound(); setPick(p); next()
  }
  const onRow = (row: number) => {
    if (!rows.includes(row)) return
    if (now.settle) {
      const done = endRound({ ...s, phase: 'tiling' })
      done.settled![0].placed.forEach((x, i) => chime(x.points, 0.1 + i * 0.38))
      setS(done)
    } else if (pick) {
      const after = applyMove(s, { ...pick, row })
      after.turn = 0
      capture(after.last)
      setS(after); setPick(null)
    }
    next()
  }
  const focus = now.take ? 'market' : rows.length ? 'rows' : now.show
  return (
    <main className={`game learn ring focus-${focus}`} onPointerDown={wakeAudio}>
      <header className="bar">
        <button className="textlink" onClick={onExit}>Exit</button>
        <ol className="dots" aria-label={`Step ${step + 1} of ${STEPS.length}`}>{STEPS.map((_, i) => <li key={i} className={i < step ? 'done' : i === step ? 'now' : ''} />)}</ol>
      </header>
      <section className="lesson" aria-live="polite">
        <h2 key={`${step}-${misses}`} className={misses ? 'again' : ''}>{now.title}</h2>
        <p>{now.text}</p>
        {now.show && <div className="steps"><button className="primary" onClick={last ? onPlay : next}>{last ? 'Play a game' : 'Next'}</button></div>}
      </section>
      <section className="table" aria-label="Plates and courtyard">
        <Market plates={s.plates} center={s.center} lamp={s.lampInCenter} names={themeById(theme).tiles.map((t) => t.name)} cue={now.take} pick={pick} canPick={!!now.take} onPick={onPick} />
      </section>
      <section className="mine" aria-label="Your board">
        <Board player={s.players[0]} seat={0} settled={now.show === 'score' ? s.settled?.[0] : null} legal={rows.length ? (r) => rows.includes(r) : undefined} onRow={onRow} />
      </section>
    </main>
  )
}
