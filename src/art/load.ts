import type { Theme } from './themes'

const fetchImage = async (url: string) => {
  const img = new Image()
  img.src = url
  await img.decode().catch(() => {}) // a missing image must not block the game
  return img
}
const setVar = (name: string, url: string) => document.documentElement.style.setProperty(name, `url(${url})`)

let stones: Promise<HTMLImageElement> | null = null
/** Stone textures as CSS variables. Resolves with the sandstone image. */
export const loadStones = () => (stones ??= (async () => {
  setVar('--sandstone', '/art/sandstone.webp')
  setVar('--marble', '/art/marble.webp')
  const [sand] = await Promise.all([fetchImage('/art/sandstone.webp'), fetchImage('/art/marble.webp')])
  return sand
})())

export const tileUrl = (theme: Theme, i: number) => `/art/${theme.id}-tile-${i}.webp`
const plateUrl = (theme: Theme, i: number) => `/art/${theme.id}-plate-${i}.webp`

export async function applyTheme(theme: Theme) {
  const vars = [
    ...theme.tiles.map((_, i) => [`--tile-${i}`, tileUrl(theme, i)]),
    ...[0, 1, 2].map((i) => [`--plate-${i}`, plateUrl(theme, i)]),
    ...['cloth', 'page', 'marble', 'wall', 'bench', 'basin'].map((n) => [`--${n === 'marble' ? 'pale' : n}`, `/art/${theme.id}-${n}.webp`]),
  ]
  await Promise.all(vars.map(([, url]) => fetchImage(url)))
  vars.forEach(([name, url]) => setVar(name, url))
}
