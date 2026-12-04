import { drawKnightSword } from './knightSprites'
import { weaponTip } from './weapons'
import type { WeaponId } from './weapons'

function fill(ctx: CanvasRenderingContext2D, color: string, ...points: number[]) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.fill()
}

export function drawWeapon(ctx: CanvasRenderingContext2D, id: WeaponId, charged = false) {
  if (id === 'sword') { drawKnightSword(ctx); return }
  const spear = id === 'spear'
  const axe = id === 'axe'
  const staff = id === 'staff'
  const ray = id === 'ray'
  const start = spear ? -18 : axe ? -13 : -7
  const end = spear ? 24 : axe ? 20 : 18
  ctx.fillStyle = '#231822'
  ctx.fillRect(start - 1, -2, end - start + 2, 5)
  ctx.fillStyle = '#775146'
  ctx.fillRect(start, -1, end - start, 3)
  ctx.fillStyle = '#bd9470'
  ctx.fillRect(start, -1, end - start, 1)
  ctx.fillStyle = '#aa7855'
  ctx.fillRect(start, -3, 3, 7)
  ctx.fillRect(5, -3, 3, 7)
  for (let x = start + 4; x < 1; x += 3) {
    ctx.fillStyle = '#4b2937'
    ctx.fillRect(x, -1, 1, 3)
  }
  if (spear) {
    fill(ctx, '#191722', 15,-4, 23,-6, 39,0, 24,6, 16,4, 21,1)
    fill(ctx, '#697180', 20,-3, 24,-5, 36,0, 24,4, 19,3, 24,0)
    fill(ctx, '#d4c1a9', 23,-4, 35,0, 24,-1, 20,1)
    fill(ctx, '#973a54', 24,-2, 32,0, 24,3)
    fill(ctx, '#ed8489', 25,-2, 36,0, 27,1)
    ctx.fillStyle = '#b28760'
    ctx.fillRect(14, -3, 3, 7)
  } else if (axe) {
    fill(ctx, '#17141e', 11,-18, 22,-16, 30,-8, 31,0, 29,8, 22,15, 12,16, 16,7, 18,-1, 16,-9)
    fill(ctx, '#656775', 13,-16, 22,-14, 28,-7, 29,0, 27,7, 21,13, 14,14, 19,5, 20,-2, 18,-9)
    fill(ctx, '#c5b6aa', 15,-16, 22,-14, 28,-7, 29,0, 27,7, 21,13, 17,14, 25,6, 26,0, 24,-7)
    fill(ctx, '#822b47', 17,-12, 22,-10, 25,-5, 25,5, 21,10, 19,11, 22,3, 22,-4)
    ctx.fillStyle = '#d18c6c'
    ctx.fillRect(17,-5,3,11)
    ctx.fillRect(13,-2,5,4)
    ctx.fillStyle = '#efd0a6'
    ctx.fillRect(26, -8, 2, 3)
    ctx.fillRect(28, -3, 2, 5)
    ctx.fillStyle = '#ed8b81'
    ctx.fillRect(20,-6,2,2)
    ctx.fillRect(23,3,2,2)
  } else {
    const size = staff ? 4 : ray ? 6 : 8
    const center = staff ? 18 : 21
    fill(ctx, '#b28b5d', 11,0, 14,-size, center,-size-2, center+1,-size+1, 16,-size+3,
      14,0, 16,size-3, center+1,size-1, center,size+2, 14,size)
    fill(ctx, '#3c1a32', center-size,-1, center-1,-size, center+size,-3, center+size,3, center-1,size)
    fill(ctx, ray ? '#c04b89' : '#b83b5e', center-size+2,0, center-1,-size+1, center+size-1,-2, center+size-1,2, center-1,size-1)
    fill(ctx, charged ? '#fff0c6' : '#ffae9c', center-4,0, center-1,-size+2, center+size-2,-1, center,2)
    if (!staff) {
      const tip = weaponTip[id]
      fill(ctx, '#281823', center + 2,-size - 3, tip - 2,-4, tip,0, tip - 2,4, center + 2,size + 3,
        center + 6,3, center + 6,-3)
      fill(ctx, ray ? '#b47298' : '#db985e', center + 3,-size - 2, tip,0, center + 3,size + 2,
        tip - 3,0)
      ctx.fillStyle = charged ? '#fff0c6' : '#ea807e'
      ctx.fillRect(tip - 2, -1, 3, 2)
      ctx.fillStyle = '#d68d83'
      ctx.fillRect(center + size + 3, -3, 2, 2)
      ctx.fillRect(center + size + 1, 4, 2, 1)
    }
  }
}

export function drawEnergyLine(ctx: CanvasRenderingContext2D, x: number, y: number,
  angle: number, length: number, width: number, pulse: number, beam: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  const core = width * (.26 + pulse * .15)
  fill(ctx, beam ? '#b32a666b' : '#cf526f86', 0,0, length*.18,-width, length*.91,-width*.8, length,0,
    length*.9,width*.8, length*.14,width)
  fill(ctx, beam ? '#f563aa' : '#ffab84', 0,-1.5, length*.16,-core, length*.93,-core, length,0,
    length*.9,core, length*.13,core, 0,1.5)
  fill(ctx, '#ffe8c5', 0,-.7, length*.23,-1.4, length*.97,-.5, length,0, length*.82,1, length*.17,1.3, 0,.7)
  ctx.fillStyle = beam ? '#ffc2df' : '#ffc898'
  for (let i = 0; i < 5; i++) {
    const along = ((i / 5 + pulse * .4) % 1) * length
    ctx.fillRect(along, (i % 2 ? -1 : 1) * width * 1.05, i % 2 ? 3 : 2, 1)
  }
  ctx.restore()
}
