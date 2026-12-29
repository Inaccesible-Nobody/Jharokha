import { trace, type Shape } from './shapes'

type Ctx = CanvasRenderingContext2D
export interface Bloom { petal: string; tip: string; heart: string; leaf: string; leaf2: string; ink: string; shape: Shape; n: number }

/** One brush mark growing outward from (x, y): fill, inner stroke, ink line. */
export function stamp(g: Ctx, s: Shape, x: number, y: number, l: number, w: number, rot: number, fill: string, ink?: string, vein?: string) {
  g.save(); g.translate(x, y); g.rotate(rot); g.translate(0, -l / 2)
  trace(g, s, l, w); g.fillStyle = fill; g.fill()
  if (vein) { g.strokeStyle = vein; g.lineWidth = w * 0.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, l * 0.36); g.quadraticCurveTo(w * 0.07, 0, 0, -l * 0.3); g.stroke() }
  if (ink) { trace(g, s, l, w); g.strokeStyle = ink; g.lineWidth = Math.max(1, w * 0.075); g.lineJoin = 'round'; g.stroke() }
  g.restore()
}
export function flower(g: Ctx, x: number, y: number, r: number, rot: number, b: Bloom) {
  for (let i = 0; i < b.n; i++) {
    const a = rot + (i / b.n) * Math.PI * 2 + Math.sin(i * 7.3 + x) * 0.09
    stamp(g, b.shape, x, y, r * (1 + 0.09 * Math.sin(i * 4.1 + y)), r * 4.4 / b.n, a, b.petal, b.ink, b.tip)
  }
  g.fillStyle = b.heart; g.beginPath(); g.arc(x, y, r * 0.24, 0, 7); g.fill()
  g.strokeStyle = b.ink; g.lineWidth = Math.max(1, r * 0.05); g.stroke()
}
/** A flowering plant in the manner of an album page, rooted at (0, 0). */
export function plant(g: Ctx, h: number, b: Bloom, seed = 1) {
  const rnd = (i: number) => { const s = Math.sin(seed * 91.3 + i * 47.7) * 9301.7; return s - Math.floor(s) }
  const stem = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number) => {
    for (const [c, k] of [[b.ink, 1.7], [b.leaf, 1]] as const) { g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke() }
  }
  const lean = (rnd(0) - 0.5) * h * 0.12
  const at = (t: number): [number, number] => [2 * (1 - t) * t * lean * 1.6 + t * t * lean, -h * 0.84 * t]
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42; stamp(g, 'leaf', 0, 0, h * (0.27 - Math.abs(i - 3) * 0.02), h * 0.06, a, i % 2 ? b.leaf : b.leaf2, b.ink, b.ink) }
  const heads: [number, number, number, number][] = []
  for (let i = 0; i < 4; i++) for (const d of [-1, 1]) {
    const t = 0.26 + i * 0.155 + rnd(i * 2 + d) * 0.05, [x, y] = at(t), reach = h * (0.36 - i * 0.055) * (0.88 + rnd(i + d * 5) * 0.24)
    const ex = x + d * reach, ey = y - h * (0.1 + 0.03 * i)
    stem(x, y, x + d * reach * 0.62, y + h * 0.01, ex, ey, h * 0.009)
    for (const q of [0.4, 0.72]) stamp(g, 'leaf', x + (ex - x) * q, y + (ey - y) * q * q, h * 0.1, h * 0.042, d * (q > 0.5 ? 0.3 : 2.0), q > 0.5 ? b.leaf2 : b.leaf, b.ink, b.ink)
    heads.push([ex, ey, h * (0.085 - i * 0.006) * (i % 2 ? 0.7 : 1), d * 0.4])
  }
  stem(0, 0, lean * 0.8, -h * 0.42, lean, -h * 0.84, h * 0.014)
  heads.forEach(([x, y, r, a]) => flower(g, x, y, r, a, b))
  flower(g, lean, -h * 0.88, h * 0.115, 0.1, b)
}
/** A running vine along the x axis, `waves` periods over `len`. It joins itself end to end. */
export function vine(g: Ctx, len: number, amp: number, waves: number, b: Bloom, size: number) {
  g.strokeStyle = b.leaf; g.lineWidth = size * 0.11; g.lineCap = 'round'; g.beginPath()
  for (let x = 0; x <= len; x += 2) { const y = Math.sin((x / len) * waves * Math.PI * 2) * amp; x ? g.lineTo(x, y) : g.moveTo(x, y) }
  g.stroke()
  for (let i = 0; i < waves * 2; i++) {
    const x = ((i + 0.5) / (waves * 2)) * len, up = i % 2 ? -1 : 1, y = up * amp
    stamp(g, 'leaf', x - size * 0.5, y * 0.8, size * 0.62, size * 0.26, up > 0 ? -2.2 : -0.9, b.leaf2, undefined, b.ink)
    stamp(g, 'leaf', x + size * 0.5, y * 0.8, size * 0.62, size * 0.26, up > 0 ? 2.2 : 0.9, b.leaf, undefined, b.ink)
    flower(g, x, -y * 0.35, size * 0.42, i, b)
  }
}
