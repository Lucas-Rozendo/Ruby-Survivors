import { useEffect, useRef } from 'react'
import { height, paintArena, width } from '../game/paintArena'
import { drawActor, loadActors } from '../game/actorArt'
import { drawHero, loadHeroes } from '../game/heroArt'
import type { ClassId } from '../game/classes'

export function ArenaArt({ champions = false }: { champions?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    paintArena(context, true)
    if (!champions) return

    let active = true
    void Promise.all([loadActors(), loadHeroes()]).then(([actors, heroes]) => {
      if (!active) return
      const x = Math.round(width * .73), y = Math.round(height * .74)
      const glow = context.createRadialGradient(x, y - 28, 3, x, y - 28, 85)
      glow.addColorStop(0, '#db466850')
      glow.addColorStop(1, '#db466800')
      context.fillStyle = glow
      context.fillRect(x - 85, y - 113, 170, 170)
      context.imageSmoothingEnabled = false
      drawActor(context, actors, 'golem', 0, x + 9, y - 12, 86)
      const party: [ClassId, number, number][] = [['knight', -48, 4], ['mage', -14, 13], ['archer', 22, 13], ['necromancer', 54, 4]]
      for (const [id, dx, dy] of party) {
        context.save()
        context.translate(x + dx, y + dy)
        drawHero(context, heroes, id, { direction: 'south', frame: 0 }, 44)
        context.restore()
      }
    }).catch(() => {})
    return () => { active = false }
  }, [champions])

  return <canvas ref={canvas} width={width} height={height} aria-hidden="true" />
}
