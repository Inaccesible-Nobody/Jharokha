import { BONUS, colFor, colorAt, FLOOR, LAMP, PENALTIES, SIZE, type Player, type Settled, wallBonus } from '../game/engine'

export const Tile = ({ k, className = '', style, ...rest }: { k: number; className?: string } & React.HTMLAttributes<HTMLSpanElement>) =>
  <span className={`tile ${className}`} style={{ backgroundImage: `var(--tile-${k})`, ...style }} {...rest} />

/** First-player marker: the same gold sun in every tile style. */
export const Sun = () => <span className="tile sun" role="img" aria-label="Sun tile: plays first next round" />

/** End-of-game bonuses, lit once this wall has earned them. */
function Bonuses({ wall }: { wall: boolean[][] }) {
  const won = wallBonus(wall)
  const items = [
    { points: BONUS.row, got: won.rows, label: 'full row', on: (r: number) => r === 2 },
    { points: BONUS.column, got: won.columns, label: 'full column', on: (_: number, c: number) => c === 2 },
    { points: BONUS.motif, got: won.motifs, label: 'motif with all five tiles set', on: (r: number, c: number) => colFor(r, 0) === c },
  ]
  return <ul className="bonuses" aria-label="Bonus points at the end of the game">
    {items.map((b) => <li key={b.label} className={b.got ? 'got' : ''} title={`${b.points} points for each ${b.label}`} aria-label={`${b.points} points for each ${b.label}${b.got ? `, ${b.got} earned` : ''}`}>
      <svg viewBox="0 0 50 50" aria-hidden>{Array.from({ length: 25 }, (_, i) => <rect key={i} x={(i % 5) * 10 + 1} y={Math.floor(i / 5) * 10 + 1} width="8" height="8" rx="1.5" className={b.on(Math.floor(i / 5), i % 5) ? 'on' : ''} />)}</svg>
      <b aria-hidden>+{b.points}</b>
    </li>)}
  </ul>
}

interface Props {
  player: Player
  seat: number
  settled?: Settled | null
  legal?: (row: number) => boolean
  onRow?: (row: number) => void
  mini?: boolean
}
export function Board({ player: p, seat, settled, legal, onRow, mini }: Props) {
  const fresh = (r: number, c: number) => settled?.placed.findIndex((x) => x.row === r && x.col === c) ?? -1
  const choosing = !!legal
  const Row = onRow && !mini ? 'button' : 'div'
  return (
    <div className={`board ${mini ? 'mini' : ''} ${choosing ? 'choosing' : ''}`} data-board={seat}>
      <div className="walls">
        <div className="wall">
          <div className="wallgrid" role="img" aria-label={`${p.name}'s wall: ${p.wall.flat().filter(Boolean).length} of 25 tiles set`}>
            {p.wall.map((row, r) => row.map((on, c) => {
              const f = fresh(r, c)
              return <span key={`${r}${c}`} className={`niche ${on ? 'set' : ''}`}>
                <Tile k={colorAt(r, c)} className={f >= 0 ? 'fresh' : ''} style={f >= 0 ? { animationDelay: `${f * 380}ms` } : undefined} />
                {f >= 0 && !mini && <i className="gain" style={{ animationDelay: `${f * 380 + 150}ms` }}>+{settled!.placed[f].points}</i>}
              </span>
            }))}
          </div>
        </div>
        <div className="benches">
          {Array.from({ length: SIZE }, (_, r) => {
            const line = p.lines[r], ok = legal?.(r)
            return <Row key={r} className={`bench ${ok ? 'ok' : ''}`} data-line={r}
              {...(Row === 'button' ? { type: 'button' as const, disabled: !ok, onClick: () => onRow!(r), 'aria-label': `Row ${r + 1}, ${line?.count ?? 0} of ${r + 1} filled` } : {})}>
              {Array.from({ length: r + 1 }, (_, i) => <span key={i} className="niche" data-i={i}>{line && i < line.count && <Tile k={line.color} />}</span>)}
            </Row>
          })}
          {!mini && <Bonuses wall={p.wall} />}
        </div>
      </div>
      <Row className={`rubble ${legal?.(FLOOR) ? 'ok' : ''}`} data-line={FLOOR}
        {...(Row === 'button' ? { type: 'button' as const, disabled: !legal?.(FLOOR), onClick: () => onRow!(FLOOR), 'aria-label': `Rubble, ${p.floor.length} of 7 filled` } : {})}>
        {!mini && <span className="rubbletitle">Rubble</span>}
        {PENALTIES.map((v, i) => <span key={i} className="niche" data-i={i}>
          {p.floor[i] === undefined ? !mini && <small>{v}</small> : p.floor[i] === LAMP ? <Sun /> : <Tile k={p.floor[i]} />}
        </span>)}
      </Row>
    </div>
  )
}
