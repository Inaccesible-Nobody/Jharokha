import { useEffect, useState } from 'react'
import { applyTheme, loadStones } from './art/load'
import { themeById } from './art/themes'
import { usePrefs } from './prefs'
import { clearSaved, hasSaved, useLocalGame } from './ui/useLocalGame'
import { useOnline } from './net/online'
import { Landing } from './ui/Landing'
import { Setup } from './ui/Setup'
import { Lobby } from './ui/Lobby'
import { Game } from './ui/Game'
import { Tutorial } from './ui/Tutorial'
import { Styles } from './ui/Styles'
import type { Seat } from './game/engine'

type Screen = 'home' | 'setup' | 'online' | 'styles' | 'solo' | 'learn'
const invite = new URLSearchParams(location.search).get('room')?.toUpperCase().slice(0, 5) ?? ''

export function App() {
  const [screen, setScreen] = useState<Screen>(invite ? 'online' : 'home')
  const { theme } = usePrefs()
  const [ready, setReady] = useState(false)
  const local = useLocalGame(screen === 'solo')
  const online = useOnline()

  useEffect(() => {
    let live = true
    void Promise.all([loadStones(), applyTheme(themeById(theme))]).then(() => { if (live) setReady(true) })
    return () => { live = false }
  }, [theme])

  const home = () => {
    if (location.search) history.replaceState(null, '', location.pathname)
    setScreen('home')
  }
  const begin = (seats: Seat[]) => { local.start(seats); setScreen('solo') }

  if (screen === 'solo' && local.state)
    return <Game state={local.state} me={0} onMove={local.move} onExit={home}
      onAgain={() => local.start(local.state!.players.map(({ name, kind, botId }) => ({ name, kind, botId })))} />
  if (online.room?.game) {
    const r = online.room
    return <Game state={r.game!} me={r.you} onMove={online.move} clock={r.clock} error={online.error}
      onExit={() => { void online.leave(); home() }} leaveWarning
      onAgain={r.you === r.host ? online.start : undefined} />
  }
  if (screen === 'learn') return <Tutorial onExit={home} onPlay={() => setScreen('setup')} />

  return (
    <Landing ready={ready}>
      {(screen === 'home' && !online.room) && (
        <div className="menu">
          <h1>Jharokha</h1>
          <p className="tagline">Restore the palace wall, one tile at a time.</p>
          <nav>
            {hasSaved() && <button className="plaque" onClick={() => { local.resume(); setScreen('solo') }}>Resume game</button>}
            <button className="plaque" onClick={() => { clearSaved(); setScreen('setup') }}>Single player</button>
            <button className="plaque" onClick={() => setScreen('online')}>Multiplayer</button>
            <button className="plaque" onClick={() => setScreen('learn')}>How to play</button>
          </nav>
          <button className="textlink" onClick={() => setScreen('styles')}>Tile styles and sound</button>
        </div>
      )}
      {screen === 'setup' && <Setup onBack={home} onStart={begin} />}
      {screen === 'styles' && <Styles onBack={home} />}
      {(screen === 'online' || online.room) && screen !== 'setup' && screen !== 'styles' && <Lobby online={online} invite={invite} onBack={home} />}
    </Landing>
  )
}
