import { useEffect, useRef } from 'react'
import { isUpgrade, reserves, upgrades } from '../game/combat'
import type { Choice } from '../game/combat'

const ink = '#211428', shadow = '#56334d', steel = '#a19db5', glint = '#fff0d3', gold = '#bf895e'
type Point = [number, number]

function paint(ctx: CanvasRenderingContext2D, id: Choice) {
  const accent = (isUpgrade(id) ? upgrades[id] : reserves[id]).color
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  // Fill each tile at source resolution, including diagonals.
  const poly = (color: string, ...points: Point[]) => {
    for (let y = 1; y < 23; y++) for (let x = 1; x < 23; x++) {
      let inside = false
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [a, b] = points[i], [c, d] = points[j]
        if ((b > y + 0.5) !== (d > y + 0.5) && x + 0.5 < (c - a) * (y + 0.5 - b) / (d - b) + a)
          inside = !inside
      }
      if (inside) box(x, y, 1, 1, color)
    }
  }
  const spark = (x: number, y: number, color = glint) => {
    box(x - 1, y, 3, 1, color); box(x, y - 1, 1, 3, color)
  }
  const ruby = (x: number, y: number, size: number) => {
    poly(ink, [x, y - size - 1], [x + size, y], [x, y + size + 2], [x - size, y])
    poly(shadow, [x, y - size], [x + size - 1, y], [x, y + size + 1], [x - size + 1, y])
    poly(accent, [x, y - size], [x + size - 1, y], [x - 1, y + size], [x - 1, y])
    box(x - 1, y - Math.floor(size / 2), 1, Math.max(1, Math.floor(size / 2)), glint)
  }
  const sword = () => {
    poly(ink, [3, 19], [8, 14], [7, 10], [10, 9], [12, 11], [18, 4], [22, 2],
      [21, 8], [15, 14], [16, 16], [13, 18], [10, 16], [5, 22])
    poly(steel, [10, 13], [18, 5], [21, 3], [19, 8], [13, 15])
    poly(glint, [11, 13], [20, 4], [18, 7], [12, 14])
    poly(accent, [13, 14], [19, 7], [18, 10], [14, 15])
    poly(gold, [8, 11], [10, 11], [15, 16], [13, 17])
    poly(shadow, [4, 19], [9, 15], [10, 16], [5, 21])
    box(5, 19, 1, 1, glint)
  }
  const shield = () => {
    poly(ink, [3, 6], [12, 2], [21, 6], [20, 15], [17, 19], [12, 22], [7, 19], [4, 15])
    poly(steel, [4, 7], [12, 3], [20, 7], [19, 15], [16, 18], [12, 21], [8, 18], [5, 15])
    poly(shadow, [6, 8], [12, 5], [18, 8], [17, 15], [12, 19], [7, 15])
    poly(accent, [12, 6], [16, 8], [16, 13], [12, 18], [12, 12], [8, 11])
    box(8, 8, 1, 2, glint); box(5, 8, 1, 1, glint); box(18, 8, 1, 1, glint)
  }
  const vial = () => {
    box(9, 3, 6, 3, gold); box(8, 6, 8, 2, steel)
    poly(ink, [8, 7], [16, 7], [16, 11], [20, 14], [20, 19], [17, 22], [7, 22], [4, 19], [4, 14], [8, 11])
    poly(steel, [9, 8], [15, 8], [15, 12], [19, 15], [18, 19], [16, 21], [8, 21], [5, 18], [5, 15], [9, 11])
    poly(shadow, [6, 16], [10, 14], [17, 15], [18, 17], [16, 20], [8, 20])
    poly(accent, [7, 16], [10, 15], [17, 16], [16, 19], [10, 19])
    box(7, 15, 1, 3, glint); box(9, 8, 1, 3, glint)
  }
  box(0, 0, 24, 24, '#120b19')
  box(1, 1, 22, 22, '#362239')
  box(2, 2, 20, 20, '#211629')
  box(3, 3, 18, 18, '#261936')
  for (const [x, y] of [[1, 1], [22, 1], [1, 22], [22, 22]]) box(x, y, 1, 1, gold)
  switch (id) {
    case 'power':
      sword(); spark(17, 15, accent); break
    case 'boots':
      poly(ink, [7, 3], [17, 3], [16, 9], [13, 14], [19, 15], [21, 19], [18, 21], [5, 21], [4, 17], [8, 12])
      poly(shadow, [8, 4], [16, 4], [14, 10], [12, 15], [18, 16], [20, 19], [6, 20], [6, 17], [9, 12])
      poly(accent, [9, 5], [14, 5], [12, 11], [9, 16], [17, 17], [18, 18], [7, 18], [8, 15])
      box(9, 7, 5, 1, gold); box(8, 11, 4, 1, gold); box(8, 17, 3, 1, glint); box(4, 13, 3, 1, steel); break
    case 'cast':
      box(6, 3, 12, 3, ink); box(7, 4, 10, 1, gold)
      box(6, 19, 12, 2, gold); box(7, 21, 10, 1, ink)
      poly(steel, [7, 6], [17, 6], [16, 10], [13, 12], [16, 15], [17, 19], [7, 19], [8, 15], [11, 12], [8, 10])
      poly(accent, [9, 8], [15, 8], [12, 11]); poly(accent, [12, 14], [16, 18], [8, 18])
      box(11, 11, 1, 4, glint); spark(19, 10, accent); break
    case 'vitality':
      poly(ink, [3, 8], [6, 4], [10, 4], [12, 7], [15, 4], [19, 5], [21, 8], [20, 13], [12, 21], [4, 14])
      poly(shadow, [4, 8], [7, 5], [10, 6], [12, 9], [16, 5], [19, 6], [20, 9], [18, 14], [12, 19], [6, 14])
      poly(accent, [6, 7], [9, 6], [12, 10], [16, 7], [19, 8], [17, 13], [12, 17], [7, 13])
      box(7, 7, 2, 1, glint); box(6, 8, 1, 2, glint); spark(16, 10, gold); break
    case 'regen':
      vial(); poly('#6b8b65', [14, 16], [16, 12], [20, 10], [19, 15])
      poly(accent, [15, 16], [18, 11], [19, 12], [18, 15]); spark(6, 8, accent); break
    case 'magnet':
      poly(ink, [4, 4], [9, 5], [9, 13], [11, 16], [14, 16], [16, 13], [16, 6],
        [21, 5], [21, 14], [18, 20], [14, 22], [9, 21], [5, 17])
      poly(steel, [5, 5], [8, 6], [8, 14], [11, 17], [14, 17], [17, 14], [17, 7],
        [20, 6], [20, 14], [17, 19], [13, 21], [9, 20], [6, 17])
      box(5, 5, 3, 4, accent); box(17, 6, 3, 4, accent); ruby(12, 11, 3); break
    case 'range':
      poly(ink, [4, 21], [7, 15], [15, 6], [19, 3], [22, 4], [21, 9], [12, 17], [6, 22])
      poly(gold, [5, 20], [8, 16], [17, 6], [19, 7], [10, 17], [6, 21])
      ruby(18, 6, 4); box(8, 17, 2, 1, glint); spark(13, 5, accent); break
    case 'double':
    case 'pierce':
      poly(shadow, [3, 20], [8, 12], [19, 5], [18, 10], [9, 18])
      poly(accent, [5, 19], [11, 11], [20, 5], [15, 12], [8, 18])
      box(16, 8, 2, 1, glint)
      if (id === 'double') {
        poly(accent, [5, 12], [10, 6], [17, 3], [13, 8], [8, 11]); box(13, 5, 2, 1, glint)
      } else {
        box(12, 12, 1, 6, steel); box(13, 17, 4, 1, steel); box(17, 11, 1, 5, gold)
      }
      spark(7, 6, gold); break
    case 'orbit':
      poly(shadow, [3, 14], [6, 9], [13, 6], [20, 8], [22, 12], [19, 17], [12, 20], [5, 18])
      poly(steel, [4, 15], [10, 17], [16, 15], [20, 11], [20, 14], [16, 18], [10, 19], [5, 17])
      ruby(14, 10, 6); ruby(5, 14, 3); spark(20, 16, accent); break
    case 'crit':
      poly(ink, [2, 12], [6, 7], [11, 5], [17, 7], [22, 12], [17, 17], [11, 19], [6, 17])
      poly(shadow, [3, 12], [7, 8], [11, 7], [17, 8], [21, 12], [16, 16], [11, 17], [7, 16])
      poly(accent, [4, 12], [8, 9], [15, 9], [20, 12], [15, 15], [8, 15])
      ruby(12, 12, 5); box(12, 9, 1, 5, ink); spark(13, 10); break
    case 'critPower':
      poly(shadow, [3, 19], [7, 11], [13, 7], [13, 4], [20, 3], [18, 9], [22, 11], [17, 16])
      ruby(10, 15, 6); ruby(18, 8, 4)
      poly(glint, [7, 12], [12, 13], [10, 15], [13, 17], [8, 16]); spark(18, 18, accent); break
    case 'armor':
      shield(); box(11, 8, 2, 7, glint); break
    case 'ward':
      shield(); spark(12, 11); spark(20, 4, gold); break
    case 'leech':
      poly(ink, [12, 3], [14, 8], [19, 14], [19, 18], [16, 21], [8, 21], [5, 18], [5, 14], [10, 8])
      poly(shadow, [12, 5], [14, 10], [18, 15], [17, 18], [15, 20], [9, 20], [6, 17], [7, 14])
      poly(accent, [12, 7], [13, 12], [16, 15], [15, 18], [9, 18], [8, 15])
      box(10, 13, 1, 3, glint); spark(19, 8, gold); break
    case 'energy':
      poly(gold, [6, 22], [4, 16], [5, 9], [8, 4], [8, 8], [6, 13], [8, 17], [11, 18], [11, 22])
      poly(gold, [17, 22], [14, 19], [18, 16], [19, 11], [17, 5], [21, 8], [22, 14], [20, 19])
      ruby(13, 11, 7); spark(8, 6, accent); box(10, 21, 7, 1, steel); break
    case 'surge':
      ruby(12, 12, 8); box(8, 17, 8, 2, gold); box(7, 19, 10, 1, steel); spark(19, 7); break
    case 'arc':
      poly(accent, [2, 17], [4, 11], [9, 6], [15, 3], [21, 4], [15, 6], [10, 9], [6, 14], [4, 19])
      poly(shadow, [2, 18], [4, 19], [9, 16], [6, 20], [3, 21])
      sword(); spark(4, 10); break
    case 'mend':
      vial(); spark(18, 9, accent); spark(6, 10); break
  }
}

export function UpgradeIcon({ id }: { id: Choice }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (context) paint(context, id)
  }, [id])
  return <canvas ref={canvas} width={24} height={24} aria-hidden="true" />
}
