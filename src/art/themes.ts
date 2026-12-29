import type { Layer } from './shapes'

export interface TileSpec { name: string; base: string; key: string; layers: Layer[] }
export interface PlateSpec { base: string; vein: string; rim: string; ink: string; ink2: string; gold: string }
export interface Theme {
  id: string
  name: string
  place: string
  blurb: string
  unlock: string
  tiles: TileSpec[]
  plate: PlateSpec
}

const GOLD = '#d9a441'

export const THEMES: Theme[] = [
  {
    id: 'mughal', name: 'Mughal Garden', place: 'Agra and Fatehpur Sikri',
    blurb: 'Palace flowers in inlaid stone colours. Slow strings and tabla.', unlock: 'Yours from the start',
    plate: { base: '#efe7d8', vein: '#b9a88f', rim: '#e6dac3', ink: '#a3282d', ink2: '#1f6a4c', gold: GOLD },
    tiles: [
      { name: 'Indigo lotus', base: '#f1eadb', key: '#22348f', layers: [
        { s: 'petal', c: '#5b76cf', n: 8, r: 0.5, l: 0.62, w: 0.34, a: 22.5 },
        { s: 'petal', c: '#22348f', n: 8, r: 0.44, l: 0.72, w: 0.32 },
        { s: 'petal', c: '#a9bcf0', n: 8, r: 0.3, l: 0.3, w: 0.1 },
        { s: 'round', c: GOLD, l: 0.24, w: 0.24, metal: true },
        { s: 'drop', c: '#22348f', n: 8, r: 0.3, l: 0.26, w: 0.13, a: 22.5, corners: true },
      ] },
      { name: 'Madder poppy', base: '#f4e8d2', key: '#b3262b', layers: [
        { s: 'leaf', c: '#2f7a4f', n: 4, r: 0.68, l: 0.5, w: 0.24, a: 45 },
        { s: 'cusp', c: '#b3262b', n: 4, r: 0.44, l: 0.74, w: 0.72 },
        { s: 'drop', c: '#e5695a', n: 4, r: 0.5, l: 0.34, w: 0.2 },
        { s: 'round', c: '#3a1420', l: 0.3, w: 0.3 },
        { s: 'round', c: GOLD, n: 8, r: 0.2, l: 0.06, w: 0.06, metal: true },
      ] },
      { name: 'Marigold', base: '#8e2f22', key: '#ee9d1c', layers: [
        { s: 'cusp', c: '#d9760f', n: 14, r: 0.6, l: 0.36, w: 0.3 },
        { s: 'cusp', c: '#f0a11f', n: 12, r: 0.42, l: 0.34, w: 0.26, a: 15 },
        { s: 'cusp', c: '#f9c645', n: 8, r: 0.23, l: 0.28, w: 0.22 },
        { s: 'round', c: '#b4530c', l: 0.2, w: 0.2 },
        { s: 'round', c: '#f4d9a0', n: 3, r: 0.2, l: 0.1, w: 0.1, a: 105, corners: true },
      ] },
      { name: 'Emerald cypress', base: '#dfe8cf', key: '#136b4a', layers: [
        { s: 'frame', c: '#136b4a', r: 0.86, w: 0.05 },
        { s: 'cypress', c: '#136b4a', l: 1.44, w: 0.72 },
        { s: 'cypress', c: '#4fa978', l: 0.86, w: 0.32, r: -0.04 },
        { s: 'drop', c: '#c4483a', n: 2, r: 0.56, l: 0.36, w: 0.2, a: 90 },
        { s: 'round', c: GOLD, n: 4, r: 0.96, l: 0.12, w: 0.12, a: 45, metal: true },
      ] },
      { name: 'Turquoise jaali', base: '#0f8d96', key: '#0f8d96', layers: [
        { s: 'star', c: '#f3ecdc', n: 8, r: 0.88, l: 0.58 },
        { s: 'star', c: '#0b6c78', n: 8, r: 0.7, l: 0.46 },
        { s: 'star', c: '#f3ecdc', n: 8, r: 0.46, l: 0.22, a: 22.5 },
        { s: 'round', c: GOLD, l: 0.18, w: 0.18, metal: true },
        { s: 'diamond', c: '#f3ecdc', r: 0.2, l: 0.24, w: 0.24, a: 135, corners: true },
      ] },
    ],
  },
  {
    id: 'jaipur', name: 'Jaipur Blue', place: 'Rajasthan',
    blurb: 'Cobalt and turquoise on milky quartz glaze. Desert fiddle and clappers.', unlock: 'Finish 1 game',
    plate: { base: '#eef3f4', vein: '#cfe0e6', rim: '#1f4fa8', ink: '#1a449c', ink2: '#17a0a8', gold: '#e8b23a' },
    tiles: [
      { name: 'Cobalt vine', base: '#f2f6f6', key: '#1a3f9e', layers: [
        { s: 'ring', c: '#1a3f9e', r: 0.42, w: 0.06 },
        { s: 'leaf', c: '#1a3f9e', n: 9, r: 0.66, l: 0.42, w: 0.22, a: 10 },
        { s: 'leaf', c: '#6f95de', n: 6, r: 0.24, l: 0.28, w: 0.16 },
        { s: 'round', c: '#1a3f9e', n: 4, r: 1.16, l: 0.2, w: 0.2, a: 45 },
      ] },
      { name: 'Turquoise paisley', base: '#17a0a8', key: '#17a0a8', layers: [
        { s: 'paisley', c: '#f4f8f5', n: 2, r: 0.4, l: 0.86, w: 0.66, a: 35 },
        { s: 'paisley', c: '#123f8c', n: 2, r: 0.35, l: 0.5, w: 0.36, a: 35 },
        { s: 'round', c: '#f3c84b', n: 2, r: 0.27, l: 0.14, w: 0.14, a: 30 },
        { s: 'drop', c: '#f4f8f5', n: 2, r: 0.7, l: 0.3, w: 0.16, a: 125 },
      ] },
      { name: 'Mustard daisy', base: '#f6efd6', key: '#e2a315', layers: [
        { s: 'drop', c: '#e2a315', n: 10, r: 0.5, l: 0.66, w: 0.28 },
        { s: 'round', c: '#8a4b12', l: 0.36, w: 0.36 },
        { s: 'round', c: '#f7d873', n: 6, r: 0.1, l: 0.07, w: 0.07 },
        { s: 'petal', c: '#2a5fb8', r: 0.34, l: 0.4, w: 0.18, a: 135, corners: true },
      ] },
      { name: 'Rose lattice', base: '#fbeeee', key: '#c94a73', layers: [
        { s: 'diamond', c: '#c94a73', n: 4, r: 0.5, l: 0.7, w: 0.5 },
        { s: 'diamond', c: '#f6c6d3', n: 4, r: 0.5, l: 0.36, w: 0.24 },
        { s: 'tulip', c: '#8f2450', n: 4, r: 0.72, l: 0.4, w: 0.34, a: 45 },
        { s: 'round', c: '#8f2450', l: 0.2, w: 0.2 },
      ] },
      { name: 'Midnight star', base: '#141d4a', key: '#141d4a', layers: [
        { s: 'star', c: '#dfeaf4', n: 6, r: 0.84, l: 0.34 },
        { s: 'star', c: '#3a63c4', n: 6, r: 0.6, l: 0.24 },
        { s: 'round', c: '#dfeaf4', n: 6, r: 0.7, l: 0.1, w: 0.1, a: 30 },
        { s: 'round', c: '#f3c84b', l: 0.2, w: 0.2 },
      ] },
    ],
  },
  {
    id: 'kutch', name: 'Kutch Mirror', place: 'Gujarat',
    blurb: 'Bright embroidery colours set with little mirrors. Flute and dance sticks.', unlock: 'Win a game',
    plate: { base: '#e9d3b0', vein: '#c9a679', rim: '#8e2447', ink: '#b51f56', ink2: '#1d7f7a', gold: '#dfe6ea' },
    tiles: [
      { name: 'Rani mirror', base: '#b81860', key: '#b81860', layers: [
        { s: 'tri', c: '#f8c13a', n: 16, r: 0.72, l: 0.24, w: 0.22 },
        { s: 'ring', c: '#fff3dc', r: 0.52, w: 0.07 },
        { s: 'round', c: '#dbe7ee', l: 0.78, w: 0.78, metal: true },
        { s: 'round', c: '#dbe7ee', r: 0.18, l: 0.2, w: 0.2, a: 135, corners: true, metal: true },
      ] },
      { name: 'Saffron camel-bell', base: '#f08a1b', key: '#f08a1b', layers: [
        { s: 'cusp', c: '#7a1f3d', n: 4, r: 0.52, l: 0.6, w: 0.5 },
        { s: 'round', c: '#dbe7ee', n: 4, r: 0.55, l: 0.2, w: 0.2, metal: true },
        { s: 'diamond', c: '#fff3dc', n: 4, r: 0.62, l: 0.44, w: 0.16, a: 45 },
        { s: 'round', c: '#fff3dc', l: 0.2, w: 0.2 },
      ] },
      { name: 'Teal peacock eye', base: '#f7ead0', key: '#0f7f7c', layers: [
        { s: 'drop', c: '#0f7f7c', n: 6, r: 0.52, l: 0.78, w: 0.44 },
        { s: 'drop', c: '#f4b52e', n: 6, r: 0.62, l: 0.4, w: 0.25 },
        { s: 'round', c: '#253b94', n: 6, r: 0.7, l: 0.15, w: 0.15 },
        { s: 'round', c: '#dbe7ee', l: 0.24, w: 0.24, metal: true },
      ] },
      { name: 'Indigo chevron', base: '#2b2f7e', key: '#2b2f7e', layers: [
        { s: 'tri', c: '#fff3dc', n: 4, r: 0.72, l: 0.36, w: 0.9 },
        { s: 'tri', c: '#e2447c', n: 4, r: 0.66, l: 0.2, w: 0.48 },
        { s: 'tri', c: '#f4b52e', n: 4, r: 0.24, l: 0.32, w: 0.4, a: 180 },
        { s: 'round', c: '#dbe7ee', l: 0.22, w: 0.22, metal: true },
      ] },
      { name: 'Parrot stitch', base: '#5f9c2e', key: '#5f9c2e', layers: [
        { s: 'frame', c: '#fff3dc', r: 0.76, w: 0.06 },
        { s: 'leaf', c: '#fff3dc', n: 8, r: 0.42, l: 0.5, w: 0.24 },
        { s: 'leaf', c: '#c02650', n: 8, r: 0.42, l: 0.3, w: 0.12 },
        { s: 'round', c: '#dbe7ee', l: 0.24, w: 0.24, metal: true },
      ] },
    ],
  },
  {
    id: 'kerala', name: 'Kerala Mural', place: 'Malabar coast',
    blurb: 'Temple-wall ochres, leaf greens and lamp black. Reed pipe, drums and cymbals.', unlock: 'Score 60 in one game',
    plate: { base: '#c78c3a', vein: '#a86f28', rim: '#d9a648', ink: '#7a2413', ink2: '#3d5a24', gold: '#f2cf72' },
    tiles: [
      { name: 'Red ochre lotus', base: '#f0cf86', key: '#b0381a', layers: [
        { s: 'cusp', c: '#b0381a', n: 6, r: 0.5, l: 0.72, w: 0.5 },
        { s: 'petal', c: '#f4b173', n: 6, r: 0.5, l: 0.46, w: 0.16 },
        { s: 'petal', c: '#3f6b2a', n: 6, r: 0.66, l: 0.5, w: 0.16, a: 30 },
        { s: 'round', c: '#f0cf86', l: 0.24, w: 0.24 },
      ] },
      { name: 'Banana leaf', base: '#2f6230', key: '#2f6230', layers: [
        { s: 'petal', c: '#9cc255', n: 4, r: 0.52, l: 0.94, w: 0.42, a: 45 },
        { s: 'petal', c: '#2f6230', n: 4, r: 0.52, l: 0.74, w: 0.07, a: 45 },
        { s: 'tulip', c: '#e6b33e', n: 4, r: 0.62, l: 0.42, w: 0.3 },
        { s: 'round', c: '#b0381a', l: 0.22, w: 0.22 },
      ] },
      { name: 'Lamp black', base: '#26201d', key: '#26201d', layers: [
        { s: 'ring', c: '#e6b33e', r: 0.8, w: 0.05, metal: true },
        { s: 'drop', c: '#f0cf86', n: 5, r: 0.44, l: 0.6, w: 0.34 },
        { s: 'drop', c: '#d2521f', n: 5, r: 0.38, l: 0.34, w: 0.17 },
        { s: 'round', c: '#e6b33e', n: 5, r: 0.62, l: 0.12, w: 0.12, a: 36, metal: true },
      ] },
      { name: 'Backwater fish', base: '#dfe7d6', key: '#2c6f8f', layers: [
        { s: 'fish', c: '#2c6f8f', n: 2, r: 0.42, l: 1.1, w: 0.5, a: 90 },
        { s: 'round', c: '#dfe7d6', n: 2, r: 0.72, l: 0.09, w: 0.09, a: 82 },
        { s: 'petal', c: '#9ccbd6', n: 2, r: 0.42, l: 0.5, w: 0.14, a: 90 },
        { s: 'drop', c: '#b0381a', n: 2, r: 0.62, l: 0.42, w: 0.28 },
        { s: 'round', c: '#2c6f8f', n: 4, r: 1.05, l: 0.16, w: 0.16, a: 45 },
      ] },
      { name: 'Temple gold', base: '#d99a22', key: '#d99a22', layers: [
        { s: 'star', c: '#7a2413', n: 12, r: 0.86, l: 0.6 },
        { s: 'star', c: '#f7d579', n: 12, r: 0.6, l: 0.38, metal: true },
        { s: 'round', c: '#7a2413', l: 0.5, w: 0.5 },
        { s: 'petal', c: '#f7d579', n: 4, r: 0.12, l: 0.2, w: 0.12, metal: true },
      ] },
    ],
  },
]
export const themeById = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES[0]
