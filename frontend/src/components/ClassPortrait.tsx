import { useEffect, useRef } from 'react'
import { drawActor, loadActors } from '../game/actorArt'
import { drawKnightSword } from '../game/knightSprites'
import { drawWeapon } from '../game/weaponArt'
import type { ClassId } from '../game/classes'

export function ClassPortrait({ classId }: { classId: ClassId }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    let current = true
    void loadActors().then(image => {
      if (!current) return
      ctx.clearRect(0, 0, 64, 52)
      drawActor(ctx, image, classId, 0, 29, 48, 59)
      ctx.save()
      ctx.translate(39, 32)
      if (classId === 'knight') {
        ctx.rotate(-Math.PI / 3)
        drawKnightSword(ctx)
      } else if (classId === 'archer') {
        ctx.rotate(-Math.PI / 8)
        drawWeapon(ctx, 'bow', true)
      } else if (classId === 'necromancer') {
        ctx.rotate(-Math.PI / 2.5)
        drawWeapon(ctx, 'shadowStaff', true)
      } else {
        ctx.rotate(-Math.PI / 2.5)
        ctx.fillStyle = '#a37952'
        ctx.fillRect(-8, 0, 26, 2)
        ctx.fillStyle = '#ef6b82'
        ctx.fillRect(14, -2, 5, 5)
      }
      ctx.restore()
    }).catch(() => {})
    return () => { current = false }
  }, [classId])
  return <canvas ref={canvas} width={64} height={52} aria-hidden="true" />
}
