import { colorAt, FLOOR, LAMP, PENALTIES, SIZE, type Player, type Settled } from '../game/engine'

export const Tile = ({ k, className = '', style, ...rest }: { k: number; className?: string } & React.HTMLAttributes<HTMLSpanElement>) =>
  <span className={`tile ${className}`} style={{ backgroundImage: `var(--tile-${k})`, ...style }} {...rest} />

/** First-player marker: the same gold sun in every tile style. */
export const Sun = () => <span className="tile sun" role="img" aria-label="Sun tile: plays first next round" />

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
