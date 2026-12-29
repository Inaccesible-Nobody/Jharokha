import { useEffect, useRef, useState, type ReactNode } from 'react'
import { loadStones } from '../art/load'
import { paintScene } from '../art/scene'
import { hangCurtain, type Curtain } from '../art/curtain'
import { swish, wakeAudio } from '../audio'

// The curtains rise once per visit; returning to the menu finds them open.
let opened = false

export function Landing({ ready, children }: { ready: boolean; children: ReactNode }) {
  const scene = useRef<HTMLCanvasElement>(null), cloth = useRef<HTMLCanvasElement>(null)
  const curtain = useRef<Curtain | null>(null)
  const [shown, setShown] = useState(opened)
  const [painted, setPainted] = useState(false)

  useEffect(() => {
    let live = true
    curtain.current = hangCurtain(cloth.current!, opened)
    const paint = () => void loadStones().then((stone) => {
      if (live && scene.current) { paintScene(scene.current, stone); setPainted(true) }
    })
    paint()
    let t = 0
    const onResize = () => { clearTimeout(t); t = window.setTimeout(paint, 150) }
    addEventListener('resize', onResize)
    return () => { live = false; clearTimeout(t); removeEventListener('resize', onResize); curtain.current?.dispose() }
  }, [])

  const part = () => {
    if (opened || !painted) return
    opened = true
    setTimeout(() => setShown(true), 900)
    if (!curtain.current) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still) { curtain.current.dispose(); curtain.current = hangCurtain(cloth.current!, true); setShown(true) }
    else { swish(); void curtain.current.open() }
  }
  useEffect(() => {
    if (!ready || !painted || opened) return
    const t = setTimeout(part, 1100)
    return () => clearTimeout(t)
  })

  return (
    <main className="landing" onPointerDown={() => { wakeAudio(); part() }}>
      <canvas ref={scene} className="scene" aria-hidden />
      <div className={`stage ${shown ? 'is-shown' : ''}`} inert={!shown}>{children}</div>
      <canvas ref={cloth} className="cloth" aria-hidden />
    </main>
  )
}
