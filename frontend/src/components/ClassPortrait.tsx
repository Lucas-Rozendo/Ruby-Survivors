import { useEffect, useRef } from 'react'
import { drawHero, loadHeroes } from '../game/heroArt'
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
    void loadHeroes().then(image => {
      if (!current) return
      ctx.clearRect(0, 0, 64, 52)
      ctx.save()
      ctx.translate(28, 47)
      drawHero(ctx, image, classId, { direction: 'south', frame: 0 }, 58)
      ctx.restore()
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
        drawWeapon(ctx, 'staff', true)
      }
      ctx.restore()
    }).catch(() => {})
    return () => { current = false }
  }, [classId])
  return <canvas ref={canvas} width={64} height={52} aria-hidden="true" />
}
