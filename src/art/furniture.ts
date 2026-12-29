// Offline painter for everything around the tiles: cloth, wall, workbench,
// courtyard basin and page borders. Saved to public/art by bake().
import { archPath } from './arch'
import { flower, plant, stamp, vine, type Bloom } from './botany'
import { gouache } from './gouache'
import { blurMap, fbm, hash, light, renderStone, smooth } from './render'

export interface Craft { cloth: string; print: string; print2: string; page: string; line: string; wood: [number, number, number]; bloom: Bloom }
export const CRAFTS: Record<string, Craft> = {
  mughal: { cloth: '#7c2a26', print: '#c9714f', print2: '#4d1519', page: '#331019', line: '#cf9a45', wood: [92, 50, 30],
    bloom: { petal: '#c8392f', tip: '#f09a72', heart: '#e5b04c', leaf: '#4d8a55', leaf2: '#7dac62', ink: '#2a0d12', shape: 'cusp', n: 5 } },
  jaipur: { cloth: '#a4503f', print: '#dd9b78', print2: '#6d2a2a', page: '#142550', line: '#d9b35c', wood: [84, 52, 38],
    bloom: { petal: '#4f82d4', tip: '#d5e6f7', heart: '#efbe45', leaf: '#239a98', leaf2: '#6cc3b4', ink: '#0d1737', shape: 'petal', n: 8 } },
  kutch: { cloth: '#1f2a4f', print: '#a5323f', print2: '#0d1430', page: '#3d0f2c', line: '#e6b04a', wood: [98, 48, 26],
    bloom: { petal: '#e0457c', tip: '#ffd272', heart: '#e6eef2', leaf: '#1d9088', leaf2: '#8dbb43', ink: '#260817', shape: 'drop', n: 7 } },
  kerala: { cloth: '#274a2c', print: '#8c9a45', print2: '#142a1a', page: '#2c1710', line: '#deaa3f', wood: [70, 38, 24],
    bloom: { petal: '#d4582a', tip: '#f7ce7c', heart: '#f2cf72', leaf: '#5b8f35', leaf2: '#a5bf55', ink: '#1c0d08', shape: 'cusp', n: 6 } },
}
const make = (w: number, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!] as const }
const heights = (c: HTMLCanvasElement) => { const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; return Float32Array.from({ length: c.width * c.height }, (_, i) => d[i * 4] / 255) }

/** Block-printed cloth: two impressions, slightly out of register, thin ink in places. */
export function cloth(k: Craft) {
  const S = 768, [c, g] = make(S)
  g.fillStyle = k.cloth; g.fillRect(0, 0, S, S)
  const impression = (dx: number, dy: number, color: string, alpha: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const [ink, q] = make(S)
    for (let i = 0; i < 18; i++) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const col = i % 3, row = (i / 3) | 0
      q.save(); q.translate((col + (row % 2 ? 0.5 : 0)) * 256 + 64 + dx + ox, row * 128 + 64 + dy + oy)
      q.rotate(Math.sin(i * 5.7) * 0.06); if (row % 2) q.scale(-1, 1); draw(q); q.restore()
    }
    const d = q.getImageData(0, 0, S, S)
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const p = (y * S + x) * 4
      d.data[p + 3] *= smooth(0.16, 0.46, fbm((x / S) * 24, (y / S) * 24, 3, 24)) * (hash(x, y) > 0.1 ? 1 : 0.55)
    }
    q.putImageData(d, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, S, S)
    g.globalAlpha = alpha; g.drawImage(ink, 0, 0); g.globalAlpha = 1
  }
  // First block lays down the shapes, second the fine outlines.
  const clear = 'rgba(0,0,0,0)'
  const one = (fill: string, ink: string): Bloom => ({ petal: fill, tip: fill, heart: fill, leaf: fill, leaf2: fill, ink, shape: k.bloom.shape, n: k.bloom.n })
  impression(4, 3, k.print2, 0.8, (q) => { q.translate(0, 56); plant(q, 120, one('#000', '#000'), 3) })
  impression(0, 0, k.print, 0.62, (q) => { q.translate(0, 56); plant(q, 120, one(clear, '#000'), 3) })
  impression(128, 0, k.print, 0.42, (q) => { for (let i = 0; i < 8; i++) stamp(q, 'petal', 0, 0, 11, 5, (i * Math.PI) / 4, '#000') })
  gouache(c, { tile: true, wobble: 2.5, pool: 0.25, patch: 0.42, grain: 0.13 })
  return c
}

/** A painted page border, cut into nine for CSS border-image. */
export function folio(k: Craft, pale: boolean) {
  const S = 480, B = 72, [c, g] = make(S)
  if (pale) { const p = g.createPattern(renderStone('marble'), 'repeat')!; g.fillStyle = p } else g.fillStyle = k.page
  g.fillRect(0, 0, S, S)
  const b = k.bloom, L = S - B * 2
  for (let i = 0; i < 4; i++) {
    g.save(); g.translate(S / 2, S / 2); g.rotate((i * Math.PI) / 2); g.translate(-S / 2, -S / 2)
    g.fillStyle = pale ? 'rgba(255,248,228,.55)' : 'rgba(255,220,170,.06)'; g.fillRect(12, 12, S - 24, B - 26)
    g.save(); g.translate(B, B / 2); vine(g, L, 9, 3, b, 26); g.restore()
    g.restore()
  }
  for (const [x, y] of [[B / 2, B / 2], [S - B / 2, B / 2], [B / 2, S - B / 2], [S - B / 2, S - B / 2]]) {
    for (let i = 0; i < 4; i++) stamp(g, 'leaf', x, y, 27, 13, Math.PI / 4 + (i * Math.PI) / 2, b.leaf, b.ink)
    flower(g, x, y, 18, 0.2, b)
  }
  const rule = (o: number, w: number, color: string) => { g.strokeStyle = color; g.lineWidth = w; g.strokeRect(o, o, S - o * 2, S - o * 2) }
  rule(5, 6, pale ? '#8e2a2c' : k.line); rule(12, 2, pale ? '#c1954a' : k.bloom.ink)
  rule(B - 11, 5, pale ? '#c1954a' : k.line); rule(B - 4, 2, pale ? '#8e2a2c' : k.line)
  gouache(c, { wobble: 3, pool: 0.4, patch: pale ? 0.16 : 0.34, grain: 0.06 })
  return c
}

export const U = 150 // pixels per tile in the baked furniture
const STEP = 1.07

function stoneSheet(w: number, h: number) { const [c, g] = make(w, h); g.fillStyle = g.createPattern(renderStone('marble', 512), 'repeat')!; g.fillRect(0, 0, w, h); return [c, g] as const }
const ribbon = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r) }

/** Chisel marks and worn, uneven edges for a height map. */
function chisel(H: Float32Array, w: number, h: number, amount: number, sx = 26, sy = 26) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] += fbm(x / sx, y / sy, 3) * amount
  return H
}

/** The palace wall: carved marble with an inlaid flower band under a cusped cornice. */
export function wall(k: Craft) {
  const W = Math.round(5.68 * U), H = Math.round(6.28 * U), [c, g] = stoneSheet(W, H), [m, q] = make(W, H)
  const top = 0.8 * U, side = 0.2 * U, b = k.bloom
  q.fillStyle = '#b8b8b8'; q.fillRect(0, 0, W, H)
  // Recess behind the tiles
  q.fillStyle = '#5a5a5a'; ribbon(q, side - 9, top - 9, W - side * 2 + 18, H - top - side + 18, 12); q.fill()
  g.fillStyle = 'rgba(96,62,40,.24)'; ribbon(g, side - 9, top - 9, W - side * 2 + 18, H - top - side + 18, 12); g.fill()
  for (let r = 0; r < 5; r++) for (let i = 0; i < 5; i++) {
    const x = side + i * STEP * U, y = top + r * STEP * U
    q.fillStyle = '#2c2c2c'; ribbon(q, x + 2, y + 2, U - 4, U - 4, 13); q.fill()
  }
  // Header: five little arches, each holding a painted flower
  for (let i = 0; i < 5; i++) {
    const x = side + i * STEP * U + 5, p = new Path2D(archPath(x, 13, U - 10, top - 20, 62, 7))
    q.fillStyle = '#4a4a4a'; q.fill(p); q.strokeStyle = '#f4f4f4'; q.lineWidth = 7; q.stroke(p)
    g.fillStyle = i % 2 ? '#7d2b28' : k.page; g.globalAlpha = 0.88; g.fill(p); g.globalAlpha = 1
    g.save(); g.clip(p); g.translate(x + U / 2 - 5, top - 22); plant(g, 88, b, i + 2); g.restore()
    g.strokeStyle = '#c79a4e'; g.lineWidth = 3; g.stroke(p)
  }
  // Carved leaves down the sides and along the foot
  const leaves = (n: number, at: (i: number) => [number, number, number]) => { for (let i = 0; i < n; i++) { const [x, y, a] = at(i); stamp(q, 'leaf', x, y, 28, 14, a, '#ffffff', '#606060'); stamp(g, 'leaf', x, y, 24, 9, a, i % 2 ? b.leaf : b.petal) } }
  leaves(30, (i) => [10 + (i % 2) * 2, top + 16 + i * 27, i % 2 ? 0.5 : -0.5]); leaves(30, (i) => [W - 10 - (i % 2) * 2, top + 16 + i * 27, i % 2 ? -0.5 : 0.5])
  leaves(31, (i) => [14 + i * 27, H - 9, 1.57 + (i % 2 ? 0.4 : -0.4)])
  const map = chisel(blurMap(heights(m), W, H, 2), W, H, 0.12)
  gouache(c, { wobble: 3.5, pool: 0.3, patch: 0.2, grain: 0.05 })
  light(g, W, { height: map, bump: 0.0075, gloss: 0.1, alpha: (x, y) => corner(x, y, W, H, 14) }, H)
  return c
}
const corner = (x: number, y: number, w: number, h: number, r: number) => {
  const qx = Math.abs(x) * w / 2 - w / 2 + r + 1, qy = Math.abs(y) * h / 2 - h / 2 + r + 1
  return smooth(1, -1, Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r)
}

/** The workbench: a stepped sheesham stand with brass inlay, and a plant growing on it. */
export function bench(k: Craft) {
  const W = Math.round(5.58 * U), H = Math.round(6.28 * U), top = 0.8 * U, pad = 0.12 * U
  const [c, g] = make(W, H), [m, q] = make(W, H), [a, s] = make(W, H)
  const outline = new Path2D(), e = 14
  outline.moveTo(2, H - 3); outline.lineTo(2, top - e)
  for (let r = 0; r < 5; r++) {
    const x = pad + (r + 1) * STEP * U - 0.07 * U + e, y = top + r * STEP * U - e
    outline.lineTo(x - 16, y); outline.quadraticCurveTo(x - 15, y + 13, x, y + 15)
    outline.lineTo(x, r < 4 ? y + STEP * U : H - 3)
  }
  outline.closePath()
  s.fillStyle = '#fff'; s.fill(outline)
  // Wood grain follows the planks
  const img = g.createImageData(W, H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const plank = Math.floor((y - top + e) / (STEP * U)), v = fbm(x / 260 + plank * 7, y / 15 + fbm(x / 120, y / 70, 2) * 3.2 + plank * 3, 4)
    const ring = Math.pow(Math.abs(Math.sin(v * 17)), 3) * 0.3, t = 0.72 + v * 0.72 - ring, p = (y * W + x) * 4
    k.wood.forEach((w, i) => (img.data[p + i] = w * t * 1.18)); img.data[p + 3] = 255
  }
  g.putImageData(img, 0, 0)
  q.fillStyle = '#c4c4c4'; q.fillRect(0, 0, W, H)
  const metal = make(W, H), mg = metal[1]; mg.fillStyle = '#000'; mg.fillRect(0, 0, W, H)
  // Brass wire set just inside the edge
  for (const [ctx, color] of [[g, '#d6a24a'], [q, '#f2f2f2'], [mg, '#fff']] as const) { ctx.save(); ctx.clip(outline); ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.stroke(outline); ctx.restore() }
  for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) {
    const x = pad + i * STEP * U, y = top + r * STEP * U
    q.fillStyle = '#202020'; ribbon(q, x + 3, y + 3, U - 6, U - 6, 13); q.fill()
    g.fillStyle = 'rgba(20,5,2,.42)'; ribbon(g, x + 3, y + 3, U - 6, U - 6, 13); g.fill()
    // A small flower chiselled into the floor of every space
    for (let j = 0; j < 8; j++) { const an = (j * Math.PI) / 4 + r; stamp(q, 'petal', x + U / 2, y + U / 2, 36, 17, an, '#5a5a5a'); stamp(g, 'petal', x + U / 2, y + U / 2, 34, 14, an, 'rgba(226,160,96,.17)') }
  }
  for (let i = 0; i < 28; i++) for (const [ctx, col] of [[g, '#d6a24a'], [q, '#fff'], [mg, '#fff']] as const) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(20 + i * 30, H - 14, 3.6, 0, 7); ctx.fill() }
  const map = chisel(blurMap(heights(m), W, H, 2), W, H, 0.1, 40, 7), mask = blurMap(heights(a), W, H, 1)
  for (let i = 0; i < map.length; i++) map[i] += mask[i] * 0.8
  light(g, W, { height: map, metal: heights(metal[0]), bump: 0.0085, gloss: 0.13, alpha: (x, y) => mask[Math.min(H - 1, Math.round((y + 1) * H / 2)) * W + Math.min(W - 1, Math.round((x + 1) * W / 2))] }, H)
  // The plant stands behind the steps
  const [out, o] = make(W, H)
  o.save(); o.translate(4.12 * U, top + 3 * STEP * U - 6); plant(o, 3.55 * U, k.bloom, 4); o.restore()
  o.save(); o.translate(5.16 * U, top + 4 * STEP * U - 6); plant(o, 1.25 * U, k.bloom, 7); o.restore()
  gouache(out, { wobble: 4, pool: 0.5, patch: 0.42, grain: 0.08 })
  o.drawImage(c, 0, 0)
  return out
}

/** The courtyard: a shallow marble lotus basin. */
export function basin(k: Craft) {
  const S = 760, R = S / 2, [c, g] = stoneSheet(S, S), [m, q] = make(S)
  q.fillStyle = '#8a8a8a'; q.fillRect(0, 0, S, S)
  const ring = (ctx: CanvasRenderingContext2D, n: number, r: number, l: number, w: number, fill: string, ink?: string, off = 0) => { for (let i = 0; i < n; i++) { const a = ((i + off) / n) * Math.PI * 2; stamp(ctx, 'cusp', R + Math.sin(a) * r, R - Math.cos(a) * r, l * (1 + 0.04 * Math.sin(i * 3.3)), w, a, fill, ink) } }
  ring(q, 32, R * 0.83, R * 0.155, 62, '#f0f0f0', '#3c3c3c'); ring(q, 16, R * 0.4, R * 0.36, 118, '#a6a6a6', '#626262', 0.5); ring(q, 16, R * 0.32, R * 0.32, 100, '#b4b4b4', '#686868'); ring(q, 8, 10, R * 0.3, 74, '#bebebe', '#6c6c6c')
  g.save(); g.translate(R, R)
  for (let i = 0; i < 32; i++) { g.save(); g.rotate(((i + 0.5) / 32) * Math.PI * 2); g.translate(0, -R * 0.795); flower(g, 0, 0, 10, i, k.bloom); g.restore() }
  g.strokeStyle = k.bloom.leaf; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, R * 0.795 - 15, 0, 7); g.stroke()
  g.strokeStyle = '#a8763a'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, R * 0.965, 0, 7); g.stroke(); g.restore()
  gouache(c, { wobble: 3.5, pool: 0.3, patch: 0.2, grain: 0.05 })
  const map = chisel(blurMap(heights(m), S, S, 2), S, S, 0.12)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) map[y * S + x] -= smooth(0.82, 0.7, Math.hypot(x / R - 1, y / R - 1)) * 0.5
  light(g, S, { height: map, bump: 0.0065, gloss: 0.08, alpha: (x, y) => { const an = Math.atan2(x, -y); return smooth(0.985, 0.975, Math.hypot(x, y) + 0.006 * fbm(an * 6 + 20, 1, 2)) } })
  return c
}
