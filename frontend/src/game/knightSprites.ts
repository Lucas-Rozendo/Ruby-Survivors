export function drawKnightSword(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#1b1720'
  ctx.beginPath()
  ctx.moveTo(-8, -2)
  ctx.lineTo(-3, -2)
  ctx.lineTo(-1, -6)
  ctx.lineTo(2, -5)
  ctx.lineTo(4, -3)
  ctx.lineTo(22, -3)
  ctx.lineTo(29, -1)
  ctx.lineTo(23, 3)
  ctx.lineTo(3, 4)
  ctx.lineTo(1, 6)
  ctx.lineTo(-2, 5)
  ctx.lineTo(-3, 2)
  ctx.lineTo(-8, 2)
  ctx.fill()
  ctx.fillStyle = '#80545a'
  ctx.fillRect(-7, -1, 7, 2)
  ctx.fillStyle = '#bb9060'
  ctx.fillRect(-1, -5, 2, 10)
  ctx.fillStyle = '#e6ba80'
  ctx.fillRect(1, -4, 2, 3)
  ctx.fillStyle = '#666e7f'
  ctx.fillRect(3, -2, 19, 4)
  ctx.fillRect(22, -1, 4, 2)
  ctx.fillStyle = '#d0c9bf'
  ctx.fillRect(3, -2, 19, 1)
  ctx.fillRect(22, -1, 4, 1)
  ctx.fillStyle = '#a25061'
  ctx.fillRect(4, 1, 15, 1)
}
