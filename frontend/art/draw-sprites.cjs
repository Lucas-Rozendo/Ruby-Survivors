// Original pixel art for Ruby Survivors. Run with Node from any directory.
const fs = require('node:fs')
const path = require('node:path')
const { deflateSync } = require('node:zlib')

const cell = 96
const columns = 12
const rows = 13
const width = cell * columns
const height = cell * rows
const stride = width * 4 + 1
const pixels = Buffer.alloc(stride * height)
let ox = 0, oy = 0
const colorCache = new Map()
const ink = '#131019'

function pixel(x, y, color) {
  if (x < 0 || y < 0 || x >= cell || y >= cell) return
  let rgba = colorCache.get(color)
  if (!rgba) {
    rgba = [...Buffer.from(color.slice(1), 'hex'), 255]
    colorCache.set(color, rgba)
  }
  const at = (oy + y) * stride + 1 + (ox + x) * 4
  for (let i = 0; i < 4; i++) pixels[at + i] = rgba[i]
}

function poly(color, ...points) {
  const low = Math.max(0, Math.min(...points.map(p => p[1])))
  const high = Math.min(cell - 1, Math.max(...points.map(p => p[1])))
  for (let y = low; y <= high; y++) {
    const edges = []
    for (let i = 0; i < points.length; i++) {
      const [a, b] = [points[i], points[(i + 1) % points.length]]
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        edges.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))
      }
    }
    edges.sort((a, b) => a - b)
    for (let i = 0; i < edges.length; i += 2) {
      for (let x = Math.ceil(edges[i]); x < edges[i + 1]; x++) pixel(x, y, color)
    }
  }
}

function line(x, y, u, v, color, weight = 1) {
  const length = Math.max(Math.abs(u - x), Math.abs(v - y), 1)
  for (let i = 0; i <= length; i++) {
    const px = Math.round(x + (u - x) * i / length)
    const py = Math.round(y + (v - y) * i / length)
    for (let j = 0; j < weight; j++) pixel(px, py + j, color)
  }
}

const iron = ['#252430', '#353745', '#525963', '#74808a']
const obsidian = ['#1f1b27', '#302a38', '#4b4653', '#6d6571']
const oldBone = ['#534b42', '#877d68', '#b5a689', '#e4d0a3']
const cloth = ['#3c1929', '#622636', '#913b4b', '#b2505a']

function plate(x, y, w, h, palette, key) {
  const [dark, mid, light, edge] = palette
  const points = [[2, 3], [w * .32 | 0, 0], [w - 4, 1], [w, 5],
    [w - 1, h - 5], [w - 5, h], [4, h - 1], [0, 6]]
  const face = (c, ...p) => poly(c, ...p.map(([a, b]) => [x + a, y + b]))
  face(ink, ...points)
  face(dark, [2, 6], [w / 3 | 0, 2], [w - 4, 3], [w - 2, 6], [w - 3, h - 5], [w - 6, h - 2], [4, h - 2])
  face(mid, [2, 6], [w / 3 | 0, 2], [w - 4, 3], [w - 3, h / 2 | 0], [w * .56 | 0, h - 4], [4, h - 4])
  face(light, [2, 6], [w / 3 | 0, 2], [w - 4, 3], [w * .67 | 0, 6], [w * .42 | 0, h / 2 | 0], [4, h / 2 | 0])
  line(x + 3, y + 5, x + (w / 3 | 0), y + 2, edge)
  for (let k = 0; k < w * h / 42; k++) {
    const dx = 4 + (k * 23 + key * 19) % (w - 8)
    const dy = 5 + (k * 31 + key * 7) % Math.max(1, h - 9)
    pixel(x + dx, y + dy, k % 3 ? light : dark)
    pixel(x + dx + 1, y + dy + 1, dark)
  }
}

function gem(x, y, w, h, hot = false) {
  const half = w >> 1
  poly(ink, [x - half - 1, y + 4], [x + 2, y - 1], [x + half + 1, y + 3], [x + half, y + h - 3], [x, y + h + 1], [x - half, y + h - 2])
  poly('#6b1d39', [x - half, y + 4], [x + 2, y], [x + half, y + 4], [x + half - 1, y + h - 3], [x, y + h], [x - half + 1, y + h - 2])
  poly(hot ? '#f15d64' : '#ad3554', [x - half, y + 4], [x + 2, y], [x + 1, y + h - 1], [x - half + 1, y + h - 2])
  poly(hot ? '#ffc7a1' : '#f07a83', [x - half + 1, y + 4], [x + 2, y + 1], [x, y + 7], [x - half + 2, y + 9])
  line(x + 2, y + 2, x + 1, y + h - 4, hot ? '#ffe4b0' : '#e6506d')
}

const golemPoses = [
  { base: 7, left: [-2, 10], right: [-11, 8] }, // Plant both fists for the eruption.
  { base: 5, left: [2, -9], right: [-1, -8] },
  { base: 8, left: [-2, 8], right: [8, -22] },
  { base: 7, left: [2, -5], right: [3, 14] }, // Dig, lift and release with the leading arm.
  { base: 5, left: [3, 26], right: [0, -3] },
  { base: 8, left: [1, 8], right: [12, -19] },
]

function golem(frame, mini, pose) {
  const [shift, rise] = [[0, 0], [-2, -1], [-4, 1], [1, -2], [4, 0], [0, -4],
    [-1, -10], [2, 8], [0, 1], [0, 12], [0, 20], [0, 26]][frame]
  const fallen = frame >= 9
  const raised = frame === 5 || frame === 6
  const palette = mini ? ['#30202c', '#483243', '#6f5062', '#907080'] : obsidian
  if (frame === 11) {
    for (const [x, y, s] of [[12, 72, 18], [24, 74, 19], [42, 65, 24], [60, 74, 18], [74, 69, 14]]) {
      plate(x, y, s, 13, palette, x)
    }
    gem(54, 68, 8, 12)
    return
  }
  for (const sign of [-1, 1]) {
    const x = 43 + sign * 12 + shift * sign
    const y = 60 + (fallen ? 5 : shift * sign)
    plate(x - 9, y - 5, 20, 21, palette, sign + 4)
    plate(x - 10, y + 8, 20, 15, palette, sign + 7)
    plate(x - 12, y + 18, 25, 9, palette, 9)
  }
  const y = 24 + rise
  const x = 47 + Math.sign(shift) * 2
  plate(x - 21, y + 25, 43, 17, palette, 10)
  plate(x - 27, y + 3, 55, 34, palette, 3)
  plate(x - 18, y + 9, 17, 19, palette, 2)
  plate(x + 4, y + 8, 18, 20, palette, 5)
  for (const sign of [-1, 1]) {
    const arm = x + sign * (raised ? 30 : fallen ? 36 : 31)
    const top = y + (raised ? -5 : 1) + shift * sign
    plate(arm - 12, top, 25, 20, palette, 5 + sign)
    gem(arm - sign * 3, top - 10, 12, 20, raised)
    gem(arm + sign * 5, top - 5, 7, 12)
    const [reach, lift] = (sign < 0 ? pose?.left : pose?.right) ?? [0, 0]
    const fistX = arm + sign * (raised ? 2 : frame === 7 ? 6 : 3) + reach
    const fistY = top + (raised ? -11 : fallen ? 13 : 28) + lift
    plate(arm - 9, top + 11, 18, 19, palette, sign + 8)
    if (pose) line(arm, top + 13, fistX, fistY + 9, palette[1], 10)
    plate(fistX - 11, fistY, 24, 21, palette, 6)
    for (let j = 0; j < 3; j++) line(fistX - 5 + j * 5, fistY + 15, fistX - 5 + j * 5, fistY + 19, ink)
    gem(fistX + sign * 4, fistY - 3, 8, 13, raised)
    line(x + sign * 5, y + 26, x + sign * 13, y + 21, '#d44757')
    line(x + sign * 13, y + 21, x + sign * 19, y + 22, '#813145')
  }
  gem(x + 1, y + 17, 16, 18, raised || frame === 7)
  plate(x - 11, y - 12, 25, 24, palette, 2)
  plate(x - 6, y + 3, 16, 10, palette, 4)
  line(x - 8, y + 1, x + 11, y + 1, ink, 5)
  line(x - 5, y + 2, x - 1, y + 3, '#ff8d83', 2)
  line(x + 4, y + 3, x + 8, y + 2, '#ff8d83', 2)
  line(x + 2, y - 11, x + 6, y - 4, '#9b3947')
}

function humanoid(frame, type) {
  const stride = [0, -5, -2, 5, 2, 0, 2, 1, 0, 0, 0, 0][frame]
  const bob = [0, -1, 2, -1, 2, 2, -2, 4, -1, 11, 22, 29][frame]
  const x = 48 + (frame === 6 ? 5 : 0)
  const y = 23 + bob
  const skeleton = type === 'guardian' || type === 'elite'
  const knight = type === 'knight'
  const mage = type === 'mage'
  const cult = type === 'cultist'
  const palette = skeleton ? oldBone : iron
  const red = type === 'elite' ? '#803b31' : cloth[1]
  if (frame === 11) {
    plate(28, 69, 31, 11, skeleton ? oldBone : cloth, 4)
    plate(53, 62, 16, 16, palette, 5)
    return
  }
  if (!skeleton || type === 'elite') {
    poly(ink, [x - 17, y + 14], [x + 13, y + 13], [x + 16, 73], [x + 10, 69],
      [x + 2, 78], [x - 8, 73], [x - 22 + stride, 82], [x - 26 + stride, 72])
    poly(red, [x - 16, y + 16], [x + 10, y + 15], [x + 12, 69], [x - 2, 74], [x - 21 + stride, 79], [x - 23 + stride, 71])
    poly(cloth[2], [x - 14, y + 16], [x - 5, y + 18], [x - 11, 61], [x - 19 + stride, 76], [x - 20 + stride, 70])
    line(x - 12, y + 26, x - 17 + stride, 70, cloth[3])
  }
  for (const sign of [-1, 1]) {
    const foot = x + sign * 7 + stride * sign
    const hip = x + sign * 6
    const heel = 77 + (sign * stride > 0 ? -3 : 0)
    line(hip, y + 35, foot, heel, ink, 8)
    if (skeleton) {
      line(hip, y + 36, foot, heel, '#b8a98c', 3)
      line(hip + 2, y + 36, foot + 2, heel, '#685d50', 2)
    } else plate(foot - 4, heel - 12, 10, 15, palette, 4)
    poly(ink, [foot - 4, heel], [foot + 3, heel - 2], [foot + 7, heel + 2], [foot + 7, heel + 6], [foot - 5, heel + 6])
    line(foot - 3, heel + 2, foot + 5, heel + 2, skeleton ? '#a9997b' : '#626974', 2)
  }
  plate(x - 13, y + 14, 27, 25, skeleton ? iron : palette, 3)
  plate(x - 21, y + 14, 14, 15, knight || skeleton ? palette : cloth, 2)
  const handX = x + (frame === 6 ? 25 : frame === 5 ? 12 : 17)
  const handY = y + (frame === 6 ? 20 : frame === 5 ? 9 : 32) - stride / 2 | 0
  line(x + 10, y + 19, handX, handY, ink, 9)
  line(x + 11, y + 19, handX, handY, knight ? '#626e79' : skeleton ? '#b9a98e' : cloth[2], 5)
  plate(handX - 4, handY - 2, 9, 8, palette, 4)
  if (skeleton) {
    for (let rib = 0; rib < 4; rib++) {
      const ry = y + 19 + rib * 4
      line(x - 9 + rib, ry, x, ry + 3, '#cfbea0', 2)
      line(x, ry + 3, x + 9 - rib, ry, '#aa997d', 2)
    }
    plate(x - 9, y - 3, 18, 20, oldBone, 5)
    line(x - 6, y + 5, x - 2, y + 5, ink, 4)
    line(x + 2, y + 5, x + 5, y + 5, ink, 4)
    line(x - 4, y + 12, x + 5, y + 12, '#4a3f39', 2)
    plate(x - 23, y + 25, 16, 22, type === 'elite' ? cloth : iron, 4)
    line(x - 18, y + 30, x - 13, y + 41, '#b1a284', 2)
    line(handX, handY + 2, handX + 7, handY - 17, '#b5b2ab', 3)
  } else if (knight) {
    poly(cloth[2], [x - 3, y - 7], [x + 4, y - 13], [x + 13, y - 12], [x + 16, y - 8], [x + 22 + stride, y - 5], [x + 14, y - 2])
    plate(x - 9, y - 7, 20, 25, iron, 8)
    line(x - 6, y + 3, x + 9, y + 5, ink, 4)
    line(x - 2, y + 5, x + 7, y + 6, '#c6955d')
    for (let vent = 0; vent < 3; vent++) line(x + vent * 3, y + 9, x + vent * 3, y + 12, '#252430')
  } else {
    poly(ink, [x - 14, y + 8], [x - 11, y - 4], [x - 4, y - 11], [x + 6, y - 10], [x + 11, y - 4], [x + 13, y + 10], [x + 6, y + 17], [x - 8, y + 17])
    poly(cult ? '#843d3b' : '#9c3859', [x - 12, y + 7], [x - 9, y - 4], [x - 3, y - 9], [x + 6, y - 8], [x + 10, y - 3], [x + 1, y - 1], [x - 4, y + 13], [x - 8, y + 14])
    poly(mage ? '#a6806f' : '#271f27', [x, y + 2], [x + 7, y], [x + 8, y + 8], [x + 3, y + 12], [x - 2, y + 9])
    line(x + 2, y + 4, x + 7, y + 3, mage ? '#ffe1c0' : '#edad67')
    line(x - 8, y + 16, x + 8, y + 20, '#b0576b', 2)
    if (mage) gem(x + 1, y + 21, 8, 11, frame === 6)
    if (cult) {
      poly('#392737', [handX - 7, handY - 5], [handX + 2, handY - 9], [handX + 12, handY - 7], [handX + 8, handY + 3], [handX, handY + 5])
      line(handX - 5, handY - 5, handX + 7, handY - 7, '#debc85', 3)
    }
  }
  line(x - 10, y + 36, x + 8, y + 36, '#8e6e49', 2)
  pixel(x, y + 37, '#ecc78e')
}

// Marco 16.1: original hero silhouettes, independent of the weapon overlay.
// Feet use absolute cell coordinates; all live poses retain a planted foot at y=83.
const heroPoses = [
  { x: 0, y: 0, feet: [-7, 83, 8, 83], cloth: 0, hand: [16, 55], free: [-17, 53] },
  { x: -1, y: 0, feet: [-13, 83, 11, 78], cloth: -3, hand: [16, 55], free: [-18, 55] },
  { x: 0, y: -1, feet: [-5, 83, 8, 80], cloth: -4, hand: [16, 54], free: [-16, 50] },
  { x: 1, y: 0, feet: [-10, 78, 13, 83], cloth: 3, hand: [16, 55], free: [-15, 50] },
  { x: 0, y: -1, feet: [-8, 80, 5, 83], cloth: 4, hand: [16, 54], free: [-18, 55] },
  { x: -2, y: 2, feet: [-11, 83, 10, 83], cloth: -3, hand: [14, 54], free: [-23, 43] },
  { x: 2, y: -2, feet: [-12, 83, 13, 81], cloth: -5, hand: [17, 53], free: [-24, 45] },
  { x: 2, y: 3, feet: [-10, 80, 12, 83], cloth: 4, hand: [16, 56], free: [-15, 57] },
  { x: 0, y: 0, feet: [-8, 83, 8, 83], cloth: 1, hand: [16, 55], free: [-17, 53] },
  { x: -3, y: 9, feet: [-12, 83, 10, 83], cloth: -6, hand: [15, 66], free: [-20, 66] },
  { x: -6, y: 19, feet: [-15, 83, 10, 83], cloth: -8, hand: [17, 73], free: [-23, 74] },
]

const heroInk = '#0e0d19'
const heroShade = '#1c192d'
const heroPlum = '#332741'
const heroWine = '#511931'
const heroRuby = '#97203f'
const heroScarlet = '#e83a53'
const heroSlate = '#25283c'
const heroIron = '#393f55'
const heroSteel = '#555e73'
const heroSilver = '#68798f'
const heroEdge = '#a7b6bc'
const heroIvory = '#f5e8c9'
const heroBronze = '#734231'
const heroGold = '#cf803b'
const heroAmber = '#ffd489'

function hero(frame, knight) {
  if (frame === 11) {
    poly(heroInk, [23, 80], [27, 68], [45, 66], [61, 72], [72, 80], [65, 84], [26, 84])
    poly(knight ? heroIron : heroWine, [26, 79], [30, 70], [44, 68], [58, 73], [62, 81], [31, 82])
    poly(knight ? heroSilver : heroRuby, [30, 76], [34, 70], [43, 70], [51, 75], [44, 78])
    poly(heroInk, [54, 72], [57, 62], [68, 63], [75, 71], [69, 78], [58, 77])
    poly(knight ? heroSteel : heroWine, [56, 72], [59, 64], [67, 65], [72, 71], [67, 75], [59, 75])
    line(59, 64, 65, 65, knight ? heroEdge : heroRuby)
    return
  }
  const pose = heroPoses[frame]
  const x = 48 + pose.x, y = pose.y
  const flap = pose.cloth
  const bodyY = b => frame >= 9 && b > 50 ? Math.round(y + 50 + (b - 50) * (33 - y) / 33) : y + b
  const part = (c, ...p) => poly(c, ...p.map(([a, b]) => [x + a, bodyY(b)]))
  const seam = (a, b, c, d, color, w = 1) => line(x + a, bodyY(b), x + c, bodyY(d), color, w)
  // Shoulder cape is behind the legs and swings a frame after the torso.
  if (knight) {
    part(heroInk, [-17, 30], [14, 28], [20 + flap, 66], [15 + flap, 70], [7 + flap, 68], [-1 + flap, 73], [-19 + flap, 68], [-22 + flap, 59])
    part(heroWine, [-16, 32], [12, 30], [18 + flap, 65], [9 + flap, 67], [-1 + flap, 71], [-18 + flap, 66])
    part(heroRuby, [-14, 35], [-7, 36], [-12 + flap, 64], [-17 + flap, 65])
    part(heroShade, [10, 32], [12, 33], [16 + flap, 64], [8 + flap, 65])
    seam(-15, 38, -18 + flap, 63, heroRuby)
  } else {
    part(heroInk, [-13, 30], [11, 28], [18, 47], [23 + flap, 72], [16 + flap, 79], [11 + flap, 77], [6 + flap, 81], [2, 75], [-6 + flap, 79], [-11 + flap, 76], [-21 + flap, 80], [-18 + flap, 70], [-27 + flap, 73], [-19, 51])
    part(heroWine, [-12, 32], [10, 31], [16, 48], [21 + flap, 71], [15 + flap, 77], [10 + flap, 75], [6 + flap, 79], [2, 73], [-6 + flap, 77], [-11 + flap, 74], [-19 + flap, 77], [-16 + flap, 68], [-23 + flap, 70], [-17, 51])
    part(heroRuby, [-13, 35], [-6, 38], [-10, 52], [-13 + flap, 66], [-19 + flap, 73], [-16 + flap, 65])
    part(heroShade, [8, 34], [13, 38], [12, 49], [18 + flap, 68], [13 + flap, 72], [8 + flap, 60])
  }
  // Legs and boots: the passing leg is darkened; the supporting sole stays at 83.
  const feet = pose.feet
  const legs = [0, 1].sort((a, b) => feet[a * 2 + 1] - feet[b * 2 + 1])
  for (const leg of legs) {
    const sign = leg ? 1 : -1
    const foot = 48 + feet[leg * 2] + (knight ? sign * 2 : 0), sole = feet[leg * 2 + 1]
    const hip = x + sign * 7, hipY = Math.min(y + 53, sole - 24)
    const knee = (hip + foot) >> 1, kneeY = Math.min(sole - 13, hipY + 14)
    const w = knight ? 6 : 4
    const near = sole === 83
    poly(heroInk, [hip - w, hipY], [hip + w, hipY - 1], [knee + w, kneeY], [foot + w, sole - 6], [foot + w + 4, sole - 4], [foot + w + 4, sole + 1], [foot - w - 1, sole + 1], [foot - w - 1, sole - 7], [knee - w, kneeY])
    poly(knight ? heroIron : heroShade, [hip - w + 1, hipY + 1], [hip + w - 1, hipY + 1], [knee + w - 1, kneeY], [foot + w - 1, sole - 4], [foot + w + 2, sole - 3], [foot + w + 2, sole - 1], [foot - w, sole - 1], [foot - w, sole - 7], [knee - w + 1, kneeY])
    if (knight) {
      poly(near ? heroSteel : heroSlate, [knee - 5, kneeY - 2], [knee + 2, kneeY - 3], [knee + 5, kneeY + 2], [foot + 2, sole - 6], [foot - 4, sole - 7])
      line(knee - 4, kneeY - 1, knee + 2, kneeY - 2, near ? heroEdge : heroSteel, 2)
      line(knee - 4, kneeY + 3, foot - 3, sole - 8, heroSilver)
      line(foot - 4, sole - 4, foot + 6, sole - 4, heroSilver, 2)
      line(foot + 2, sole - 5, foot + 7, sole - 3, heroEdge)
    } else {
      line(knee - 2, kneeY, foot - 2, sole - 6, heroIron, 2)
      line(foot - 3, sole - 4, foot + 5, sole - 3, near ? heroSilver : heroSteel, 2)
    }
  }
  // Mage: a tapered coat with a forked hem, long narrow shoulders and high cowl.
  if (!knight) {
    part(heroInk, [-13, 31], [-6, 29], [9, 29], [16, 37], [12, 45], [10, 54], [10 + flap, 68], [14 + flap, 76], [4 + flap, 73], [0, 67], [-5 + flap, 77], [-16 + flap, 74], [-10, 54], [-14, 43])
    part(heroShade, [-12, 33], [-6, 31], [8, 31], [14, 37], [10, 45], [8, 54], [8 + flap, 67], [11 + flap, 73], [4 + flap, 71], [0, 64], [-5 + flap, 75], [-13 + flap, 72], [-8, 54], [-12, 43])
    part(heroPlum, [-10, 34], [-4, 32], [5, 36], [2, 49], [-6, 52], [-10, 43])
    part(heroPlum, [-7, 54], [-1, 55], [-3 + flap, 67], [-8 + flap, 71], [-10 + flap, 71])
    part(heroSlate, [2, 55], [6, 55], [8 + flap, 67], [4 + flap, 68])
    seam(-8, 59, -9 + flap, 71, heroIron)
    seam(-6, 55, -6 + flap, 60, heroSteel)
    seam(4, 57, 5 + flap, 63, heroSteel)
    seam(-12 + flap, 71, -7 + flap, 72, heroBronze)
    seam(5 + flap, 70, 8 + flap, 72, heroBronze)
    seam(-9 + flap, 72, -7 + flap, 72, heroGold)
    // Layered cowl with a bronze fastening instead of a face portrait.
    part(heroInk, [-16, 32], [-9, 26], [4, 26], [15, 31], [16, 35], [7, 42], [-4, 43], [-12, 38])
    part(heroWine, [-14, 32], [-8, 28], [4, 28], [13, 32], [6, 39], [-4, 41], [-11, 36])
    part(heroRuby, [-12, 32], [-7, 30], [-2, 34], [5, 34], [0, 38], [-5, 37])
    seam(-12, 34, -5, 37, heroScarlet)
    seam(-5, 39, 5, 37, heroBronze)
    // Narrow belt and fractured-ruby pendant.
    part(heroInk, [-11, 49], [10, 50], [10, 56], [-10, 55])
    part(heroBronze, [-10, 50], [9, 51], [9, 54], [-9, 53])
    seam(-9, 50, 8, 51, heroGold)
    part(heroGold, [-3, 49], [4, 49], [5, 54], [1, 57], [-3, 54])
    part(heroWine, [-1, 50], [3, 51], [1, 54], [-1, 53])
    seam(0, 50, 1, 52, heroAmber)
    part(heroInk, [-5, 37], [0, 34], [6, 38], [4, 43], [0, 46], [-4, 42])
    part(heroRuby, [-3, 38], [0, 36], [4, 38], [2, 43], [0, 44], [-2, 42])
    seam(-2, 38, 0, 37, '#ff9980', 2)
    // Pointed hood with an open, shadowed face; light on the upper-left fabric fold.
    part(heroInk, [-13, 29], [-15, 23], [-10, 17], [-6, 12], [3, 8], [6, 12], [10, 16], [14, 22], [13, 31], [7, 35], [-6, 35])
    part(heroWine, [-11, 29], [-13, 23], [-9, 18], [-5, 14], [3, 10], [5, 14], [9, 18], [12, 23], [11, 30], [6, 33], [-5, 33])
    part(heroRuby, [-12, 22], [-8, 18], [2, 11], [5, 16], [9, 20], [1, 19], [-5, 25], [-7, 30], [-10, 28])
    part('#b34253', [-9, 20], [-4, 15], [3, 12], [4, 15], [-1, 18], [-5, 20], [-8, 25])
    part(heroInk, [-2, 24], [3, 20], [9, 21], [11, 26], [8, 31], [4, 32], [-2, 29])
    part(heroShade, [0, 25], [4, 22], [7, 23], [9, 27], [6, 29], [3, 30])
    seam(2, 25, 4, 25, '#ff9980')
    seam(7, 25, 8, 25, heroScarlet)
    seam(-6, 30, -2, 32, heroRuby)
    seam(-9, 17, -6, 15, '#b34253')
    seam(-11, 24, -10, 28, '#b34253')
    seam(4, 13, 6, 15, heroBronze)
  } else {
    // Knight: broad hammered cuirass, horizontal pauldrons and a short divided tabard.
    part(heroInk, [-18, 33], [-9, 29], [9, 29], [18, 33], [17, 45], [12, 51], [11, 58], [9, 68], [2, 70], [-3, 65], [-10, 69], [-12, 57], [-13, 50], [-17, 44])
    part(heroSlate, [-16, 34], [-8, 31], [8, 31], [16, 34], [15, 44], [10, 50], [9, 58], [7, 66], [2, 68], [-3, 62], [-9, 66], [-10, 57], [-11, 50], [-15, 43])
    part(heroIron, [-15, 35], [-8, 32], [7, 32], [14, 36], [11, 43], [4, 47], [-6, 47], [-12, 43])
    part(heroSteel, [-13, 35], [-8, 33], [3, 34], [7, 37], [0, 41], [-9, 42])
    part(heroSilver, [-12, 35], [-8, 34], [-1, 35], [-5, 38], [-11, 39])
    seam(-12, 35, -8, 34, heroEdge)
    seam(-10, 45, -2, 49, heroSilver)
    seam(-2, 49, 10, 44, heroSteel)
    seam(-9, 50, 9, 50, heroInk, 2)
    seam(-8, 51, 8, 51, heroSilver)
    seam(-12, 40, -8, 42, heroSlate)
    seam(10, 37, 13, 39, heroBronze)
    seam(8, 45, 12, 42, heroSilver)
    seam(-9, 58, -5, 59, heroSteel)
    seam(-9, 61, -5, 62, heroSilver)
    seam(6, 58, 9, 57, heroSteel)
    part(heroWine, [-7, 55], [6, 55], [6, 65], [2, 69], [-3, 63], [-7, 66])
    part(heroRuby, [-5, 55], [0, 56], [-1, 62], [-5, 65])
    part(heroInk, [-11, 52], [11, 52], [12, 57], [-11, 57])
    seam(-10, 53, 10, 53, heroBronze, 3)
    seam(-10, 53, 10, 53, heroGold)
    part(heroGold, [-4, 52], [3, 51], [5, 55], [1, 59], [-4, 56])
    part(heroWine, [-1, 53], [2, 53], [3, 55], [1, 57], [-2, 55])
    seam(-2, 53, 1, 52, heroAmber)
    // Raised, broken ruby inlay on the harness; no borrowed insignia.
    part(heroBronze, [-6, 38], [-1, 34], [5, 37], [5, 43], [0, 47], [-6, 43])
    part(heroRuby, [-4, 38], [0, 35], [4, 38], [3, 42], [0, 45], [-4, 42])
    part(heroScarlet, [-3, 38], [0, 36], [0, 42], [-2, 43])
    seam(0, 37, 1, 39, heroAmber)
    seam(1, 40, 0, 43, heroInk)
    // Helm is squat, closed and sharply modelled; a small crimson ridge signals the class.
    part(heroInk, [-13, 25], [-12, 17], [-7, 12], [3, 10], [10, 14], [14, 22], [13, 29], [8, 36], [-6, 35], [-12, 30])
    part(heroSlate, [-11, 25], [-10, 18], [-6, 13], [3, 12], [9, 16], [12, 22], [11, 28], [7, 34], [-5, 33], [-10, 29])
    part(heroSteel, [-10, 23], [-8, 17], [-3, 14], [3, 13], [2, 21], [-4, 25])
    part(heroSilver, [-8, 17], [-3, 14], [2, 13], [0, 16], [-5, 19], [-8, 22])
    seam(-8, 17, -3, 14, heroEdge)
    seam(-7, 17, -5, 16, heroIvory)
    part(heroIron, [5, 15], [9, 17], [11, 22], [8, 26], [4, 23])
    part(heroInk, [-8, 25], [-4, 25], [1, 27], [5, 26], [11, 23], [11, 27], [4, 30], [-2, 29], [-8, 28])
    seam(-7, 25, -3, 26, heroEdge)
    seam(3, 27, 8, 25, heroGold)
    seam(-4, 31, 5, 32, heroSteel, 2)
    seam(1, 30, 1, 33, heroSilver)
    part(heroWine, [-2, 14], [0, 9], [5, 8], [11, 11], [6 + flap, 12], [2, 13])
    seam(1, 10, 5, 9, heroScarlet, 2)
  }
  // Distinct arm volumes, with the lead hand kept under the runtime weapon grip.
  for (const handName of ['free', 'hand']) {
    const right = handName === 'hand', sign = right ? 1 : -1
    const [hx, hy] = pose[handName]
    const shoulder = sign * (knight ? 16 : 12), sy = knight ? 36 : 37
    const handX = 48 + hx, handY = hy
    const ax = handX - x, ay = handY - y
    const elbowX = ((shoulder + ax) >> 1) + sign * (knight ? 4 : 3), elbowY = (sy + ay) >> 1
    const w = knight ? 6 : 4
    part(heroInk, [shoulder - w, sy - 3], [shoulder + w, sy - 3], [elbowX + w, elbowY], [ax + 4, ay - 4], [ax + 5, ay + 3], [ax - 3, ay + 5], [elbowX - w, elbowY + 4], [shoulder - w, sy + 6])
    part(knight ? heroIron : heroWine, [shoulder - w + 1, sy - 2], [shoulder + w - 1, sy - 2], [elbowX + w - 1, elbowY], [ax + 3, ay - 3], [ax + 4, ay + 2], [ax - 3, ay + 3], [elbowX - w + 1, elbowY + 3], [shoulder - w + 1, sy + 5])
    if (knight) {
      part(heroInk, [shoulder - 9, sy - 5], [shoulder - 6, sy - 9], [shoulder + 3, sy - 9], [shoulder + 9, sy - 5], [shoulder + 8, sy + 4], [shoulder + 3, sy + 7], [shoulder - 7, sy + 5])
      part(heroBronze, [shoulder - 8, sy - 4], [shoulder - 5, sy - 8], [shoulder + 3, sy - 8], [shoulder + 8, sy - 4], [shoulder + 7, sy + 3], [shoulder + 3, sy + 6], [shoulder - 6, sy + 4])
      part(heroSteel, [shoulder - 6, sy - 4], [shoulder - 4, sy - 6], [shoulder + 2, sy - 6], [shoulder + 6, sy - 3], [shoulder + 5, sy + 2], [shoulder - 5, sy + 2])
      part(heroSilver, [shoulder - 5, sy - 4], [shoulder - 3, sy - 6], [shoulder + 2, sy - 5], [shoulder + 1, sy - 2], [shoulder - 5, sy])
      seam(shoulder - 5, sy - 7, shoulder + 2, sy - 7, heroGold)
      seam(shoulder - 5, sy - 4, shoulder - 3, sy - 5, heroEdge)
      seam(shoulder - 6, sy + 3, shoulder + 5, sy + 3, heroGold)
      seam(shoulder - 3, sy + 1, shoulder + 3, sy, heroIron)
      seam(shoulder + 5, sy - 4, shoulder + 5, sy, right ? heroSlate : heroIron)
      seam(shoulder - 4, sy + 5, shoulder + 3, sy + 5, heroBronze)
      seam(elbowX - 4, elbowY + 1, ax - 3, ay - 4, heroSilver, 2)
      seam(ax - 2, ay - 3, ax + 3, ay - 3, heroGold)
      seam(elbowX - 2, elbowY + 2, elbowX + 2, elbowY + 2, heroShade)
    } else {
      part(heroRuby, [shoulder - 3, sy - 1], [shoulder + 2, sy], [elbowX + 2, elbowY + 1], [ax + 2, ay - 5], [ax - 2, ay - 4], [elbowX - 2, elbowY + 2])
      seam(shoulder - 3, sy, elbowX - 2, elbowY + 1, '#b34253')
      seam(ax - 3, ay - 4, ax + 3, ay - 4, heroBronze, 2)
      seam(ax - 2, ay - 4, ax + 1, ay - 4, heroGold)
    }
    part(heroInk, [ax - 4, ay - 3], [ax + 4, ay - 3], [ax + 5, ay + 1], [ax + 2, ay + 5], [ax - 4, ay + 4])
    part(knight ? heroSteel : heroBronze, [ax - 3, ay - 2], [ax + 3, ay - 2], [ax + 4, ay + 1], [ax + 1, ay + 3], [ax - 3, ay + 2])
    seam(ax - 2, ay - 2, ax + 2, ay - 2, knight ? heroEdge : heroGold)
    if (!knight && !right && (frame === 5 || frame === 6)) {
      seam(ax - 3, ay, ax - 5, ay - 3, heroBronze)
      seam(ax, ay - 1, ax, ay - 4, heroAmber)
      seam(ax + 2, ay - 1, ax + 3, ay - 4, heroGold)
    }
  }
}

// Marco 16.2: forest scout, short scarf, asymmetrical quiver and separate bow overlay.
const scoutDeep = '#192b2b', scoutGreen = '#304740', scoutLight = '#4d6650', scoutEdge = '#7a8c65'
const leatherDark = '#362b27', leather = '#604534', leatherLight = '#99704a'
const scoutPoses = [
  { x: 0, y: 0, feet: [-8, 83, 8, 83], scarf: 0, hand: [16, 55], draw: [-16, 54] },
  { x: -1, y: 0, feet: [-14, 83, 11, 77], scarf: -4, hand: [16, 55], draw: [-19, 57] },
  { x: 0, y: -2, feet: [-6, 83, 8, 79], scarf: -3, hand: [16, 54], draw: [-14, 50] },
  { x: 1, y: 0, feet: [-11, 77, 14, 83], scarf: 3, hand: [16, 55], draw: [-12, 49] },
  { x: 0, y: -1, feet: [-8, 79, 6, 83], scarf: 4, hand: [16, 54], draw: [-19, 56] },
  { x: -2, y: 1, feet: [-13, 83, 10, 83], scarf: -4, hand: [15, 54], draw: [-4, 37] },
  { x: 1, y: -1, feet: [-12, 83, 12, 81], scarf: -6, hand: [17, 54], draw: [-22, 37] },
  { x: 1, y: 1, feet: [-10, 81, 12, 83], scarf: 3, hand: [16, 55], draw: [-20, 50] },
  { x: 0, y: 1, feet: [-8, 83, 8, 83], scarf: 1, hand: [16, 55], draw: [-16, 54] },
  { x: -3, y: 8, feet: [-12, 83, 13, 83], scarf: -5, hand: [15, 65], draw: [-21, 65] },
  { x: -5, y: 18, feet: [-15, 83, 12, 83], scarf: -7, hand: [16, 74], draw: [-24, 72] },
]

function archer(frame) {
  if (frame === 11) {
    // Grounded final silhouette retains the quiver and the olive cap.
    poly(heroInk, [18, 78], [23, 65], [41, 63], [51, 70], [72, 72], [81, 79], [72, 84], [22, 84])
    poly(leatherDark, [22, 78], [25, 68], [41, 66], [48, 71], [64, 75], [73, 79], [70, 82], [24, 82])
    poly(scoutGreen, [24, 71], [30, 65], [37, 67], [45, 75], [32, 79], [26, 77])
    poly(scoutLight, [27, 70], [31, 67], [36, 68], [39, 73], [30, 75])
    poly(heroInk, [40, 68], [44, 64], [65, 66], [66, 73], [57, 76], [44, 73])
    poly(leather, [43, 68], [45, 66], [62, 68], [63, 72], [56, 73], [45, 71])
    line(47, 67, 58, 69, leatherLight, 2)
    line(58, 67, 74, 63, heroEdge)
    line(58, 68, 76, 66, scoutEdge)
    line(73, 64, 76, 63, scoutLight, 2)
    return
  }
  const p = scoutPoses[frame], x = 48 + p.x, y = p.y
  const by = b => frame >= 9 && b > 50 ? Math.round(y + 50 + (b - 50) * (33 - y) / 33) : y + b
  const part = (c, ...pts) => poly(c, ...pts.map(([a, b]) => [x + a, by(b)]))
  const seam = (a, b, c, d, color, w = 1) => line(x + a, by(b), x + c, by(d), color, w)
  const flap = p.scarf
  // Open-legged outline and trailing shoulder scarf. No robe touching the ankles.
  part(heroInk, [-13, 29], [6, 29], [8, 44], [-2, 58], [-18 + flap, 68], [-18 + flap, 60], [-26 + flap, 62], [-19 + flap, 47])
  part(scoutDeep, [-12, 32], [4, 31], [6, 43], [-3, 55], [-17 + flap, 65], [-17 + flap, 58], [-23 + flap, 60], [-17 + flap, 46])
  part(scoutGreen, [-11, 34], [-3, 32], [-5, 45], [-9 + flap, 52], [-18 + flap, 59], [-16 + flap, 47])
  seam(-15, 38, -17 + flap, 53, scoutLight)

  // Back quiver and four arrow fletchings remain readable against both green and stone.
  part(heroInk, [-22, 30], [-12, 26], [-6, 31], [1, 59], [-5, 66], [-13, 63], [-19, 47])
  part(leatherDark, [-20, 31], [-12, 29], [-8, 32], [-1, 59], [-6, 63], [-11, 61])
  part(leather, [-19, 31], [-15, 29], [-10, 32], [-4, 57], [-7, 60], [-13, 50])
  for (let i = 0; i < 4; i++) {
    const a = -25 + i * 4, b = 10 + [2, -1, 4, 0][i]
    seam(a, b, -12 + i * 2, 34, heroInk, 3)
    seam(a, b, -12 + i * 2, 34, leatherLight)
    part(heroInk, [a - 3, b], [a + 1, b - 2], [a + 6, b + 10], [a + 2, b + 13], [a - 2, b + 6])
    part(i % 2 ? scoutLight : heroSteel, [a - 2, b + 1], [a + 1, b], [a + 4, b + 9], [a + 2, b + 11], [a, b + 5])
    seam(a, b + 1, a + 3, b + 8, scoutEdge)
  }
  part(leather, [-22, 30], [-13, 26], [-7, 29], [-7, 34], [-20, 37])
  seam(-20, 31, -12, 28, leatherLight, 2)
  seam(-20, 36, -10, 32, heroGold)
  seam(-13, 53, -5, 50, leatherLight, 2)

  // Independently planted feet and leather greaves; the trailing foot rises in passing poses.
  for (const leg of [0, 1].sort((a, b) => p.feet[a * 2 + 1] - p.feet[b * 2 + 1])) {
    const sign = leg ? 1 : -1, foot = 48 + p.feet[leg * 2], sole = p.feet[leg * 2 + 1]
    const hip = x + sign * 7, hipY = Math.min(y + 53, sole - 24)
    const knee = (hip + foot) >> 1, kneeY = Math.min(sole - 12, hipY + 14)
    poly(heroInk, [hip - 6, hipY], [hip + 6, hipY - 1], [knee + 5, kneeY], [foot + 5, sole - 8], [foot + 9, sole - 4], [foot + 9, sole + 1], [foot - 6, sole + 1], [foot - 6, sole - 8], [knee - 6, kneeY])
    poly(heroSlate, [hip - 5, hipY + 1], [hip + 5, hipY + 1], [knee + 4, kneeY], [foot + 4, sole - 8], [foot + 7, sole - 4], [foot + 7, sole - 1], [foot - 5, sole - 1], [foot - 5, sole - 8], [knee - 5, kneeY])
    poly(sole === 83 ? heroIron : heroShade, [hip - 4, hipY + 1], [hip + 1, hipY + 2], [knee + 1, kneeY], [knee - 3, kneeY + 3], [hip - 5, hipY + 7])
    poly(leatherDark, [knee - 4, kneeY + 2], [knee + 4, kneeY + 3], [foot + 3, sole - 7], [foot + 7, sole - 4], [foot + 7, sole - 1], [foot - 4, sole - 1], [foot - 4, sole - 9])
    line(knee - 3, kneeY + 3, foot - 3, sole - 7, leather, 2)
    line(foot - 3, sole - 7, foot + 3, sole - 7, leatherLight)
    line(foot - 3, sole - 3, foot + 5, sole - 3, sole === 83 ? leatherLight : leather)
  }

  // Cross-strapped, fitted torso, short split tunic and compact pouches.
  part(heroInk, [-13, 31], [-6, 27], [8, 28], [15, 34], [12, 45], [11, 52], [13, 64], [6, 67], [1, 59], [-4, 65], [-13, 63], [-10, 51], [-13, 44])
  part(heroSlate, [-12, 32], [-5, 29], [7, 29], [13, 34], [10, 45], [9, 52], [11, 62], [6, 65], [1, 57], [-4, 63], [-11, 61], [-8, 51], [-11, 43])
  part(heroIron, [-10, 33], [-4, 31], [4, 33], [3, 43], [-5, 48], [-10, 43])
  part(scoutDeep, [-8, 53], [10, 54], [9, 60], [6, 64], [0, 56], [-5, 62], [-10, 61])
  part(scoutLight, [-7, 54], [-3, 55], [-5, 60], [-9, 61])
  seam(-5, 62, -9, 63, scoutEdge)
  seam(4, 60, 7, 63, scoutEdge)
  // Diagonal harness with a tiny riveted buckle and belt.
  part(heroInk, [-12, 30], [-7, 29], [12, 47], [11, 53], [7, 49], [-12, 35])
  part(leather, [-11, 32], [-7, 31], [11, 47], [10, 50], [7, 48], [-11, 34])
  seam(-9, 32, 10, 48, leatherLight)
  part(heroGold, [-4, 36], [0, 39], [-3, 44], [-7, 41])
  part(leatherDark, [-4, 38], [-2, 40], [-3, 42], [-5, 40])
  seam(-4, 37, -1, 40, heroAmber)
  part(heroInk, [-11, 49], [11, 49], [11, 56], [-11, 56])
  part(leather, [-10, 51], [10, 50], [9, 54], [-10, 54])
  seam(-10, 51, 9, 50, leatherLight)
  part(heroBronze, [-1, 49], [5, 49], [6, 54], [2, 57], [-1, 54])
  part(heroGold, [0, 50], [4, 50], [4, 54], [2, 55], [0, 53])
  seam(1, 51, 3, 52, heroAmber)
  part(heroInk, [7, 52], [15, 52], [16, 60], [11, 63], [6, 58])
  part(leather, [8, 53], [14, 53], [15, 59], [11, 61], [8, 58])
  seam(8, 54, 14, 54, leatherLight, 2)
  seam(11, 55, 11, 58, heroGold)
  // Cowl sweeps over only one shoulder; green hood is wider and lower than mage's crest.
  part(heroInk, [-17, 32], [-10, 24], [4, 25], [14, 30], [15, 35], [8, 40], [-6, 39], [-16, 36])
  part(scoutGreen, [-15, 32], [-9, 26], [4, 27], [13, 31], [13, 34], [7, 38], [-6, 37], [-14, 35])
  part(scoutLight, [-14, 32], [-9, 28], [-4, 31], [6, 33], [0, 35], [-6, 36], [-13, 34])
  seam(-13, 32, -8, 30, scoutEdge)
  seam(3, 36, 9, 34, scoutLight)
  part(heroInk, [-13, 22], [-10, 15], [-3, 11], [5, 10], [12, 14], [15, 21], [15, 29], [8, 34], [-5, 33], [-12, 28])
  part(scoutDeep, [-11, 22], [-9, 16], [-2, 13], [5, 12], [11, 15], [13, 21], [13, 28], [7, 32], [-5, 31], [-10, 27])
  part(scoutGreen, [-10, 19], [-7, 15], [-2, 13], [5, 12], [11, 16], [12, 21], [3, 19], [-5, 24], [-8, 28], [-10, 25])
  part(scoutLight, [-9, 18], [-5, 15], [4, 13], [3, 16], [-2, 19], [-5, 22], [-7, 25], [-9, 24])
  seam(-6, 15, -1, 13, scoutEdge)
  seam(8, 16, 11, 19, scoutLight)
  part(heroInk, [-5, 24], [3, 20], [9, 21], [12, 25], [9, 29], [1, 31], [-5, 28])
  part(heroSlate, [-4, 27], [1, 25], [7, 26], [10, 26], [8, 29], [1, 30])
  seam(-3, 26, 1, 25, heroSteel)
  seam(2, 23, 5, 23, '#bce1a8')
  seam(8, 23, 9, 23, scoutEdge)
  seam(-3, 30, 3, 31, scoutLight)

  // Hands move distinctly through set, string draw, release and recover.
  for (const key of ['draw', 'hand']) {
    const lead = key === 'hand', [hx, hy] = p[key], ax = 48 + hx - x, ay = hy - y
    const s = lead ? 12 : -12, sy = 36
    const ex = ((s + ax) >> 1) + (lead ? 4 : -4), ey = (sy + ay) >> 1
    part(heroInk, [s - 5, sy - 4], [s + 5, sy - 3], [ex + 5, ey], [ax + 4, ay - 4], [ax + 5, ay + 3], [ax - 3, ay + 5], [ex - 5, ey + 3], [s - 5, sy + 6])
    part(heroSlate, [s - 4, sy - 2], [s + 4, sy - 1], [ex + 4, ey], [ax + 3, ay - 3], [ax + 4, ay + 2], [ax - 3, ay + 3], [ex - 4, ey + 2], [s - 4, sy + 4])
    part(leatherDark, [ex - 4, ey - 1], [ex + 4, ey], [ax + 4, ay - 4], [ax - 2, ay - 4], [ex - 4, ey + 2])
    seam(ex - 3, ey, ax - 3, ay - 3, leatherLight, 2)
    seam(ax - 3, ay - 4, ax + 3, ay - 4, heroGold)
    part(heroInk, [s - 6, sy - 5], [s + 3, sy - 6], [s + 6, sy - 2], [s + 5, sy + 2], [s - 6, sy + 3])
    part(lead ? leather : scoutGreen, [s - 5, sy - 4], [s + 2, sy - 5], [s + 4, sy - 2], [s + 4, sy + 1], [s - 5, sy + 2])
    seam(s - 4, sy - 3, s + 2, sy - 4, lead ? leatherLight : scoutLight)
    part(heroInk, [ax - 4, ay - 3], [ax + 4, ay - 3], [ax + 5, ay + 1], [ax + 2, ay + 5], [ax - 4, ay + 4])
    part(leather, [ax - 3, ay - 2], [ax + 3, ay - 2], [ax + 4, ay + 1], [ax + 1, ay + 3], [ax - 3, ay + 2])
    seam(ax - 2, ay - 2, ax + 2, ay - 2, leatherLight)
  }
}

function slime(frame) {
  const height = [23, 28, 33, 26, 18, 24, 33, 21, 24, 17, 11, 6][frame]
  const y = 81 - height
  const w = Math.floor(27 - height / 5)
  poly(ink, [48 - w - 2, 79], [49 - w, y + 13], [43 - w / 2 | 0, y + 3], [48, y], [57, y + 3], [48 + w, y + 13], [49 + w, 78], [55, 84], [34, 84])
  poly('#702441', [49 - w, 78], [51 - w, y + 14], [43 - w / 2 | 0, y + 4], [48, y + 2], [57, y + 5], [47 + w, y + 14], [47 + w, 77], [54, 82], [35, 82])
  poly('#a93957', [52 - w, y + 19], [45 - w / 2 | 0, y + 6], [48, y + 3], [57, y + 7], [42 + w, y + 16], [52, y + 19], [43, y + 15])
  for (const [dx, dy, s] of [[-10, 8, 5], [-6, 5, 7], [7, 11, 4], [12, 16, 2], [-13, 17, 2]]) {
    if (dy + 5 < height) line(48 + dx, y + dy, 48 + dx + s, y + dy - 1, '#e27b81', 2)
  }
  if (height > 17) {
    line(40, 72, 44, 72, '#ffd0a6', 3)
    line(51, 72, 54, 71, '#ffd0a6', 3)
  }
}

function bat(frame) {
  const lift = [4, -12, -23, -4, 12, 2, -18, 6, 5, 9, 15, 18][frame]
  const y = frame >= 9 ? 48 + 5 * (frame - 9) : 51 + (lift >> 3)
  for (const sign of [-1, 1]) {
    const tip = frame >= 9 ? 24 : 37
    const wing = (color, ...p) => poly(color, ...p.map(([dx, dy]) => [48 + sign * dx, y + dy]))
    wing(ink, [6, 0], [14, lift / 2 - 8 | 0], [tip, lift - 6], [tip - 7, lift + 11], [24, lift + 8], [15, 13], [11, 8])
    wing('#372c53', [7, 1], [15, lift / 2 - 6 | 0], [tip - 3, lift - 4], [tip - 10, lift + 8], [23, lift + 6], [15, 10])
    wing('#54416a', [8, 2], [16, lift / 2 - 4 | 0], [tip - 3, lift - 4], [23, lift + 3], [15, 10])
    line(48 + sign * 8, y + 2, 48 + sign * (tip - 3), y + lift - 4, '#987087')
    line(48 + sign * 12, y + 4, 48 + sign * 23, y + lift + 6, '#ae637d')
  }
  plate(39, y - 3, 18, 23, ['#292137', '#463054', '#735071', '#a57991'], 3)
  poly('#754365', [38, y], [38, y - 12], [46, y - 4], [53, y - 5], [59, y - 12], [57, y + 1])
  line(43, y + 6, 46, y + 6, '#ffd599', 2)
  line(51, y + 6, 54, y + 6, '#ffd599', 2)
  line(45, y + 12, 51, y + 12, ink, 2)
}

const { necromancer, summon } = require('./necromancer-sprites.cjs')({ poly, line, pixel })
const painters = [slime, bat, f => humanoid(f, 'guardian'), f => humanoid(f, 'cultist'),
  f => humanoid(f, 'elite'), f => golem(f, true), f => golem(f, false), f => hero(f, false),
  f => hero(f, true), f => {
    const pose = golemPoses[f]
    if (pose) golem(pose.base, false, pose)
  }, archer, necromancer, summon]
for (let row = 0; row < rows; row++) {
  oy = row * cell
  for (let f = 0; f < columns; f++) {
    ox = f * cell
    painters[row](f)
  }
}

function chunk(type, bytes) {
  const data = Buffer.concat([Buffer.from(type), bytes])
  const count = Buffer.alloc(4)
  const crc = Buffer.alloc(4)
  count.writeUInt32BE(bytes.length)
  let check = 0xffffffff
  for (const byte of data) {
    check ^= byte
    for (let bit = 0; bit < 8; bit++) check = (check >>> 1) ^ (check & 1 ? 0xedb88320 : 0)
  }
  crc.writeUInt32BE((check ^ 0xffffffff) >>> 0)
  return Buffer.concat([count, data, crc])
}
const header = Buffer.alloc(13)
header.writeUInt32BE(width)
header.writeUInt32BE(height, 4)
header[8] = 8
header[9] = 6
const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
  chunk('IDAT', deflateSync(pixels, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
fs.writeFileSync(path.join(__dirname, '../src/assets/crypt-actors.png'), png)
