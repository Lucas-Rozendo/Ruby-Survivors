const armor = [
  '..........oo......',
  '........oo22oo....',
  '.......o233220o...',
  '.......o323220o...',
  '.......o32gggo....',
  '.......o222110o...',
  '........o110o.....',
  '.....oooo222ooo...',
  '....o3222222332o..',
  '....o322221o221o..',
  '.....o22211211o...',
  '.....o21112211o...',
  '.....o12212211o...',
  '......ooo1gooo....',
  '........o22o......',
  '.......o1111o.....',
]
const palette: Record<string, string> = {
  o: '#100c1b', 0: '#2b2033', 1: '#393449', 2: '#646079',
  3: '#a7a0b6', g: '#edac7a', r: '#6d2045', c: '#ac3654', h: '#db5970',
}

let sprites: HTMLCanvasElement[] | undefined
export function knightSprites() {
  if (sprites) return sprites
  sprites = Array.from({ length: 9 }, (_, frame) => {
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 24
    const ctx = sprite.getContext('2d')!
    const stride = [0, -2, 0, 2, 0, -1, 2, 0, 0][frame]
    const bob = frame === 2 || frame === 4 || frame === 5 || frame === 8 ? 1 : 0
    const pixel = (x: number, y: number, color: string, w = 1, h = 1) => {
      ctx.fillStyle = palette[color]
      ctx.fillRect(x, y, w, h)
    }
    for (let row = 0; row < 13; row++) {
      const hem = Math.floor((row + 2) / 4)
      const x = 7 - hem + (row > 7 ? Math.sign(stride) : 0)
      pixel(x - 1, row + 9, 'o', 8 + hem)
      pixel(x, row + 9, 'r', 6 + hem)
      if (row < 11) pixel(x + 1, row + 9, 'c', 2)
      if (row < 8) pixel(x + 2, row + 9, 'h')
    }
    for (const [x, y] of [[10 - stride, 19 + (stride > 0 ? 1 : 0)], [14 + stride, 20 + (stride < 0 ? 1 : 0)]]) {
      pixel(x - 1, y, 'o', 5, 24 - y)
      pixel(x, y, '1', 3, 23 - y)
      pixel(x + 1, y + 1, '2', 2)
      pixel(x, 23, '0', 4)
    }
    armor.forEach((row, y) => [...row].forEach((color, x) => {
      if (color !== '.') pixel(x + 2 + (frame === 6 ? 1 : 0), y + 3 + bob, color)
    }))
    const armX = frame === 5 ? 15 : frame === 6 ? 20 : 17
    const armY = frame === 5 ? 12 : frame === 6 ? 13 : 15
    pixel(armX - 1, armY - 1, 'o', 5, 5)
    pixel(armX, armY, '2', 3, 3)
    pixel(armX + 2, armY, '3')
    pixel(armX + 2, armY + 2, 'g')
    return sprite
  })
  return sprites
}

export function drawKnightSword(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#201327'
  ctx.fillRect(-6, -3, 29, 6)
  ctx.fillStyle = '#a84255'
  ctx.fillRect(-6, -1, 8, 2)
  ctx.fillStyle = '#f0be80'
  ctx.fillRect(-1, -5, 3, 10)
  ctx.fillStyle = '#7e7b96'
  ctx.fillRect(2, -2, 19, 4)
  ctx.fillStyle = '#f7e0d8'
  ctx.fillRect(2, -2, 19, 1)
  ctx.fillRect(21, -1, 3, 2)
  ctx.fillStyle = '#db5970'
  ctx.fillRect(3, 1, 13, 1)
}
