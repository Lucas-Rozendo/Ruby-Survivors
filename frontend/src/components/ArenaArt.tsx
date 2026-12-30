import { useEffect, useRef } from 'react'
import { height, paintArena, width } from '../game/paintArena'
import { drawActor, loadActors } from '../game/actorArt'

export function ArenaArt({ champions = false }: { champions?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    paintArena(context, true)
    if (!champions) return

    let active = true
    void loadActors().then(actors => {
      if (!active) return
      const x = Math.round(width * .73), y = Math.round(height * .74)
      const glow = context.createRadialGradient(x, y - 28, 3, x, y - 28, 85)
      glow.addColorStop(0, '#db466850')
      glow.addColorStop(1, '#db466800')
      context.fillStyle = glow
      context.fillRect(x - 85, y - 113, 170, 170)
      context.imageSmoothingEnabled = false
      drawActor(context, actors, 'golem', 0, x + 9, y - 26, 108)
      drawActor(context, actors, 'knight', 0, x - 31, y + 5, 55)
      drawActor(context, actors, 'mage', 0, x + 34, y + 12, 56)
      drawActor(context, actors, 'archer', 0, x + 65, y + 21, 52)
    }).catch(() => {})
    return () => { active = false }
  }, [champions])

  return <canvas ref={canvas} width={width} height={height} aria-hidden="true" />
}
