import { useState } from 'react'
import { BOTS } from '../game/bots'
import type { Seat } from '../game/engine'
import { prefs, usePrefs } from '../prefs'
import { Face } from './Face'
import { Panel } from './Panel'

export function Setup({ onBack, onStart }: { onBack: () => void; onStart: (s: Seat[]) => void }) {
  const { name } = usePrefs()
  const [picked, setPicked] = useState<string[]>(['noor'])
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p))
  return (
    <Panel title="Single player" onBack={onBack}>
      <label className="field">Your name
        <input value={name} maxLength={16} placeholder="Player" autoComplete="nickname" onChange={(e) => prefs.set({ name: e.target.value })} />
      </label>
      <p className="hint">Choose one to three rivals.</p>
      <ul className="rivalry">
        {BOTS.map((b) => (
          <li key={b.id}><button aria-pressed={picked.includes(b.id)} disabled={picked.length === 3 && !picked.includes(b.id)} onClick={() => toggle(b.id)}>
            <Face botId={b.id} name={b.name} />
            <span><b>{b.name}</b><em>{b.level}</em><small>{b.role}. {b.style}</small></span>
          </button></li>
        ))}
      </ul>
      <button className="primary" disabled={!picked.length} onClick={() => onStart([
        { name: name.trim() || 'Player', kind: 'human' },
        ...picked.map((id) => ({ name: BOTS.find((b) => b.id === id)!.name, kind: 'bot' as const, botId: id })),
      ])}>Start game</button>
    </Panel>
  )
}
