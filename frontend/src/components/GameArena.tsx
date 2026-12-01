import { useEffect, useRef, useState } from 'react'
import mageUrl from '../assets/ruby-mage.png'
import { loadSprite, startArena } from '../game/arenaEngine'
import { bindKeyboard } from '../game/movement'

export function GameArena({ player }: { player: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let active = true
    let stop: (() => void) | undefined
    const keyboard = bindKeyboard(canvas)
    canvas.focus({ preventScroll: true })
    loadSprite(mageUrl).then((mage) => {
      if (active) stop = startArena(canvas, mage, keyboard.read)
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => {
      active = false
      stop?.()
      keyboard.dispose()
    }
  }, [])

  return (
    <>
      <div className="arena">
        <canvas ref={canvasRef} tabIndex={0} aria-label="Arena do Ruby Mage" aria-describedby="arena-controls" />
        <span className="tag">{player.trim()}</span>
      </div>
      <p id="arena-controls" className="arena-controls">
        {failed ? 'Não foi possível carregar a arena.' : 'Mova o Ruby Mage com WASD ou as setas.'}
      </p>
    </>
  )
}
