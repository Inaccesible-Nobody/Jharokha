import { BOTS } from '../game/bots'

const LOOK: Record<string, { skin: string; bg: string; cloth: string; trim: string; hair: string; kind: 'cap' | 'veil' | 'turban' | 'braid' | 'elder' }> = {
  chhotu: { skin: '#b9794c', bg: '#7fb0a4', cloth: '#d9622b', trim: '#f3d48b', hair: '#1d1413', kind: 'cap' },
  tara: { skin: '#a8673f', bg: '#efb94a', cloth: '#b8245f', trim: '#f7e2b0', hair: '#1d1413', kind: 'braid' },
  noor: { skin: '#c98d62', bg: '#35557f', cloth: '#1c7a63', trim: '#f1cf7e', hair: '#231614', kind: 'veil' },
  veer: { skin: '#99592f', bg: '#d98c4a', cloth: '#a3232b', trim: '#f4c45c', hair: '#15100f', kind: 'turban' },
  kesar: { skin: '#b47a50', bg: '#5b2440', cloth: '#e39a24', trim: '#fff0c9', hair: '#ece6da', kind: 'elder' },
}
/** Small painted portraits in the manner of court miniatures. */
export function Face({ botId, name }: { botId?: string; name: string }) {
  const k = botId ? LOOK[botId] : undefined
  if (!k) return <span className="face face-letter" aria-hidden>{name.slice(0, 1).toUpperCase()}</span>
  const turban = k.kind === 'turban' || k.kind === 'elder'
  return (
    <svg className="face" viewBox="0 0 100 100" role="img" aria-label={BOTS.find((b) => b.id === botId)?.name}>
      <rect width="100" height="100" fill={k.bg} />
      <circle cx="50" cy="45" r="37" fill={k.trim} opacity=".32" />
      {k.kind === 'veil' && <path d="M20 100Q14 14 50 11Q86 14 80 100Z" fill={k.cloth} />}
      {k.kind === 'braid' && <><path d="M27 60Q20 18 50 17Q80 18 73 60Z" fill={k.hair} /><path d="M70 52q13 14 6 44l-8 0q5-26-3-40z" fill={k.hair} /></>}
      <path d="M12 100Q18 78 42 75H58Q82 78 88 100Z" fill={k.cloth} />
      <path d="M42 66h16v11q-8 9-16 0z" fill={k.skin} /><path d="M42 70q8 7 16 0v4q-8 8-16 0z" fill="#000" opacity=".16" />
      <path d="M31 44Q30 23 50 23Q70 23 69 44Q68 62 50 71Q32 62 31 44Z" fill={k.skin} />
      <path d="M50 24Q70 23 69 44Q68 62 50 71Q63 56 60 40Q58 28 50 24Z" fill="#000" opacity=".1" />
      {!turban && k.kind !== 'cap' && <path d="M30 46Q29 21 50 21Q71 21 70 46Q64 32 50 28Q36 32 30 46Z" fill={k.hair} />}
      {k.kind === 'cap' && <><path d="M30 41Q32 22 50 22Q68 22 70 41Q50 31 30 41Z" fill={k.hair} /><path d="M31 32Q34 13 50 13Q66 13 69 32Q50 24 31 32Z" fill={k.cloth} /><path d="M31 32Q50 24 69 32" stroke={k.trim} strokeWidth="3.4" fill="none" /></>}
      {turban && <><path d="M25 38Q20 9 52 8Q82 11 75 38Q62 26 48 27Q34 28 25 38Z" fill={k.cloth} />
        <path d="M27 31Q44 8 71 15M26 37Q48 14 76 27M36 14Q58 18 75 36" stroke="#000" strokeOpacity=".2" strokeWidth="2.2" fill="none" />
        <circle cx="50" cy="20" r="4.4" fill={k.trim} /><path d="M50 16Q45 6 53 1Q57 8 50 16Z" fill={k.trim} /></>}
      <path d="M36 41q6-5 11-1M53 40q6-4 11 1" stroke={k.kind === 'elder' ? k.hair : '#20120f'} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M36 47q6-5 11 0q-6 4-11 0zM53 47q6-5 11 0q-6 4-11 0z" fill="#fff8ec" />
      <circle cx="42" cy="46.6" r="2.3" fill="#20120f" /><circle cx="58.6" cy="46.6" r="2.3" fill="#20120f" />
      <path d="M50 46q-1 7-3 9q3 2 6 0" stroke="#4a2413" strokeWidth="1.5" fill="none" />
      <path d="M43 61q7 5 14 0q-7-3-14 0z" fill={k.kind === 'veil' || k.kind === 'braid' ? '#a52a32' : '#7d3a2a'} />
      {k.kind === 'veil' && <><path d="M27 60Q26 20 50 19Q74 20 73 60" stroke={k.trim} strokeWidth="3" fill="none" /><circle cx="50" cy="29" r="3" fill={k.trim} /></>}
      {k.kind === 'braid' && <><circle cx="50" cy="36" r="1.9" fill="#b8245f" /><circle cx="30.5" cy="57" r="3" fill={k.trim} /><circle cx="69.5" cy="57" r="3" fill={k.trim} /></>}
      {k.kind === 'turban' && <path d="M50 58q-9-2-17 3q-1-5-3-6q0 10 9 9q8 0 11-4q3 4 11 4q9 1 9-9q-2 1-3 6q-8-5-17-3z" fill={k.hair} />}
      {k.kind === 'elder' && <path d="M31 48Q32 60 42 58Q50 55 58 58Q68 60 69 48Q73 72 50 90Q27 72 31 48ZM43 61q7 5 14 0q-7-3-14 0z" fill={k.hair} fillRule="evenodd" />}
      <path d="M36 78Q50 90 64 78" stroke={k.trim} strokeWidth="3" fill="none" strokeDasharray="1 4" strokeLinecap="round" />
    </svg>
  )
}
