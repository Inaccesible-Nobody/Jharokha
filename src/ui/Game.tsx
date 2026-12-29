import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { canPlace, COURTYARD, FLOOR, LAMP, winners, type GameState, type Move } from '../game/engine'
import { themeById } from '../art/themes'
import { prefs, usePrefs } from '../prefs'
import { chime, clink, crack, fanfare, pick as pickSound, wakeAudio } from '../audio'
import { Board, Sun } from './Board'
import { Market, type Pick } from './Market'
import { Face } from './Face'
import { SoundToggles } from './Styles'

interface Props {
  state: GameState; me: number; onMove: (m: Move) => void; onExit: () => void
  onAgain?: () => void; clock?: number | null; error?: string; leaveWarning?: boolean
}
type Origins = { taken: DOMRect[]; rest: { k: number; box: DOMRect }[]; last: GameState['last'] } | null

// Room for every player's board at full size; smaller screens show rivals in miniature.
const roomy = matchMedia('(orientation: landscape) and (min-width: 900px) and (min-height: 561px)')
const useRoomy = () => useSyncExternalStore((f) => { roomy.addEventListener('change', f); return () => roomy.removeEventListener('change', f) }, () => roomy.matches)

export function Game({ state, me, onMove, onExit, onAgain, clock, error, leaveWarning }: Props) {
  const { theme } = usePrefs()
  const wide = useRoomy()
  const [shown, setShown] = useState(state)
  const [pick, setPick] = useState<Pick | null>(null)
  const [sheet, setSheet] = useState<'menu' | number | null>(null)
  const [results, setResults] = useState(false)
  const origins = useRef<Origins>(null)
  const names = themeById(theme).tiles.map((t) => t.name)
  const s = shown
  const mine = s.phase === 'draft' && s.turn === me && state.version === s.version
  const player = s.players[me]

  // Note where the tiles are before the new state replaces them.
  useEffect(() => {
    if (state === shown) return
    const m = state.last
    origins.current = null
    if (m && state.version > shown.version) {
      const all = [...document.querySelectorAll<HTMLElement>(`[data-src="${m.src}"]`)]
      const taken = all.filter((e) => Number(e.dataset.color) === m.color)
      if (taken.length === m.count) origins.current = {
        last: m, taken: taken.map((e) => e.getBoundingClientRect()),
        rest: m.src === COURTYARD ? [] : all.filter((e) => Number(e.dataset.color) !== m.color).map((e) => ({ k: Number(e.dataset.color), box: e.getBoundingClientRect() })),
      }
    }
    setPick(null)
    setShown(state)
  }, [state, shown])

  // Fly clones from the old places to the new ones.
  useLayoutEffect(() => {
    const o = origins.current
    origins.current = null
    if (!o?.last || document.hidden) return
    const { player: who, row, color } = o.last
    const p = s.players[who]
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const board = document.querySelector(`[data-board="${who}"]`)
    const cell = (line: number, i: number) => board?.querySelector<HTMLElement>(`[data-line="${line}"] [data-i="${i}"] .tile`)
    const targets: HTMLElement[] = []
    if (row !== FLOOR) for (let i = (p.lines[row]?.count ?? 0) - 1; i >= 0 && targets.length < o.taken.length; i--) { const c = cell(row, i); if (c) targets.unshift(c) }
    const spill = [...p.floor.keys()].filter((i) => p.floor[i] === color).map((i) => cell(FLOOR, i)).filter((x): x is HTMLElement => !!x)
    // Only the newest tiles belong to this move.
    const line = p.lines[row]
    const over = row === FLOOR ? o.taken.length : Math.max(0, o.taken.length - (line ? targets.length : 0))
    const fits = row === FLOOR ? 0 : o.taken.length - Math.min(over, spill.length)
    const dest = [...targets.slice(-fits || targets.length), ...spill.slice(-Math.min(over, spill.length) || spill.length)]
    const yard = [...document.querySelectorAll<HTMLElement>('[data-courtyard] [data-src]')]
    const used = new Set<HTMLElement>()
    const trips: { k: number; from: DOMRect; to: HTMLElement; wait: number }[] = o.taken.flatMap((from, i) => (dest[i] ? [{ k: color, from, to: dest[i], wait: i * 60 }] : []))
    for (const r of o.rest) {
      const to = yard.filter((e) => Number(e.dataset.color) === r.k && !used.has(e)).at(-1)
      if (to) { used.add(to); trips.push({ k: r.k, from: r.box, to, wait: 80 }) }
    }
    if (still) { clink(); return }
    for (const { k, from, to, wait } of trips) {
      const b = to.getBoundingClientRect()
      const fly = document.createElement('span')
      fly.className = 'tile flying'
      fly.style.cssText = `background-image:var(--tile-${k});left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`
      document.body.append(fly)
      const dx = from.left + from.width / 2 - b.left - b.width / 2, dy = from.top + from.height / 2 - b.top - b.height / 2, z = from.width / b.width
      const opts = { duration: 520, delay: wait, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'both' as const }
      fly.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${z})` },
        { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 26}px) scale(${(z + 1) / 2 * 1.22}) rotate(5deg)`, offset: 0.5 },
        { transform: 'none' },
      ], opts).finished.then(() => fly.remove(), () => fly.remove())
      to.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 520 + wait })
      clink((520 + wait) / 1000 - 0.03)
    }
    if (over > 0 && who === me) setTimeout(crack, 640)
  }, [s, me])

  // Round scoring sounds, results and progress.
  useEffect(() => {
    const mineSettled = s.settled?.[me]
    if (mineSettled) mineSettled.placed.forEach((x, i) => chime(x.points, 0.1 + i * 0.38))
    if (s.phase !== 'over') { setResults(false); return }
    const t = setTimeout(() => { setResults(true); fanfare() }, 2400)
    return () => clearTimeout(t)
  }, [s, me])
  const finished = s.phase === 'over'
  useEffect(() => {
    if (!finished) return
    const p = prefs.get()
    prefs.set({ games: p.games + 1, wins: p.wins + (winners(s).includes(me) ? 1 : 0), best: Math.max(p.best, s.players[me].score) })
    // Counted once, when the game finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPick(null); setSheet(null) } }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [])

  const legal = pick && mine ? (row: number) => canPlace(player, pick.color, row) : undefined
  const settled = s.settled
  // Someone has already filled the line that completes a row of their wall.
  const lastRound = s.phase === 'over' || s.players.some((p) => p.wall.some((w, r) => w.filter(Boolean).length === 4 && p.lines[r]?.count === r + 1))
  const note = s.phase === 'tiling' ? 'Setting the finished rows'
    : finished ? 'The wall is complete'
    : settled && !pick ? roundNote(settled[me])
    : mine ? (pick ? 'Now choose a glowing row, or the rubble' : 'Your turn: tap a tile to take its set')
    : `${s.players[s.turn].name} is choosing`

  return (
    <main className={`game p${s.players.length} ${wide ? 'wide' : ''} ${wide && s.players.length > 2 ? '' : 'ring'}`} onPointerDown={wakeAudio}>
      <header className="bar">
        <button className="menubtn" onClick={() => setSheet('menu')} aria-label="Game menu"><svg viewBox="0 0 24 24" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" /></svg></button>
        <p className={`note ${mine ? 'yours' : ''}`} role="status">{note}</p>
        <span className="round">{lastRound ? 'Last round' : `Round ${s.round} of ${Math.max(5, s.round)}${s.round < 5 ? '+' : ''}`}</span>
      </header>
      <section className="rivals" aria-label="Rivals">
        {s.players.map((p, i) => i !== me && (wide
          ? <article key={i} className={`seat ${s.turn === i && s.phase === 'draft' ? 'active' : ''}`} aria-label={`${p.name}'s board`}>
            <div className="who"><Face botId={p.botId} name={p.name} /><b>{p.name}</b>{p.floor.includes(LAMP) && <Sun />}<strong key={p.score}>{p.score}</strong></div>
            <Board player={p} seat={i} settled={settled?.[i]} />
          </article>
          : <button key={i} className={`rival ${s.turn === i && s.phase === 'draft' ? 'active' : ''}`} onClick={() => setSheet(i)} aria-label={`${p.name}, ${p.score} points. View board`}>
            <span className="who"><Face botId={p.botId} name={p.name} /><b>{p.name}</b><strong key={p.score}>{p.score}</strong></span>
            <Board player={p} seat={i} mini settled={settled?.[i]} />
          </button>
        ))}
      </section>
      <section className="table" aria-label="Plates and courtyard">
        <Market plates={s.plates} center={s.center} lamp={s.lampInCenter} names={names} pick={pick} canPick={mine}
          onPick={(p) => { pickSound(); setPick((x) => (x?.src === p.src && x.color === p.color ? null : p)) }} />
      </section>
      <section className={`mine seat ${mine ? 'active' : ''}`} aria-label="Your board">
        <div className="who"><Face name={player.name} botId={player.botId} /><b>{player.name}</b>
          {player.floor.includes(LAMP) && <Sun />}
          {clock != null && <Clock ms={clock} version={state.version} />}
          <strong key={player.score}>{player.score}</strong></div>
        <Board player={player} seat={me} settled={settled?.[me]} legal={legal} onRow={(row) => pick && onMove({ ...pick, row })} />
      </section>
      {error && <p className="toast" role="alert">{error}</p>}
      {sheet !== null && <Sheet onClose={() => setSheet(null)}>
        {sheet === 'menu' ? <>
          <h2>Paused</h2><p className="hint">A game lasts at least 5 rounds. It ends after the round in which someone completes a row across their wall.</p><p className="hint">Final bonuses: 2 points for each full row, 7 for each full column, and 10 for each motif with all five tiles set.</p><SoundToggles />
          <button className="primary" onClick={() => setSheet(null)}>Keep playing</button>
          <button className="secondary" onClick={onExit}>{leaveWarning ? 'Leave game' : 'Save and exit'}</button>
          {leaveWarning && <p className="hint">If you leave, a bot takes your seat and you can't return.</p>}
        </> : <>
          <h2>{s.players[sheet].name}</h2><p className="hint">{s.players[sheet].score} points</p>
          <Board player={s.players[sheet]} seat={-9} />
          <button className="secondary" onClick={() => setSheet(null)}>Close</button>
        </>}
      </Sheet>}
      {results && s.phase === 'over' && <Results s={s} me={me} onAgain={onAgain} onExit={onExit} />}
    </main>
  )
}

function roundNote(x: { placed: { points: number }[]; penalty: number }) {
  const gain = x.placed.reduce((a, b) => a + b.points, 0)
  if (!gain && !x.penalty) return 'No tiles set this round'
  return `You scored ${gain}${x.penalty ? `, minus ${-x.penalty} for rubble` : ''}`
}
function Clock({ ms, version }: { ms: number; version: number }) {
  const [left, setLeft] = useState(ms)
  useEffect(() => {
    const end = Date.now() + ms
    const tick = () => setLeft(Math.max(0, end - Date.now()))
    tick()
    const t = setInterval(tick, 500)
    return () => clearInterval(t)
  }, [ms, version])
  return left < 30_000 ? <small className="clock">{Math.ceil(left / 1000)}s left this turn</small> : null
}
function Sheet({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); return () => was?.focus?.() }, [])
  return <div className="veil" onClick={(e) => e.target === e.currentTarget && onClose?.()}><div className="sheet" role="dialog" aria-modal="true" tabIndex={-1} ref={box}>{children}</div></div>
}
function Results({ s, me, onAgain, onExit }: { s: GameState; me: number; onAgain?: () => void; onExit: () => void }) {
  const best = winners(s)
  const order = s.players.map((_, i) => i).sort((a, b) => Number(best.includes(b)) - Number(best.includes(a)) || s.players[b].score - s.players[a].score)
  return <Sheet>
    <h2>{best.includes(me) ? (best.length > 1 ? 'A shared victory' : 'The palace is yours') : `${best.map((i) => s.players[i].name).join(' and ')} wins`}</h2>
    <table className="results"><thead><tr><th scope="col">Player</th><th scope="col">Rows</th><th scope="col">Columns</th><th scope="col">Motifs</th><th scope="col">Total</th></tr></thead>
      <tbody>{order.map((i) => { const b = s.bonuses![i]; return <tr key={i} className={i === me ? 'you' : ''}>
        <th scope="row"><Face botId={s.players[i].botId} name={s.players[i].name} />{s.players[i].name}</th>
        <td>+{b.rows * 2}</td><td>+{b.columns * 7}</td><td>+{b.motifs * 10}</td><td><strong>{s.players[i].score}</strong></td></tr> })}</tbody></table>
    {onAgain ? <button className="primary" onClick={onAgain}>Play again</button> : <p className="hint">The host can start another game.</p>}
    <button className="secondary" onClick={onExit}>Back to the courtyard</button>
  </Sheet>
}
