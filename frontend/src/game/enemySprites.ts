import type { EnemyKind } from './survival'

const art = {
  slime: {
    colors: ['#39102e', '#a12f56', '#ee5f86', '#ffd8bd'],
    pixels: [
      '....000.....', '...022100...', '..02221110..', '.0122111110.',
      '.0113113110.', '011111111110', '011001001110', '.0000000000.',
    ],
  },
  bat: {
    colors: ['#20142c', '#66417f', '#a877ba', '#ffac89'],
    pixels: [
      '0..........0', '00..0..0..00', '010.0110.010', '012000000210',
      '011213312110', '.0101111010.', '..0.0110.0..', '.....00.....',
    ],
  },
  guardian: {
    colors: ['#221c25', '#686a85', '#e4d2ad', '#ed715f'],
    pixels: [
      '....0000....', '...022220...', '...023320...', '...022220...',
      '....0220....', '..001110000.', '.01212101210', '.01212101210',
      '.01111101210', '..010100010.', '...0.0......',
    ],
  },
  cultist: {
    colors: ['#201222', '#8a2147', '#e45872', '#ffcf86'],
    pixels: ['....00......','...0220.....','..021110.3..','..020010.0..','...0330..0..',
      '..012210.0..','..01221000..','.0112210.0..','.0112210.0..','0111221100..','000000000...'],
  },
  miniboss: {
    colors: ['#201526', '#66526f', '#977389', '#f64d76'],
    pixels: ['....33......','...0330.3...','..02330230..','.0122222210.','012313132210',
      '012221222210','011222222110','.0113331110.','..01111110..','..01101110..','..000.000...'],
  },
} as const

export function makeEnemySprites() {
  function make(kind: EnemyKind, alternate: boolean) {
    const sprite = document.createElement('canvas')
    sprite.width = 24
    sprite.height = 24
    const context = sprite.getContext('2d')!
    const { pixels, colors } = art[kind === 'golem' ? 'miniboss' : kind === 'elite' ? 'guardian' : kind]
    const palette = kind === 'elite' ? ['#271322', '#9c3059', '#ffc993', '#f75a84'] : colors
    pixels.forEach((row, y) => Array.from(row).forEach((pixel, x) => {
      if (pixel === '.') return
      const offset = alternate && kind === 'slime' && y < 5 ? 1
        : alternate && kind === 'bat' && (x < 3 || x > 8) ? 4
        : alternate && y > 8 && x < 5 ? -1 : 0
      context.fillStyle = kind === 'golem' && pixel === '3' ? '#ff315d' : palette[Number(pixel)]
      context.fillRect(x * 2, y * 2 + offset + (24 - pixels.length * 2), 2, 2)
    }))
    return sprite
  }
  return {
    slime: [make('slime', false), make('slime', true)],
    bat: [make('bat', false), make('bat', true)],
    guardian: [make('guardian', false), make('guardian', true)],
    elite: [make('elite', false), make('elite', true)],
    cultist: [make('cultist', false), make('cultist', true)],
    miniboss: [make('miniboss', false), make('miniboss', true)],
    golem: [make('golem', false), make('golem', true)],
  }
}
