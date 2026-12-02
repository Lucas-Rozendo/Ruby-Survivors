import { useEffect, useRef } from 'react'
import { upgrades } from '../game/combat'
import type { Upgrade } from '../game/combat'

const art: Record<Upgrade, string[]> = {
  power: ['.........O', '........O+', '.......O+O', '......O+O.', '.....O+O..', '....O+O...', '..O.OO....', '...OO.O...', '..+O.O....', '.OO.......'],
  boots: ['..........', '....OOO...', '....O+O..+', '....OOO.+.', '...O#O.+..', '...O#O....', '..O##O....', '.O###O....', 'O+++OO....', '.OOOO.....'],
  cast: ['.....OO...', '....O+O...', '...O+O....', '..O+OOOO..', '.O++++O...', '..OO+O....', '...O+O....', '..O+O.....', '..OO......', '..O.......'],
  vitality: ['.OO...OO..', 'O++O.O++O.', 'O+#OO#++O.', 'O#######O.', '.O#####+O.', '..O###+O..', '...O#+O...', '....OO....'],
  regen: ['....OOO...', '....O+O...', '....O+O...', '.OOOO+OOO.', '.O++++++O.', '.OOOO+OOO.', '....O+O...', '....O+O...', '....OOO...'],
  magnet: ['..OO..OO..', '..O+..+O..', '..O+..+O..', '..O#..#O..', '..O#..#O..', '..O#..#O..', '..O####O..', '...O##O...', '....OO....'],
  double: ['..........', '....O....O', '...O+O..O+', 'OOO+#O.O+O', '...O+O..O+', '....O....O', '..O.......', '.O+O......', 'O+#O......', '.O+O......'],
  range: ['.......OO.', '.......O+O', '......O+OO', '.....O+O..', '....O#O...', '...O#O....', '..O#O.....', '.OOO...+..', 'OO...+....', 'O.........'],
  orbit: ['....OO....', '...O++O...', '...O+#O...', '..O+##+O..', '.O.O##O.O.', 'O+O.OO.O+O', '.O......O.', '..OO..OO..', '....OO....'],
}

export function UpgradeIcon({ id }: { id: Upgrade }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, 12, 12)
    art[id].forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel === '.') return
      context.fillStyle = pixel === '+' ? '#fff1dc' : pixel === '#' ? upgrades[id].color : '#38284d'
      context.fillRect(x + 1, y + 1, 1, 1)
    }))
  }, [id])
  return <canvas ref={canvas} width={12} height={12} aria-hidden="true" />
}
