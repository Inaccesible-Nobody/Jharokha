// Vector vocabulary for the tiles and plates: every motif is a list of layers
// built from these brush shapes, painted in a unit square (-1..1).

export type Shape =
  | 'petal' | 'drop' | 'round' | 'diamond' | 'tulip' | 'leaf' | 'paisley' | 'tri' | 'cusp' | 'cypress' | 'fish' | 'ring' | 'star' | 'frame'
export interface Layer {
  s: Shape
  c: string
  n?: number // copies around the centre
  r?: number // distance from the centre
  l?: number // length outward
  w?: number // width across
  a?: number // rotation offset in degrees
  corners?: boolean // repeat the group on all four corners
  metal?: boolean // gold, brass or mirror: brighter, tighter highlight
  carve?: boolean // sunk rather than raised
}
type Ctx = CanvasRenderingContext2D

export function trace(g: Ctx, s: Shape, l: number, w: number) {
  const h = l / 2, x = w / 2
  g.beginPath()
  switch (s) {
    case 'petal':
      g.moveTo(0, h); g.bezierCurveTo(-x * 1.3, h * 0.4, -x * 1.1, -h * 0.5, 0, -h)
      g.bezierCurveTo(x * 1.1, -h * 0.5, x * 1.3, h * 0.4, 0, h); break
    case 'drop':
      g.moveTo(0, h); g.bezierCurveTo(-x * 0.5, h * 0.2, -x * 1.35, -h * 0.9, 0, -h)
      g.bezierCurveTo(x * 1.35, -h * 0.9, x * 0.5, h * 0.2, 0, h); break
    case 'round': g.ellipse(0, 0, x, h, 0, 0, Math.PI * 2); break
    case 'diamond': g.moveTo(0, -h); g.lineTo(x, 0); g.lineTo(0, h); g.lineTo(-x, 0); g.closePath(); break
    case 'tri': g.moveTo(0, -h); g.lineTo(x, h); g.lineTo(-x, h); g.closePath(); break
    case 'tulip':
      g.moveTo(0, h); g.bezierCurveTo(-x * 1.2, h * 0.7, -x * 1.1, -h * 0.2, -x, -h * 0.85)
      g.quadraticCurveTo(-x * 0.45, -h * 0.55, -x * 0.35, -h * 0.25)
      g.quadraticCurveTo(-x * 0.2, -h * 0.8, 0, -h); g.quadraticCurveTo(x * 0.2, -h * 0.8, x * 0.35, -h * 0.25)
      g.quadraticCurveTo(x * 0.45, -h * 0.55, x, -h * 0.85)
      g.bezierCurveTo(x * 1.1, -h * 0.2, x * 1.2, h * 0.7, 0, h); break
    case 'leaf':
      g.moveTo(0, h); g.bezierCurveTo(-x * 1.6, h * 0.2, -x * 0.7, -h * 0.7, x * 0.3, -h)
      g.bezierCurveTo(x * 0.9, -h * 0.4, x * 0.8, h * 0.5, 0, h); break
    case 'paisley':
      g.moveTo(-x * 0.1, h); g.bezierCurveTo(-x * 1.5, h, -x * 1.2, -h * 0.3, -x * 0.2, -h * 0.5)
      g.bezierCurveTo(x * 0.4, -h * 0.65, x * 0.7, -h * 0.8, x * 0.85, -h)
      g.bezierCurveTo(x * 1.3, -h * 0.4, x * 0.7, -h * 0.1, x * 0.75, h * 0.3)
      g.bezierCurveTo(x * 0.8, h * 0.8, x * 0.4, h, -x * 0.1, h); break
    case 'cusp':
      g.moveTo(0, h); g.bezierCurveTo(-x * 0.7, h * 0.5, -x * 1.3, 0, -x * 0.8, -h * 0.55)
      g.bezierCurveTo(-x * 0.5, -h * 0.9, -x * 0.15, -h * 0.75, 0, -h)
      g.bezierCurveTo(x * 0.15, -h * 0.75, x * 0.5, -h * 0.9, x * 0.8, -h * 0.55)
      g.bezierCurveTo(x * 1.3, 0, x * 0.7, h * 0.5, 0, h); break
    case 'cypress':
      g.moveTo(0, -h); g.bezierCurveTo(x * 0.5, -h * 0.5, x * 1.15, h * 0.1, x * 0.75, h * 0.6)
      g.quadraticCurveTo(x * 0.5, h * 0.82, x * 0.12, h * 0.8); g.lineTo(x * 0.16, h); g.lineTo(-x * 0.16, h)
      g.lineTo(-x * 0.12, h * 0.8); g.quadraticCurveTo(-x * 0.5, h * 0.82, -x * 0.75, h * 0.6)
      g.bezierCurveTo(-x * 1.15, h * 0.1, -x * 0.5, -h * 0.5, 0, -h); break
    case 'fish':
      g.moveTo(0, -h); g.bezierCurveTo(x * 1.2, -h * 0.6, x * 0.9, h * 0.3, x * 0.18, h * 0.55)
      g.lineTo(x * 0.8, h); g.quadraticCurveTo(0, h * 0.75, -x * 0.8, h); g.lineTo(-x * 0.18, h * 0.55)
      g.bezierCurveTo(-x * 0.9, h * 0.3, -x * 1.2, -h * 0.6, 0, -h); break
    default: break
  }
}

/** Paints a layer. `ink` overrides the colour (used for the height map). */
export function paintLayer(g: Ctx, k: Layer, ink?: string) {
  const { n = 1, r = 0, l = 0.3, w = 0.2, a = 0 } = k
  const color = ink ?? k.c
  g.save()
  if (k.s === 'ring' || k.s === 'star' || k.s === 'frame') {
    g.strokeStyle = g.fillStyle = color
    g.lineWidth = w
    g.beginPath()
    if (k.s === 'ring') { g.arc(0, 0, r, 0, Math.PI * 2); g.stroke() }
    else if (k.s === 'frame') { g.rect(-r, -r, r * 2, r * 2); g.lineJoin = 'round'; g.stroke() }
    else {
      for (let i = 0; i < n * 2; i++) {
        const t = (i * Math.PI) / n + (a * Math.PI) / 180 - Math.PI / 2
        const q = i % 2 ? l : r
        g.lineTo(Math.cos(t) * q, Math.sin(t) * q)
      }
      g.closePath(); g.fill()
    }
    g.restore()
    return
  }
  const centres = k.corners ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[0, 0]]
  centres.forEach(([cx, cy], q) => {
    for (let i = 0; i < n; i++) {
      g.save()
      g.translate(cx, cy)
      // Tiny per-stroke wobble keeps the brushwork from looking stamped.
      const wob = Math.sin(i * 12.9 + q * 7.7 + r * 31) * 0.018
      g.rotate((i * Math.PI * 2) / n + (a * Math.PI) / 180 + (k.corners ? (q * Math.PI) / 2 : 0) + wob)
      g.translate(0, -r)
      trace(g, k.s, l * (1 + wob), w * (1 - wob))
      g.fillStyle = color
      g.fill()
      if (!ink) {
        // Pigment pools darker at the edge of a brushstroke.
        g.clip()
        g.strokeStyle = k.metal ? 'rgba(70,35,0,.45)' : 'rgba(10,5,30,.3)'
        g.lineWidth = 0.035
        g.stroke()
      }
      g.restore()
    }
  })
  g.restore()
}
