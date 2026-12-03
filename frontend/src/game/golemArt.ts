import type { GolemAttack, GolemRock } from './golem'

const full = 2 * Math.PI
const rays = Array.from({ length: 10 }, (_, i) => Math.PI / 9 + i * full / 10)
const warningColor = { seismic: '#f68b60', eruption: '#f871a5', rock: '#f5bf78' }

export function drawGolemWarning(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number,
  kind: GolemAttack, progress: number) {
  ctx.fillStyle = kind === 'eruption' ? '#a1225590' : '#982c3a72'
  ctx.strokeStyle = warningColor[kind]
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, full)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, radius - 5, -Math.PI / 2, -Math.PI / 2 + full * progress)
  ctx.stroke()
  ctx.fillStyle = '#ffdba5'
  for (let i = 0; i < rays.length; i += 2)
    ctx.fillRect(Math.round(x + Math.cos(rays[i]) * (radius - 10)), Math.round(y + Math.sin(rays[i]) * (radius - 10)), 3, 3)
}

function shard(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, lean: number) {
  ctx.fillStyle = '#291321'
  ctx.beginPath()
  ctx.moveTo(x - width, y)
  ctx.lineTo(x - width, y - height * .58)
  ctx.lineTo(x + lean, y - height)
  ctx.lineTo(x + width, y - height * .68)
  ctx.lineTo(x + width + 2, y - 4)
  ctx.lineTo(x + width * .5, y + 4)
  ctx.fill()
  ctx.fillStyle = '#b63759'
  ctx.beginPath()
  ctx.moveTo(x - width + 3, y - 1)
  ctx.lineTo(x - width + 3, y - height * .58)
  ctx.lineTo(x + lean, y - height + 2)
  ctx.lineTo(x + width - 2, y - height * .66)
  ctx.lineTo(x + width - 1, y - 5)
  ctx.lineTo(x + width * .5, y + 1)
  ctx.fill()
  ctx.fillStyle = '#ff998c'
  ctx.beginPath()
  ctx.moveTo(x + lean, y - height + 2)
  ctx.lineTo(x, y - 4)
  ctx.lineTo(x - width + 3, y - height * .58)
  ctx.fill()
}

export function drawGolemImpact(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number,
  kind: GolemAttack, progress: number) {
  ctx.save()
  ctx.globalAlpha = 1 - progress * .84
  for (let i = 0; i < rays.length; i++) {
    const dx = Math.cos(rays[i]), dy = Math.sin(rays[i])
    const length = radius * (.38 + (i % 4) * .17)
    ctx.strokeStyle = '#16101a'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x + dy * 4, y - dx * 4)
    ctx.lineTo(x + dx * length * .48 - dy * 6, y + dy * length * .48 + dx * 6)
    ctx.lineTo(x + dx * length, y + dy * length)
    ctx.stroke()
    const drift = radius * (.35 + progress * .7)
    ctx.fillStyle = i % 2 ? '#e8b189' : '#89645d'
    ctx.fillRect(Math.round(x + dx * drift), Math.round(y + dy * drift - Math.sin(progress * Math.PI) * (8 + i)),
      3 + i % 3, 2 + i % 2)
  }
  if (kind === 'eruption') {
    const rise = Math.min(1, .25 + progress * 5) * Math.min(1, (1 - progress) * 4)
    shard(ctx, x - 12, y - 3, 8, 29 * rise, -7)
    shard(ctx, x + 12, y - 2, 7, 34 * rise, 4)
    shard(ctx, x, y + 3, 11, 52 * rise, 3)
    shard(ctx, x - 14, y + 9, 6, 23 * rise, -3)
    shard(ctx, x + 13, y + 8, 6, 20 * rise, 4)
  } else {
    ctx.strokeStyle = kind === 'seismic' ? '#ffd795' : '#f29964'
    ctx.lineWidth = 3 - progress * 2
    ctx.beginPath()
    ctx.arc(x, y, radius * (.58 + progress * .65), 0, full)
    ctx.stroke()
    ctx.strokeStyle = '#c5594890'
    ctx.beginPath()
    ctx.arc(x, y, radius * (.25 + progress * .76), 0, full)
    ctx.stroke()
  }
  ctx.restore()
}

export function drawBoulder(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.rotate(angle)
  ctx.scale(size, size)
  ctx.fillStyle = '#16131b'
  ctx.beginPath()
  ctx.moveTo(-14, -4)
  ctx.lineTo(-8, -13)
  ctx.lineTo(6, -12)
  ctx.lineTo(13, -7)
  ctx.lineTo(14, 4)
  ctx.lineTo(5, 11)
  ctx.lineTo(-7, 9)
  ctx.lineTo(-14, 3)
  ctx.fill()
  ctx.fillStyle = '#655665'
  ctx.beginPath()
  ctx.moveTo(-11, -4)
  ctx.lineTo(-6, -10)
  ctx.lineTo(7, -9)
  ctx.lineTo(10, -5)
  ctx.lineTo(4, 0)
  ctx.lineTo(-3, -2)
  ctx.lineTo(-7, 2)
  ctx.fill()
  ctx.fillStyle = '#3d303e'
  ctx.fillRect(-6, 3, 12, 5)
  ctx.strokeStyle = '#ed785a'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(-10, 6)
  ctx.lineTo(-3, -2)
  ctx.lineTo(3, 1)
  ctx.lineTo(9, -6)
  ctx.stroke()
  ctx.restore()
}

export function drawThrownBoulder(ctx: CanvasRenderingContext2D, rock: GolemRock, time: number, cx: number, cy: number) {
  const p = Math.min(1, (time - rock.startedAt) / (rock.impactAt - rock.startedAt))
  const x = rock.origin.x + (rock.center.x - rock.origin.x) * p - cx
  const y = rock.origin.y + (rock.center.y - rock.origin.y) * p - cy
  const height = 54 * (1 - p) + 47 * Math.sin(p * Math.PI)
  ctx.fillStyle = '#100c18a0'
  ctx.beginPath()
  ctx.ellipse(x, y, 10 + 3 * p, 5, 0, 0, full)
  ctx.fill()
  const rockX = x + 31 * rock.facing * (1 - p)
  const trail = rock.center.x - rock.origin.x
  const trailY = rock.center.y - rock.origin.y
  ctx.fillStyle = '#e770537f'
  for (let i = 1; i <= 4; i++)
    ctx.fillRect(rockX - trail * i * .012, y - height - trailY * i * .012 + i, 4 - i * .5, 2)
  drawBoulder(ctx, rockX, y - height, 1, p * 7 * rock.facing)
}
