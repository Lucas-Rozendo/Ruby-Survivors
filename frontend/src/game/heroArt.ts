import sheetUrl from '../assets/hero-actors.png'
import type { ClassId } from './classes'

const cell = 96
const rows: Record<ClassId, number> = { mage: 0, knight: 3, archer: 6, necromancer: 9 }
export const heroDeathSeconds = .48
export const heroDirections = ['south', 'east', 'north', 'west'] as const
export type HeroDirection = typeof heroDirections[number]
export type HeroPose = { direction: HeroDirection; frame: number }
export type HeroMotion = 'idle'|'walk'|'prepare'|'impact'|'recover'|'dodge'|'hurt'|'death'

let sheet: Promise<HTMLImageElement> | undefined
export function loadHeroes() {
  if (!sheet) {
    const image = new Image()
    image.src = sheetUrl
    sheet = image.decode().then(() => image).catch((error: unknown) => {
      sheet = undefined
      throw error
    })
  }
  return sheet
}

// Four cardinal views (west reflects east). Diagonals select the nearest
// authored perspective, without rotating the sprite or changing the hitbox.
export function heroDirection(angle: number): HeroDirection {
  const axis = (Math.round(angle / (Math.PI / 2)) % 4 + 4) % 4
  return (['east','south','west','north'] as const)[axis]
}
export function heroPose(direction: HeroDirection, motion: HeroMotion, age: number, walking = false): HeroPose {
  const t = Number.isFinite(age) ? Math.max(0, age) : 0
  let frame = motion === 'idle' ? Math.floor(t * 3) % 2
    : motion === 'walk' ? 2 + Math.floor(t * 10) % 4
    : motion === 'prepare' ? 6
    : motion === 'impact' ? 7
    : motion === 'recover' ? 8
    : motion === 'dodge' ? 9 + Math.min(2, Math.floor(t * 3))
    : motion === 'hurt' ? 12 + Math.min(1, Math.floor(t / .08))
    : 14 + Math.min(3, Math.floor(t / (heroDeathSeconds / 4)))
  if (walking && frame >= 6 && frame <= 8) frame = 18 + (frame - 6) * 2 + Math.floor(t * 10) % 2
  return { direction, frame }
}
export function drawHero(ctx: CanvasRenderingContext2D, image: HTMLImageElement, id: ClassId,
  pose: HeroPose, size = 55) {
  const row = rows[id] + (pose.direction === 'south' ? 0 : pose.direction === 'north' ? 2 : 1)
  ctx.save()
  if (pose.direction === 'west') ctx.scale(-1, 1)
  ctx.drawImage(image, pose.frame * cell, row * cell, cell, cell,
    Math.round(-size / 2), Math.round(-size * 83 / cell), size, size)
  ctx.restore()
}
