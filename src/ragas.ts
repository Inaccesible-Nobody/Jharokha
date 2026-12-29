// Four regional moods for the improvised music. Melodies are invented as they
// play; only scale, tempo, instruments and drum feel come from each region.
export interface Mood {
  sa: number; scale: number[]; beat: number; beats: number
  lead: 'pluck' | 'bow' | 'flute' | 'reed'
  drone: number[]
  /** Per half-beat hits: B bass, T treble, K wooden clapper, C cymbal, S stick, . rest */
  drums: string[]
  density: number; octave: number; swing: number; ornament: number
}
export const MOODS: Record<string, Mood> = {
  // Slow evening courtyard: sitar-like strings, soft tabla
  mughal: { sa: 146.8, scale: [0, 2, 4, 6, 7, 9, 11], beat: 0.84, beats: 4, lead: 'pluck', drone: [1.5, 2, 2, 1], drums: ['B..T', 'T.T.', 'B.TT', 'T...'], density: 0.5, octave: 1, swing: 0, ornament: 0.15 },
  // Desert folk: bowed fiddle over khartal clappers and dholak
  jaipur: { sa: 164.8, scale: [0, 2, 4, 5, 7, 9, 10], beat: 0.56, beats: 4, lead: 'bow', drone: [1, 1.5], drums: ['B.KK', 'T.KT', 'BBKK', 'T.KK'], density: 0.68, octave: 1, swing: 0.06, ornament: 0.5 },
  // Kutch: twin flute and drone in a turning six-beat with dance sticks
  kutch: { sa: 174.6, scale: [0, 2, 3, 5, 7, 9, 10], beat: 0.36, beats: 6, lead: 'flute', drone: [1, 1.5, 2], drums: ['B.', 'S.', 'TT', 'B.', 'S.', 'TC'], density: 0.72, octave: 2, swing: 0, ornament: 0.35 },
  // Kerala: reed pipe with chenda rolls and hand cymbals
  kerala: { sa: 155.6, scale: [0, 2, 4, 7, 9], beat: 0.5, beats: 7, lead: 'reed', drone: [1, 1.5], drums: ['BT', 'TT', 'C.', 'BT', 'C.', 'BTT', 'C.'], density: 0.6, octave: 1, swing: 0, ornament: 0.6 },
}
