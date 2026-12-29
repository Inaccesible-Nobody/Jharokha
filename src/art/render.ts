// Offline painter for the tiles, plates and stone. The game loads the saved
// images (see load.ts); re-run `bake()` after changing shapes or themes.
import { paintLayer, type Layer } from './shapes'
import { THEMES, type PlateSpec, type TileSpec } from './themes'

// --- value noise -----------------------------------------------------------
export const hash = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
/** Smooth noise; `wrap` makes it repeat so textures tile seamlessly. */
function noise(x: number, y: number, wrap = 1 << 20) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const m = (v: number) => ((v % wrap) + wrap) % wrap
  const s = (t: number) => t * t * (3 - 2 * t)
  const u = s(x - xi), v = s(y - yi)
  const x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1)
  const a = hash(x0, y0), b = hash(x1, y0), c = hash(x0, y1), d = hash(x1, y1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
export function fbm(x: number, y: number, oct: number, wrap = 1 << 20) {
  let v = 0, amp = 0.5
  for (let i = 0; i < oct; i++) { v += amp * noise(x, y, wrap); x *= 2; y *= 2; wrap *= 2; amp *= 0.5 }
  return v
}
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

function surface(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  return { canvas, g: canvas.getContext('2d', { willReadFrequently: true })! }
}

export function blurMap(src: Float32Array, w: number, h: number, r: number) {
  const pass = (a: Float32Array, n: number, step: number, lines: number, jump: number) => {
    const out = new Float32Array(a.length)
    for (let j = 0; j < lines; j++) for (let i = 0; i < n; i++) {
      let t = 0
      for (let k = -r; k <= r; k++) t += a[j * jump + clamp(i + k, 0, n - 1) * step]
      out[j * jump + i * step] = t / (r * 2 + 1)
    }
    return out
  }
  return pass(pass(src, w, 1, h, w), h, w, w, 1)
}

/** Relief masks: how raised each pixel is, and how metallic. */
function relief(size: number, scale: number, layers: Layer[]) {
  const { g } = surface(size)
  const read = () => {
    const d = g.getImageData(0, 0, size, size).data
    return Float32Array.from({ length: size * size }, (_, i) => d[i * 4] / 255)
  }
  const draw = (ink: (k: Layer) => string) => {
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#000'; g.fillRect(0, 0, size, size)
    g.setTransform(scale, 0, 0, scale, size / 2, size / 2)
    layers.forEach((k) => paintLayer(g, k, ink(k)))
    return read()
  }
  return {
    height: blurMap(draw((k) => (k.carve ? '#000' : k.metal ? '#fff' : '#a0a0a0')), size, size, Math.max(1, Math.round(size / 110))),
    metal: draw((k) => (k.metal ? '#fff' : '#000')),
  }
}

interface Lit { height: Float32Array; metal?: Float32Array; alpha: (x: number, y: number) => number; bump: number; gloss: number; glaze?: boolean }

/** Lights a painted canvas from the upper left using its height map. */
export function light(g: CanvasRenderingContext2D, size: number, o: Lit, rows = size) {
  const img = g.getImageData(0, 0, size, rows)
  const d = img.data, H = o.height
  const L = [-0.46, -0.58, 0.67], V = [-0.25, -0.32, 0.91]
  for (let y = 0; y < rows; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, p = i * 4
    const dx = (H[y * size + Math.min(size - 1, x + 1)] - H[y * size + Math.max(0, x - 1)]) * o.bump * size
    const dy = (H[Math.min(rows - 1, y + 1) * size + x] - H[Math.max(0, y - 1) * size + x]) * o.bump * size
    const inv = 1 / Math.hypot(dx, dy, 1)
    const nx = -dx * inv, ny = -dy * inv
    const diff = Math.max(0, nx * L[0] + ny * L[1] + inv * L[2])
    const half = Math.max(0, nx * V[0] + ny * V[1] + inv * V[2])
    const m = o.metal?.[i] ?? 0
    const u = x / size, v = y / rows
    let spec = Math.pow(half, m > 0.4 ? 22 : 60) * (o.gloss + m * 0.5)
    // A soft window reflection sliding over the glaze.
    if (o.glaze) spec += smooth(0.16, 0, Math.abs(u + v * 0.55 - 0.42 + (nx + ny) * 0.25)) * 0.13 * (1 - v)
    const shade = 0.36 + diff * 0.94 + m * (noise(u * 9 + nx * 3, v * 9 + ny * 3) - 0.45) * 0.5
    for (let c = 0; c < 3; c++) d[p + c] = clamp(d[p + c] * shade + 255 * spec * (m > 0.4 && c === 2 ? 0.8 : 1), 0, 255)
    d[p + 3] = 255 * o.alpha(u * 2 - 1, v * 2 - 1)
  }
  g.putImageData(img, 0, 0)
}

const squareDist = (x: number, y: number, half: number, r: number) => {
  const qx = Math.abs(x) - half + r, qy = Math.abs(y) - half + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}

function renderTile(spec: TileSpec, size = 224): HTMLCanvasElement {
  const { canvas, g } = surface(size)
  const scale = (size / 2) * 0.93
  g.fillStyle = spec.base
  g.fillRect(0, 0, size, size)
  g.setTransform(scale, 0, 0, scale, size / 2, size / 2)
  spec.layers.forEach((k) => paintLayer(g, k))
  g.setTransform(1, 0, 0, 1, 0, 0)
  const { height, metal } = relief(size, scale, spec.layers)
  const seed = spec.name.length * 13
  const img = g.getImageData(0, 0, size, size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, u = (x / size) * 2 - 1, v = (y / size) * 2 - 1
    // Kiln variation and iron specks in the clay.
    const kiln = 0.9 + 0.2 * fbm(u * 3 + seed, v * 3, 3) + (hash(x + seed, y) - 0.5) * 0.035
    const speck = hash(x >> 1, (y >> 1) + seed) > 0.9965 ? 0.72 : 1
    for (let c = 0; c < 3; c++) img.data[i * 4 + c] = clamp(img.data[i * 4 + c] * kiln * speck, 0, 255)
    const edge = squareDist(u, v, 0.97, 0.13)
    height[i] = height[i] * 0.16 + smooth(0, -0.16, edge) * 1.5 + fbm(u * 5 + seed, v * 5, 2) * 0.22
  }
  g.putImageData(img, 0, 0)
  light(g, size, { height, metal, bump: 0.035, gloss: 0.34, glaze: true, alpha: (x, y) => smooth(0.012, -0.012, squareDist(x, y, 0.97, 0.13)) })
  return canvas
}

const plateDesigns: ((p: PlateSpec) => Layer[])[] = [
  (p) => [
    { s: 'ring', c: p.gold, r: 0.95, w: 0.025, metal: true },
    { s: 'tulip', c: p.ink, n: 16, r: 0.82, l: 0.17, w: 0.13 },
    { s: 'leaf', c: p.ink2, n: 16, r: 0.81, l: 0.16, w: 0.07, a: 11.25 },
    { s: 'ring', c: p.ink, r: 0.69, w: 0.012 },
    { s: 'petal', c: p.ink2, n: 12, r: 0.42, l: 0.4, w: 0.13 },
    { s: 'petal', c: p.ink, n: 12, r: 0.32, l: 0.26, w: 0.1, a: 15 },
    { s: 'round', c: p.gold, l: 0.16, w: 0.16, metal: true },
  ],
  (p) => [
    { s: 'cusp', c: p.ink2, n: 20, r: 0.86, l: 0.17, w: 0.2 },
    { s: 'round', c: p.gold, n: 20, r: 0.86, l: 0.05, w: 0.05, metal: true },
    { s: 'ring', c: p.gold, r: 0.73, w: 0.022, metal: true },
    { s: 'paisley', c: p.ink, n: 8, r: 0.5, l: 0.32, w: 0.24 },
    { s: 'round', c: p.gold, n: 8, r: 0.45, l: 0.07, w: 0.07, metal: true },
    { s: 'star', c: p.ink2, n: 8, r: 0.26, l: 0.14 },
  ],
  (p) => [
    { s: 'ring', c: p.ink, r: 0.93, w: 0.05 },
    { s: 'diamond', c: p.ink, n: 24, r: 0.81, l: 0.13, w: 0.11 },
    { s: 'round', c: p.gold, n: 24, r: 0.81, l: 0.045, w: 0.045, a: 7.5, metal: true },
    { s: 'ring', c: p.ink2, r: 0.7, w: 0.025 },
    { s: 'cypress', c: p.ink2, n: 8, r: 0.46, l: 0.36, w: 0.17 },
    { s: 'tulip', c: p.ink, n: 8, r: 0.5, l: 0.2, w: 0.14, a: 22.5 },
    { s: 'star', c: p.gold, n: 10, r: 0.18, l: 0.1, metal: true },
  ],
]

function renderPlate(p: PlateSpec, design: number, size = 480): HTMLCanvasElement {
  const { canvas, g } = surface(size)
  const layers = plateDesigns[design](p)
  const base = rgb(p.base), vein = rgb(p.vein)
  const img = g.createImageData(size, size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, i = (y * size + x) * 4
    const warp = fbm(u * 3 + design * 9, v * 3, 3)
    const t = Math.pow(1 - Math.abs(Math.sin((u * 4 + v * 2.4 + warp * 5) * 2)), 7) * 0.7 + fbm(u * 8, v * 8, 2) * 0.16
    for (let c = 0; c < 3; c++) img.data[i + c] = base[c] + (vein[c] - base[c]) * t
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const scale = (size / 2) * 0.97
  g.setTransform(scale, 0, 0, scale, size / 2, size / 2)
  layers.forEach((k) => paintLayer(g, k))
  g.setTransform(1, 0, 0, 1, 0, 0)
  const { height, metal } = relief(size, scale, layers)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot((x / size) * 2 - 1, (y / size) * 2 - 1)
    const lip = smooth(0.985, 0.94, r) * 0.9 - smooth(0.93, 0.9, r) * 0.25
    height[y * size + x] = height[y * size + x] * 0.05 + lip - smooth(0.74, 0.62, r) * 0.7
  }
  light(g, size, { height, metal, bump: 0.05, gloss: 0.24, alpha: (x, y) => smooth(0.985, 0.972, Math.hypot(x, y)) })
  return canvas
}

type Stone = 'marble' | 'sandstone'
export function renderStone(kind: Stone, size = 384): HTMLCanvasElement {
  const { canvas, g } = surface(size)
  const img = g.createImageData(size, size)
  const height = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, i = y * size + x
    let col: number[]
    if (kind === 'marble') {
      const warp = fbm(u * 4, v * 4, 4, 4)
      const t = Math.pow(1 - Math.abs(Math.sin((u + v + warp * 1.6) * Math.PI * 2)), 9) * 0.5 + fbm(u * 8 + 3, v * 8, 3, 8) * 0.22
      col = [240 - t * 62, 232 - t * 66, 218 - t * 70]
      height[i] = fbm(u * 16, v * 16, 2, 16) * 0.05
    } else {
      const band = fbm(u * 2, v * 12 + fbm(u * 4, v * 4, 2, 4) * 2, 4, 4)
      const grain = hash(x, y)
      const t = band * 0.8 + grain * 0.2
      col = [120 + t * 62, 52 + t * 38, 40 + t * 28]
      height[i] = grain * 0.05 + fbm(u * 32, v * 32, 2, 32) * 0.12
    }
    col.forEach((c, k) => (img.data[i * 4 + k] = c))
    img.data[i * 4 + 3] = 255
  }
  g.putImageData(img, 0, 0)
  light(g, size, { height, bump: 0.03, gloss: 0.02, alpha: () => 1 })
  return canvas
}

/** The first-player marker: a gold sun on ivory marble, the same in every style. */
const SUN: TileSpec = { name: 'Sun tile', base: '#f3ead6', key: '#d9a441', layers: [
  { s: 'frame', c: '#d9a441', r: 0.88, w: 0.09, metal: true },
  { s: 'tri', c: '#d9a441', n: 12, r: 0.62, l: 0.34, w: 0.15, metal: true },
  { s: 'leaf', c: '#a3322c', n: 12, r: 0.57, l: 0.26, w: 0.09, a: 15 },
  { s: 'round', c: '#d9a441', l: 0.86, w: 0.86, metal: true },
  { s: 'ring', c: '#7d4a12', r: 0.35, w: 0.025 },
  { s: 'petal', c: '#fff3d2', n: 8, r: 0.17, l: 0.27, w: 0.12 },
  { s: 'round', c: '#a3322c', l: 0.13, w: 0.13 },
  { s: 'round', c: '#a3322c', r: 0.24, l: 0.13, w: 0.13, a: 135, corners: true },
] }

/** Paints every texture once and saves it to public/art (development only). */
export async function bake(only?: 'tiles' | 'furniture') {
  const save = async (name: string, c: HTMLCanvasElement) => {
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.9))
    const res = await fetch(`/__art?name=${name}`, { method: 'POST', body: blob })
    if (!res.ok) throw new Error(`Could not save ${name}`)
  }
  if (only === 'furniture') await save('sun', renderTile(SUN))
  if (only !== 'tiles') {
    const f = await import('./furniture')
    for (const [id, k] of Object.entries(f.CRAFTS)) {
      await save(`${id}-cloth`, f.cloth(k)); await save(`${id}-page`, f.folio(k, false)); await save(`${id}-wall`, f.wall(k))
      await save(`${id}-bench`, f.bench(k)); await save(`${id}-basin`, f.basin(k)); await save(`${id}-marble`, f.folio(k, true))
    }
  }
  const { BOTS } = await import('../game/bots')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { Portrait } = await import('../ui/Portrait')
  const { gouache } = await import('./gouache')
  for (const b of BOTS) {
    const { canvas, g } = surface(224), img = new Image()
    const svg = renderToStaticMarkup(Portrait({ botId: b.id })).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224"')
    img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
    await img.decode()
    g.drawImage(img, 0, 0, 224, 224)
    gouache(canvas, { wobble: 2.6, pool: 0.75, patch: 0.45, grain: 0.1 })
    await save(`face-${b.id}`, canvas)
  }
  if (only === 'furniture') return
  await save('sun', renderTile(SUN))
  await save('sandstone', renderStone('sandstone'))
  await save('marble', renderStone('marble'))
  for (const t of THEMES) {
    for (const [i, spec] of t.tiles.entries()) await save(`${t.id}-tile-${i}`, renderTile(spec))
    for (let i = 0; i < plateDesigns.length; i++) await save(`${t.id}-plate-${i}`, renderPlate(t.plate, i))
  }
}
