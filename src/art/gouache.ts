// Turns crisp vector drawing into something that looks painted by hand:
// wandering edges, pigment pooling at outlines, patchy density and paper grain.
const N = 256
let soft: Float32Array, fine: Float32Array

function table(cells: number, seed: number) {
  const grid = (o: number) => {
    const n = cells << o
    const v = Float32Array.from({ length: n * n }, (_, i) => { const s = Math.sin(i * 127.1 + seed * 311.7 + o * 74.7) * 43758.5453; return s - Math.floor(s) })
    return (x: number, y: number) => {
      const fx = (x / N) * n, fy = (y / N) * n, xi = Math.floor(fx), yi = Math.floor(fy)
      const s = (t: number) => t * t * (3 - 2 * t), u = s(fx - xi), w = s(fy - yi)
      const at = (a: number, b: number) => v[(b % n) * n + (a % n)]
      return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - w) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * w
    }
  }
  const a = grid(0), b = grid(1), c = grid(2)
  return Float32Array.from({ length: N * N }, (_, i) => { const x = i % N, y = (i / N) | 0; return a(x, y) * 0.55 + b(x, y) * 0.3 + c(x, y) * 0.15 - 0.5 })
}
export interface Brush { wobble?: number; pool?: number; patch?: number; grain?: number; tile?: boolean }

export function gouache(canvas: HTMLCanvasElement, { wobble = 5, pool = 0.5, patch = 0.4, grain = 0.07, tile = false }: Brush = {}) {
  soft ??= table(8, 1); fine ??= table(40, 2)
  const g = canvas.getContext('2d')!, w = canvas.width, h = canvas.height
  const src = g.getImageData(0, 0, w, h), out = g.createImageData(w, h), s = src.data, o = out.data
  const wrap = tile ? (v: number, n: number) => ((v % n) + n) % n : (v: number, n: number) => (v < 0 ? 0 : v >= n ? n - 1 : v)
  const lum = (i: number) => s[i] * 0.3 + s[i + 1] * 0.59 + s[i + 2] * 0.11 + s[i + 3] * 0.6
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y & 255) * N + (x & 255), k3 = (((y / 3) | 0) & 255) * N + (((x / 3) | 0) & 255)
    const px = x + soft[k] * wobble * 2.4 + fine[k] * wobble * 0.7
    const py = y + soft[(k + 9111) & 65535] * wobble * 2.4 + fine[(k + 5333) & 65535] * wobble * 0.7
    const xi = Math.floor(px), yi = Math.floor(py), fx = px - xi, fy = py - yi
    const x0 = wrap(xi, w), x1 = wrap(xi + 1, w), y0 = wrap(yi, h), y1 = wrap(yi + 1, h)
    const a = (y0 * w + x0) * 4, b = (y0 * w + x1) * 4, c = (y1 * w + x0) * 4, d = (y1 * w + x1) * 4
    const xl = wrap(xi - 2, w), xr = wrap(xi + 2, w), yu = wrap(yi - 2, h), yd = wrap(yi + 2, h)
    const edge = Math.min(1, (Math.abs(lum((y0 * w + xl) * 4) - lum((y0 * w + xr) * 4)) + Math.abs(lum((yu * w + x0) * 4) - lum((yd * w + x0) * 4))) / 150)
    // Dry-brush streaks run mostly sideways.
    const streak = fine[((y & 255) * N + ((x >> 3) & 255))]
    const tone = 1 + soft[k3] * patch + streak * patch * 0.35 - edge * pool * (0.55 + fine[k]) + (Math.random() - 0.5) * grain
    const i = (y * w + x) * 4
    for (let q = 0; q < 4; q++) {
      const v = (s[a + q] * (1 - fx) + s[b + q] * fx) * (1 - fy) + (s[c + q] * (1 - fx) + s[d + q] * fx) * fy
      o[i + q] = q === 3 ? v : Math.max(0, Math.min(255, v * tone))
    }
  }
  g.putImageData(out, 0, 0)
}
