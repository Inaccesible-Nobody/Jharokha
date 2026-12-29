// Every sound is synthesised here; the music is improvised live, so it never loops.
import { prefs } from './prefs'

let ctx: AudioContext | null = null
let sfx: GainNode, music: GainNode, room: ConvolverNode
let timer = 0

function start() {
  if (ctx) return ctx
  ctx = new AudioContext()
  const out = ctx.createDynamicsCompressor()
  out.connect(ctx.destination)
  room = ctx.createConvolver()
  const n = ctx.sampleRate * 1.8, ir = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) }
  room.buffer = ir
  const wet = ctx.createGain(); wet.gain.value = 0.22
  room.connect(wet).connect(out)
  sfx = ctx.createGain(); music = ctx.createGain()
  for (const g of [sfx, music]) { g.connect(out); g.connect(room) }
  syncAudio()
  return ctx
}
export function syncAudio() {
  if (!ctx) return
  sfx.gain.setTargetAtTime(prefs.get().sound ? 0.8 : 0, ctx.currentTime, 0.05)
  music.gain.setTargetAtTime(prefs.get().music ? 0.34 : 0, ctx.currentTime, 0.3)
}
/** Call from a tap or key press: browsers only allow sound after one. */
export function wakeAudio() {
  const c = start()
  if (c.state === 'suspended') void c.resume()
  if (!timer) { nextBar = c.currentTime + 0.4; timer = window.setInterval(improvise, 250) }
}
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()) })

function tone(f: number, t: number, dur: number, vol: number, to: AudioNode, type: OscillatorType = 'sine', glide = f) {
  const o = ctx!.createOscillator(), g = ctx!.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(glide, t + dur * 0.4)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.02)
}
function hiss(t: number, dur: number, vol: number, from: number, to: number, dest: AudioNode, q = 1) {
  const n = Math.ceil(ctx!.sampleRate * dur), b = ctx!.createBuffer(1, n, ctx!.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain()
  s.buffer = b; f.type = 'bandpass'; f.Q.value = q
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f).connect(g).connect(dest); s.start(t)
}

/** Ceramic touching stone. */
export function clink(delay = 0, pitch = 1) {
  if (!ctx) return
  const t = ctx.currentTime + delay, f = 1900 * pitch * (0.94 + Math.random() * 0.12)
  ;[[1, 0.16], [1.83, 0.09], [2.91, 0.05]].forEach(([k, v], i) => tone(f * k, t, 0.13 - i * 0.025, v, sfx))
  hiss(t, 0.03, 0.22, 2600, 900, sfx)
}
export function pick() { clink(0, 1.35) }
export function crack() { if (ctx) { hiss(ctx.currentTime, 0.12, 0.35, 1400, 300, sfx); clink(0.03, 0.6) } }
export function chime(step: number, delay = 0) {
  if (!ctx) return
  const f = 440 * Math.pow(2, [0, 2, 4, 6, 7, 9, 11, 12, 14, 16][Math.min(step, 9)] / 12)
  clink(delay); tone(f, ctx.currentTime + delay, 0.9, 0.12, sfx); tone(f * 2.76, ctx.currentTime + delay, 0.4, 0.04, sfx)
}
export function swish() { if (ctx) { const t = ctx.currentTime; hiss(t, 2.7, 0.3, 380, 1500, sfx, 0.6); hiss(t + 0.3, 2.2, 0.12, 2600, 4200, sfx, 0.8) } }
export function fanfare() { [0, 2, 4, 7, 9].forEach((s, i) => chime(s, i * 0.16)) }

// --- Ambience: tanpura drone, plucked strings and soft hand drums -----------
const SA = 146.8
const SCALE = [0, 2, 4, 6, 7, 9, 11] // a bright evening scale
const hz = (deg: number) => SA * 2 * Math.pow(2, (SCALE[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7)) / 12)
const plucks = new Map<string, AudioBuffer>()

function pluck(f: number, t: number, vol: number, bright: number, secs: number) {
  const id = `${f.toFixed(1)}:${bright}`
  let b = plucks.get(id)
  if (!b) {
    const sr = ctx!.sampleRate, n = Math.floor(sr * secs), period = Math.round(sr / f)
    b = ctx!.createBuffer(1, n, sr)
    const d = b.getChannelData(0)
    for (let i = 0; i < n; i++) {
      if (i < period) d[i] = Math.random() * 2 - 1
      else { const a = d[i - period], c = d[Math.max(0, i - period - 1)]; d[i] = (a * bright + c * (1 - bright)) * 0.9965 }
    }
    // The curved bridge's buzz: gentle one-sided saturation.
    for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 1.6 + 0.25) - 0.245
    plucks.set(id, b)
  }
  const s = ctx!.createBufferSource(), g = ctx!.createGain()
  s.buffer = b; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + secs * 0.96)
  s.connect(g).connect(music); s.start(t)
}

let nextBar = 0, note = 4, bar = 0
function improvise() {
  if (!ctx || ctx.state !== 'running' || !prefs.get().music) { if (ctx) nextBar = Math.max(nextBar, ctx.currentTime + 0.2); return }
  if (nextBar > ctx.currentTime + 0.6) return
  const t = Math.max(nextBar, ctx.currentTime + 0.05), beat = 0.42
  ;[SA * 1.5, SA * 2, SA * 2, SA].forEach((f, i) => pluck(f, t + i * beat * 2, 0.16, 0.62, 4))
  if (bar % 4 !== 3) for (let i = 0; i < 8; i++) {
    if (Math.random() < (i % 2 ? 0.34 : 0.62)) {
      note += Math.floor(Math.random() * 5) - 2
      note = Math.max(-1, Math.min(11, note + (note > 8 ? -1 : note < 1 ? 1 : 0)))
      pluck(hz(note), t + i * beat, 0.2 + Math.random() * 0.08, 0.78, 2.4)
    }
  }
  if (bar > 1) [1, 0, 0.5, 0, 0.8, 0.4, 0.6, 0].forEach((v, i) => {
    const at = t + i * beat
    if (v && i % 4 === 0) tone(92, at, 0.5, 0.42 * v, music, 'sine', 68)
    if (v && i % 4) { tone(330, at, 0.16, 0.16 * v, music, 'sine', 318); hiss(at, 0.04, 0.07 * v, 1800, 900, music) }
  })
  bar++; nextBar = t + beat * 8
}
