import { THEMES } from '../art/themes'
import { tileUrl } from '../art/load'
import { isUnlocked, prefs, usePrefs } from '../prefs'
import { syncAudio } from '../audio'
import { Panel } from './Panel'

export function SoundToggles() {
  const p = usePrefs()
  const flip = (k: 'sound' | 'music') => { prefs.set({ [k]: !p[k] }); syncAudio() }
  return (
    <div className="toggles">
      <button role="switch" aria-checked={p.music} onClick={() => flip('music')}><i />Music</button>
      <button role="switch" aria-checked={p.sound} onClick={() => flip('sound')}><i />Sound effects</button>
    </div>
  )
}
export function Styles({ onBack }: { onBack: () => void }) {
  const p = usePrefs()
  return (
    <Panel title="Tile styles and sound" onBack={onBack}>
      <SoundToggles />
      <p className="hint">Each style brings its own music.</p>
      <ul className="styles">
        {THEMES.map((t) => {
          const open = isUnlocked(t.id, p)
          return <li key={t.id}><button aria-pressed={p.theme === t.id} disabled={!open} onClick={() => prefs.set({ theme: t.id })}>
            <span className="swatches">{t.tiles.map((x, i) => <span key={x.name} className="tile" style={{ backgroundImage: `url(${tileUrl(t, i)})` }} />)}</span>
            <b>{t.name}</b><small>{open ? t.blurb : `To unlock: ${t.unlock.toLowerCase()}`}</small>
          </button></li>
        })}
      </ul>
    </Panel>
  )
}
