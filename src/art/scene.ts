import { archPath } from './arch'
import { flower, plant, type Bloom } from './botany'
import { gouache } from './gouache'

const POPPY: Bloom = { petal: '#c8392f', tip: '#f3a27a', heart: '#e5b04c', leaf: '#4b8152', leaf2: '#7ba35e', ink: '#210a12', shape: 'cusp', n: 5 }
const ROSE: Bloom = { ...POPPY, petal: '#e8a08e', tip: '#fbe3cf', shape: 'petal', n: 7 }

/** Paints the lamplit courtyard that waits behind the curtains. */
export function paintScene(canvas: HTMLCanvasElement, stone: HTMLImageElement) {
  const dpr = Math.min(devicePixelRatio || 1, 1.25) // paint is soft; this is plenty
  const W = innerWidth, H = innerHeight
  canvas.width = W * dpr; canvas.height = H * dpr
  const g = canvas.getContext('2d')!
  g.scale(dpr, dpr)
  const cx = W / 2, floor = H * 0.8
  const U = Math.min(W * 1.15, H * 1.25)
  const grad = (y0: number, y1: number, ...c: string[]) => {
    const k = g.createLinearGradient(0, y0, 0, y1)
    c.forEach((v, i) => k.addColorStop(i / (c.length - 1), v))
    return k
  }
  const glow = (x: number, y: number, r: number, color: string, a: number) => {
    const k = g.createRadialGradient(x, y, 0, x, y, r)
    k.addColorStop(0, color); k.addColorStop(1, 'rgba(0,0,0,0)')
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = a
    g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore()
  }

  // Dusk sky, stars and moon
  g.fillStyle = grad(0, floor, '#0d1734', '#27315f', '#8a4a63', '#e09a5f')
  g.fillRect(0, 0, W, H)
  for (let i = 0; i < 90; i++) {
    const a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 37.3) * 24634.6
    g.fillStyle = `rgba(255,244,220,${0.25 + 0.5 * (a - Math.floor(a))})`
    g.fillRect((a - Math.floor(a)) * W, (b - Math.floor(b)) * floor * 0.5, 1.3, 1.3)
  }
  const mx = cx + U * 0.17, my = H * 0.2
  glow(mx, my, U * 0.22, '#f6d9a8', 0.5)
  g.fillStyle = '#fbeccb'; g.beginPath(); g.arc(mx, my, U * 0.026, 0, 7); g.fill()

  // Far palace: domes and kiosks in haze
  const dome = (x: number, base: number, r: number, color: string | CanvasGradient) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(x - r * 0.86, base)
    g.bezierCurveTo(x - r * 1.35, base - r * 0.8, x - r * 0.5, base - r * 1.35, x, base - r * 1.85)
    g.bezierCurveTo(x + r * 0.5, base - r * 1.35, x + r * 1.35, base - r * 0.8, x + r * 0.86, base)
    g.fill(); g.fillRect(x - r * 0.02, base - r * 2.3, r * 0.04, r * 0.5)
    g.beginPath(); g.arc(x, base - r * 2.05, r * 0.06, 0, 7); g.fill()
  }
  const far = grad(floor - U * 0.4, floor, '#5c3a5e', '#a4605f')
  const hb = floor - U * 0.16
  g.fillStyle = far; g.fillRect(cx - U * 0.34, hb, U * 0.68, U * 0.2)
  dome(cx, hb, U * 0.082, far)
  for (const d of [-1, 1]) for (const [o, r] of [[0.15, 0.036], [0.25, 0.026], [0.32, 0.034]]) {
    g.fillStyle = far; g.fillRect(cx + d * U * o - U * r * 0.8, hb - U * r * 0.9, U * r * 1.6, U * r)
    dome(cx + d * U * o, hb - U * r * 0.8, U * r, far)
  }
  for (let i = -5; i <= 5; i++) {
    const w = U * 0.032, x = cx + i * U * 0.056 - w / 2
    g.fillStyle = Math.abs(i) % 2 ? 'rgba(60,24,42,.65)' : 'rgba(255,190,100,.8)'
    g.fill(new Path2D(archPath(x, hb + U * 0.025, w, floor, hb + U * 0.06, 5)))
  }

  // Cypresses and birds
  for (const d of [-1, 1]) for (const [o, h] of [[0.2, 0.2], [0.265, 0.26]]) {
    const x = cx + d * U * o
    g.fillStyle = '#1d3a35'; g.beginPath(); g.moveTo(x, floor - U * h)
    g.bezierCurveTo(x + U * 0.035, floor - U * h * 0.55, x + U * 0.034, floor, x, floor); g.bezierCurveTo(x - U * 0.034, floor, x - U * 0.035, floor - U * h * 0.55, x, floor - U * h); g.fill()
    g.strokeStyle = 'rgba(130,160,110,.4)'; g.lineWidth = U * 0.0022
    for (let i = 1; i < 9; i++) { const y = floor - U * h * (i / 10), w = U * 0.021 * Math.sin((1 - i / 11) * 2.2); g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - U * 0.02, x + w, y); g.stroke() }
  }
  g.strokeStyle = '#1a1230'; g.lineWidth = U * 0.003; g.lineCap = 'round'
  for (const [bx, by, r] of [[-0.12, 0.17, 1], [-0.085, 0.15, 0.7], [-0.15, 0.135, 0.8], [0.06, 0.13, 0.6]]) {
    const x = cx + U * bx, y = H * 0.12 + U * by, w = U * 0.013 * r
    g.beginPath(); g.moveTo(x - w, y - w * 0.4); g.quadraticCurveTo(x - w * 0.4, y - w * 0.7, x, y); g.quadraticCurveTo(x + w * 0.4, y - w * 0.7, x + w, y - w * 0.4); g.stroke()
  }

  // Reflecting pool
  g.fillStyle = grad(floor, H, '#93545a', '#33284f', '#141a38')
  g.fillRect(0, floor, W, H - floor)
  g.save(); g.globalAlpha = 0.34; g.translate(0, floor * 2); g.scale(1, -1)
  g.drawImage(canvas, 0, (floor - (H - floor)) * dpr, W * dpr, (H - floor) * dpr, 0, floor - (H - floor), W, H - floor)
  g.restore()
  for (let i = 0; i < 46; i++) {
    const y = floor + Math.pow(i / 46, 1.6) * (H - floor)
    g.fillStyle = `rgba(255,205,140,${0.05 + 0.05 * Math.sin(i * 5.1)})`
    g.fillRect(cx + Math.sin(i * 3.7) * U * 0.25 - U * 0.15, y, U * 0.3, 1 + i / 24)
  }

  // Receding sandstone arches, far to near
  const pattern = stone.naturalWidth ? g.createPattern(stone, 'repeat')! : '#8a4030'
  const rings = 3
  for (let i = 0; i < rings; i++) {
    const k = i / (rings - 1)
    const w = U * (0.6 + k * 0.24), bottom = floor + (H - floor) * (0.12 + k * 0.9)
    const top = H * (0.12 - k * 0.075), spring = top + U * (0.27 + k * 0.05)
    const hole = archPath(cx - w / 2, top, w, bottom, spring, 11)
    const wall = new Path2D(`M-20 -20H${W + 20}V${bottom}H-20Z`)
    const mask = new Path2D(); mask.addPath(wall); mask.addPath(new Path2D(hole))
    g.save()
    g.shadowColor = 'rgba(15,4,16,.7)'; g.shadowBlur = 34 * dpr
    g.fillStyle = pattern; g.fill(mask, 'evenodd')
    g.restore()
    g.save(); g.clip(mask, 'evenodd')
    g.fillStyle = grad(0, bottom, `rgba(16,6,26,${0.72 - k * 0.2})`, 'rgba(70,16,20,.3)', 'rgba(24,6,16,.62)')
    g.fillRect(0, 0, W, bottom)
    // Lamplight grazing the jambs
    for (const d of [-1, 1]) glow(cx + d * w * 0.54, spring + U * 0.12, U * 0.24, '#ff9a42', 0.5)
    g.restore()
    // Inlaid marble edge
    g.lineWidth = U * 0.011; g.strokeStyle = '#ead9b9'; g.stroke(new Path2D(hole))
    g.lineWidth = U * 0.004; g.strokeStyle = 'rgba(80,24,20,.85)'; g.stroke(new Path2D(hole))
  }

  // Painted flowers on the nearest arch, and plants at its feet
  const nw = U * 0.84, reach = Math.min(W * 0.46, nw * 0.56)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 6; i++) flower(g, cx + d * (nw / 2 + U * 0.03), H * 0.42 + i * U * 0.07, U * 0.014, i, i % 2 ? POPPY : ROSE)
    g.save(); g.translate(cx + d * reach * 0.86, H * 0.985); g.scale(d, 1); plant(g, U * 0.27, POPPY, 4); g.restore()
    g.save(); g.translate(cx + d * reach * 0.62, H * 0.995); g.scale(d, 1); plant(g, U * 0.17, ROSE, 8); g.restore()
  }

  // Hanging lamps
  const lamp = (x: number, y: number, s: number) => {
    g.strokeStyle = 'rgba(30,14,10,.9)'; g.lineWidth = Math.max(1, s * 0.04)
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - s * 0.7); g.stroke()
    glow(x, y, s * 5, '#ff9d3c', 0.55)
    const brass = g.createLinearGradient(x - s / 2, 0, x + s / 2, 0)
    ;['#5d3410', '#f2c25e', '#8a5519', '#d99b38', '#4a290c'].forEach((c, i) => brass.addColorStop(i / 4, c))
    g.fillStyle = brass
    g.beginPath(); g.moveTo(x, y - s * 0.75); g.quadraticCurveTo(x + s * 0.4, y - s * 0.6, x + s * 0.42, y - s * 0.32)
    g.lineTo(x - s * 0.42, y - s * 0.32); g.quadraticCurveTo(x - s * 0.4, y - s * 0.6, x, y - s * 0.75); g.fill()
    const glass = g.createRadialGradient(x, y + s * 0.05, 0, x, y, s * 0.5)
    glass.addColorStop(0, '#fff6d0'); glass.addColorStop(0.4, '#ffbe55'); glass.addColorStop(1, '#b3421a')
    g.fillStyle = glass; g.beginPath(); g.ellipse(x, y, s * 0.4, s * 0.38, 0, 0, 7); g.fill()
    g.strokeStyle = brass; g.lineWidth = s * 0.05
    for (const q of [0.05, 0.22, 0.4]) { g.beginPath(); g.ellipse(x, y, s * q, s * 0.38, 0, 0, 7); g.stroke() }
    g.fillStyle = brass; g.beginPath(); g.moveTo(x - s * 0.26, y + s * 0.3); g.lineTo(x + s * 0.26, y + s * 0.3); g.lineTo(x, y + s * 0.66); g.fill()
  }
  lamp(cx - U * 0.27, H * 0.3, U * 0.06); lamp(cx + U * 0.27, H * 0.3, U * 0.06)

  // Clay lamps along the water's edge
  for (let i = 0; i < 9; i++) {
    const x = cx + (i - 4) * U * 0.1, y = floor + (H - floor) * (0.62 + 0.05 * Math.abs(i - 4)), s = U * 0.016
    glow(x, y - s, s * 6, '#ffae4a', 0.7)
    g.fillStyle = '#7b3a20'; g.beginPath(); g.ellipse(x, y, s, s * 0.5, 0, 0, Math.PI); g.fill()
    g.fillStyle = '#fff0b8'; g.beginPath(); g.ellipse(x, y - s * 0.7, s * 0.2, s * 0.62, 0, 0, 7); g.fill()
  }
  const vig = g.createRadialGradient(cx, H * 0.5, U * 0.2, cx, H * 0.5, Math.hypot(W, H) * 0.6)
  vig.addColorStop(0, 'rgba(10,4,16,0)'); vig.addColorStop(1, 'rgba(10,4,16,.72)')
  g.fillStyle = vig; g.fillRect(0, 0, W, H)
  gouache(canvas, { wobble: 2.6 * dpr, pool: 0.5, patch: 0.4, grain: 0.07 })
}
