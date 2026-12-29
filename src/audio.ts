// Every sound is synthesised here; the music is improvised live, so it never loops.
import { prefs } from './prefs'
import { MOODS, type Mood } from './ragas'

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

// --- Music: each tile style has its own mood (see ragas.ts) -----------------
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

/** Sustained voices: a bowed fiddle, a breathy flute or a nasal reed. */
function sing(kind: 'bow' | 'flute' | 'reed', f: number, from: number, t: number, dur: number, vol: number) {
  const g = ctx!.createGain(), body = ctx!.createBiquadFilter(), o = ctx!.createOscillator()
  const vib = ctx!.createOscillator(), depth = ctx!.createGain()
  o.type = kind === 'flute' ? 'triangle' : 'sawtooth'
  // Slide in from the previous note, as the hand would
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.09, dur * 0.4))
  vib.frequency.value = 5.3 + Math.random(); depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(f * (kind === 'flute' ? 0.007 : 0.011), t + dur)
  vib.connect(depth).connect(o.frequency)
  body.type = kind === 'flute' ? 'lowpass' : 'bandpass'
  body.frequency.value = kind === 'flute' ? f * 3 : kind === 'bow' ? 1250 : 1700; body.Q.value = kind === 'flute' ? 0.5 : 0.8
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.05)
  g.gain.setValueAtTime(vol * 0.8, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08)
  o.connect(body).connect(g).connect(music)
  for (const x of [o, vib]) { x.start(t); x.stop(t + dur + 0.1) }
  if (kind === 'flute') hiss(t, dur * 0.7, vol * 0.13, f * 2, f * 2.2, music, 3)
}
function hit(c: string, t: number, v: number, m: Mood) {
  const low = m.lead === 'reed' ? 120 : 88
  if (c === 'B') tone(low * 1.35, t, 0.42, 0.42 * v, music, 'sine', low * 0.72)
  if (c === 'T') { tone(m.lead === 'reed' ? 430 : 330, t, 0.13, 0.15 * v, music, 'sine', 300); hiss(t, 0.035, 0.09 * v, 2100, 1000, music) }
  if (c === 'K') { tone(1240, t, 0.045, 0.07 * v, music, 'triangle'); hiss(t, 0.02, 0.1 * v, 3200, 2600, music, 3) }
  if (c === 'S') { tone(890, t, 0.06, 0.13 * v, music, 'triangle'); tone(1370, t, 0.04, 0.07 * v, music, 'triangle') }
  if (c === 'C') [2630, 3410, 4720].forEach((f) => tone(f, t, 0.36, 0.022 * v, music))
}

interface Note { at: number; len: number; deg: number }
let nextBar = 0, bar = 0, mood = '', phrase: Note[] = [], answer: Note[] = [], prev = 0

function compose(m: Mood, start: number, home: boolean): Note[] {
  const out: Note[] = [], n = m.scale.length
  let deg = start
  for (let at = 0; at < m.beats * 2;) {
    const len = Math.random() < 0.32 ? 3 : Math.random() < 0.5 ? 2 : 1
    if (Math.random() < m.density + (at % 4 === 0 ? 0.3 : 0)) {
      deg += [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]
      deg = Math.max(-2, Math.min(n + 2, deg))
      out.push({ at, len: Math.min(len, m.beats * 2 - at), deg })
    }
    at += len
  }
  if (home && out.length) out[out.length - 1] = { ...out[out.length - 1], deg: 0, len: m.beats * 2 - out[out.length - 1].at }
  return out
}
function improvise() {
  if (!ctx || ctx.state !== 'running' || !prefs.get().music) { if (ctx) nextBar = Math.max(nextBar, ctx.currentTime + 0.2); return }
  const id = MOODS[prefs.get().theme] ? prefs.get().theme : 'mughal', m = MOODS[id]
  if (id !== mood) { mood = id; bar = 0; prev = 0 }
  if (nextBar > ctx.currentTime + 0.6) return
  const t = Math.max(nextBar, ctx.currentTime + 0.05), half = m.beat / 2, n = m.scale.length
  const hz = (d: number) => m.sa * m.octave * Math.pow(2, (m.scale[((d % n) + n) % n] + 12 * Math.floor(d / n)) / 12)
  // Tunes run A A B A over eight bars, then a fresh one begins.
  const slot = bar % 8
  if (slot === 0) { phrase = compose(m, Math.floor(Math.random() * 4), true); answer = compose(m, 4, false) }
  const line = slot === 7 && m.lead === 'pluck' ? [] : slot === 4 || slot === 5 ? answer : phrase
  m.drone.forEach((k, i) => pluck(m.sa * k, t + (i * m.beat * m.beats) / m.drone.length, 0.12, 0.62, 3.4))
  if (bar > 0) for (const x of line) {
    const at = t + x.at * half + (x.at % 2 ? m.swing * m.beat : 0), f = hz(x.deg), dur = x.len * half * 0.96, vol = 0.8 + Math.random() * 0.3
    if (m.lead === 'pluck') pluck(f, at, 0.24 * vol, 0.78, 2.4)
    else {
      if (Math.random() < m.ornament && x.len > 1) { sing(m.lead, hz(x.deg + 1), prev || f, at, half * 0.28, 0.1); sing(m.lead, f, hz(x.deg + 1), at + half * 0.28, dur - half * 0.28, 0.12 * vol) }
      else sing(m.lead, f, prev || f, at, dur, 0.12 * vol)
    }
    prev = f
  }
  if (bar > 1) m.drums.forEach((cell, b) => [...cell].forEach((c, i) => {
    hit(c, t + (b + i / cell.length) * m.beat + Math.random() * 0.008, (b === 0 && i === 0 ? 1 : 0.7) * (0.8 + Math.random() * 0.3), m)
  }))
  bar++; nextBar = t + m.beat * m.beats
}
