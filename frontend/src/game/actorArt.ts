import sheetUrl from '../assets/crypt-actors.png'
import type { EnemyKind } from './survival'
import type { ClassId } from './classes'

const cell = 96
const rows = {
  slime: 0, bat: 1, guardian: 2, cultist: 3, elite: 4, miniboss: 5, golem: 6, mage: 7, knight: 8, archer: 10,
  necromancer: 11, summon: 12,
} satisfies Record<EnemyKind | ClassId | 'summon', number>

let sheet: Promise<HTMLImageElement> | undefined
export function loadActors() {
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

export function drawActor(ctx: CanvasRenderingContext2D, image: HTMLImageElement, actor: keyof typeof rows,
  frame: number, x: number, y: number, size: number) {
  const extraGolemFrame = actor === 'golem' && frame >= 12
  ctx.drawImage(image, (extraGolemFrame ? frame - 12 : frame) * cell, (extraGolemFrame ? 9 : rows[actor]) * cell, cell, cell,
    Math.round(x - size / 2), Math.round(y - size * 83 / cell), size, size)
}

export function enemyArtSize(kind: EnemyKind) {
  return kind === 'golem' ? 94 : kind === 'miniboss' ? 64 : kind === 'bat' ? 40 : kind === 'elite' ? 56
    : kind === 'guardian' || kind === 'cultist' ? 50 : 40
}
