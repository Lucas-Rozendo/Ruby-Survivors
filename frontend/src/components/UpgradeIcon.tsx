import sheetUrl from '../assets/ruby-upgrades-196.png'

const tiles = {
  power: 0, boots: 1, cast: 2, vitality: 3, regen: 4, magnet: 5, double: 6, range: 7,
  orbit: 8, crit: 9, critPower: 10, armor: 11, leech: 12, energy: 13, pierce: 14, arc: 15,
  mend: 4, surge: 13, ward: 11,
  runicShard: 14, ashSeal: 10, rubyHeart: 3, ironSigil: 11, specialAttunement: 13,
}

export function UpgradeIcon({ id }: { id: keyof typeof tiles }) {
  const tile = tiles[id]
  return <span aria-hidden="true" className="relic-art" data-relic={id} style={{
    backgroundImage: `url(${sheetUrl})`,
    backgroundPosition: `${tile % 4 / 3 * 100}% ${Math.floor(tile / 4) / 3 * 100}%`,
  }} />
}
