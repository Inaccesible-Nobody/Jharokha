import { useLayoutEffect, useRef } from 'react'
import { COURTYARD, FLOOR, type GameState } from '../game/engine'
import { clink, crack } from '../audio'

type Origins = { taken: DOMRect[]; rest: { k: number; box: DOMRect }[]; last: GameState['last'] } | null

/** Flies tiles from where they were to where a move put them.
 *  Call the returned function with the move just before showing the new state. */
export function useFlights(s: GameState, me: number) {
  const origins = useRef<Origins>(null)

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

  return (m: GameState['last']) => {
    origins.current = null
    if (!m) return
    const all = [...document.querySelectorAll<HTMLElement>(`[data-src="${m.src}"]`)]
    const taken = all.filter((e) => Number(e.dataset.color) === m.color)
    if (taken.length === m.count) origins.current = {
      last: m, taken: taken.map((e) => e.getBoundingClientRect()),
      rest: m.src === COURTYARD ? [] : all.filter((e) => Number(e.dataset.color) !== m.color).map((e) => ({ k: Number(e.dataset.color), box: e.getBoundingClientRect() })),
    }
  }
}
