import { useState } from 'react'
import { BOTS } from '../game/bots'
import type { Online } from '../net/online'
import { prefs, usePrefs } from '../prefs'
import { Face } from './Face'
import { Panel } from './Panel'

export function Lobby({ online, invite, onBack }: { online: Online; invite: string; onBack: () => void }) {
  const { name } = usePrefs()
  const [code, setCode] = useState(invite)
  const [copied, setCopied] = useState(false)
  const { room, error, busy } = online

  if (!room) return (
    <Panel title="Multiplayer" onBack={onBack}>
      <label className="field">Your name
        <input value={name} maxLength={16} autoComplete="nickname" onChange={(e) => prefs.set({ name: e.target.value })} />
      </label>
      <form className="joinrow" onSubmit={(e) => { e.preventDefault(); void online.join(code, name) }}>
        <label className="field">Room code
          <input className="code" value={code} maxLength={5} autoCapitalize="characters" autoComplete="off" spellCheck={false}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
        </label>
        <button className="primary" disabled={busy || code.length !== 5 || !name.trim()}>Join room</button>
      </form>
      <p className="or">or</p>
      <button className="secondary" disabled={busy || !name.trim()} onClick={() => void online.create(name)}>Create a new room</button>
      {!name.trim() && <p className="hint">Enter your name to join or create a room.</p>}
      <p className="error" role="alert">{error}</p>
    </Panel>
  )

  const host = room.you === room.host
  const link = `${location.origin}/?room=${room.code}`
  const share = async () => {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Jharokha', text: `Join my room: ${room.code}`, url: link })
      else { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800) }
    } catch { /* share sheet dismissed */ }
  }
  const spare = BOTS.filter((b) => !room.seats.some((s) => s.botId === b.id))
  return (
    <Panel title="Your room" onBack={() => { void online.leave(); onBack() }}>
      <div className="roomcode"><strong>{room.code}</strong><button className="secondary" onClick={() => void share()}>{copied ? 'Link copied' : 'Share invite link'}</button></div>
      <ul className="seats">
        {[0, 1, 2, 3].map((i) => {
          const s = room.seats[i]
          return <li key={i} className={s ? '' : 'empty'}>
            {s ? <><Face botId={s.botId} name={s.name} /><span><b>{s.name}</b><small>{i === room.you ? 'You' : i === room.host ? 'Host' : s.kind === 'bot' ? `${BOTS.find((b) => b.id === s.botId)?.level} bot` : 'Player'}</small></span>
              {host && i !== room.you && <button className="textlink" disabled={busy} onClick={() => void online.removeSeat(i)}>Remove</button>}</> : 'Open seat'}
          </li>
        })}
      </ul>
      {host && room.seats.length < 4 && <div className="addbots"><p className="hint">Fill a seat with a bot</p>
        {spare.map((b) => <button key={b.id} disabled={busy} onClick={() => void online.addBot(b.id)}><Face botId={b.id} name={b.name} />{b.name}<small>{b.level}</small></button>)}
      </div>}
      {host ? <button className="primary" disabled={busy || room.seats.length < 2} onClick={() => void online.start()}>{room.seats.length < 2 ? 'Waiting for a second player' : 'Start game'}</button>
        : <p className="hint">Waiting for the host to start the game.</p>}
      <p className="error" role="alert">{error}</p>
    </Panel>
  )
}
