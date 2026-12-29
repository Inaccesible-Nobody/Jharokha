import type { CSSProperties } from 'react'
import { COURTYARD } from '../game/engine'
import { Sun, Tile } from './Board'

export interface Pick { src: number; color: number }
interface Props {
  plates: number[][]; center: number[]; lamp: boolean; names: string[]
  /** Tutorial only: the one set to point at. */
  cue?: Pick
  pick: Pick | null; canPick: boolean; onPick: (p: Pick) => void
}
/** The plates of tiles around the shared courtyard. */
export function Market({ plates, center, lamp, names, cue, pick, canPick, onPick }: Props) {
  const group = (src: number, tiles: number[]) => tiles.map((k, i) => {
    const on = pick?.src === src && pick.color === k
    const n = tiles.filter((x) => x === k).length
    return <button key={i} type="button" data-src={src} data-color={k} disabled={!canPick} aria-pressed={on}
      aria-label={`${n} ${names[k]} from ${src === COURTYARD ? 'the courtyard' : `plate ${src + 1}`}`}
      tabIndex={tiles.indexOf(k) === i ? 0 : -1}
      className={`pickable ${on ? 'on' : ''} ${cue?.src === src && cue.color === k ? 'cue' : ''}`} onClick={() => onPick({ src, color: k })}><Tile k={k} /></button>
  })
  // Rows the courtyard strip needs on upright screens, so the plates can make room.
  const loose = center.length + (lamp ? 1 : 0)
  const rows = Math.max(1, Math.ceil(loose / 11))
  return (
    <div className={`market n${plates.length}`} style={{ '--n': plates.length, '--rows': rows } as CSSProperties}>
      {plates.map((tiles, i) => {
        const t = (i / plates.length) * Math.PI * 2 - Math.PI / 2
        return <div key={i} className={`plate ${tiles.length ? '' : 'bare'}`} style={{ '--cx': Math.cos(t).toFixed(4), '--cy': Math.sin(t).toFixed(4) } as CSSProperties}>
          <span className="dish" style={{ backgroundImage: `var(--plate-${i % 3})`, transform: `rotate(${i * 47}deg)` }} />
          <div className="four">{group(i, tiles)}</div>
        </div>
      })}
      <div className={`courtyard ${center.length > 12 ? 'busy' : ''} ${loose > 9 ? 'snug' : ''}`} data-courtyard>
        {lamp && <Sun />}
        {group(COURTYARD, center)}
        {!center.length && !lamp && <span className="quiet">Courtyard</span>}
      </div>
    </div>
  )
}
