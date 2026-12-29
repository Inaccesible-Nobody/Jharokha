import { colorAt, FLOOR, LAMP, PENALTIES, SIZE, type Player, type Settled } from '../game/engine'
import { archPath } from '../art/arch'

export const Tile = ({ k, className = '', style, ...rest }: { k: number; className?: string } & React.HTMLAttributes<HTMLSpanElement>) =>
  <span className={`tile ${className}`} style={{ backgroundImage: `var(--tile-${k})`, ...style }} {...rest} />

export const Lamp = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 40 40" className="lamp" role="img" aria-label="First-player lamp" {...p}>
    <defs><radialGradient id="flame" cx=".5" cy=".7"><stop offset="0" stopColor="#fffbe0" /><stop offset=".5" stopColor="#ffc24a" /><stop offset="1" stopColor="#e4621b" /></radialGradient>
      <linearGradient id="clay" x2="0" y2="1"><stop stopColor="#d98044" /><stop offset="1" stopColor="#7a3118" /></linearGradient></defs>
    <circle cx="20" cy="16" r="14" fill="#ffb74a" opacity=".28" />
    <path d="M20 3q8 10 4.400 17q-4.400 5-8.800 0Q12 13 20 3z" fill="url(#flame)" />
    <path d="M4 21q16 6 32 0q-2 14-16 14T4 21z" fill="url(#clay)" /><ellipse cx="20" cy="22" rx="15" ry="3" fill="#4d1c0d" />
    <path d="M9 28q11 5 22 0" stroke="#f4d08a" strokeWidth="1.600" fill="none" strokeDasharray=".1 3.300" strokeLinecap="round" />
  </svg>
)

const arch = (() => {
  // Three linked openings above the wall
  let d = 'M0 0H300V40H0Z'
  for (let i = 0; i < 3; i++) d += archPath(6 + i * 98, 7, 92, 60, 36, 7)
  return d
})()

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
          {!mini && <svg className="cornice" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden><path d={arch} fillRule="evenodd" /></svg>}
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
          {!mini && <span className="benchtitle">Workbench</span>}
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
          {p.floor[i] === undefined ? !mini && <small>{v}</small> : p.floor[i] === LAMP ? <Lamp /> : <Tile k={p.floor[i]} />}
        </span>)}
      </Row>
    </div>
  )
}
