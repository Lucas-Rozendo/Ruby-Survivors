import { ActiveBuffs } from './ActiveBuffs'
import { UpgradeIcon } from './UpgradeIcon'
import { ClassPortrait } from './ClassPortrait'
import { formatWeaponConversion, WeaponIcon } from './WeaponIcon'
import { isUpgrade, reserves, upgrades, vitalityBonus } from '../game/progression'
import type { Acquired, Upgrade } from '../game/progression'
import { maxArcDegrees, weaponConversion, weaponPaths, weapons } from '../game/weapons'
import { classes } from '../game/classes'
import { inventoryStats } from '../game/matchStatus'
import type { MatchStatus } from '../game/matchStatus'
import rules from '../game/rules.json'
import { formatTime } from '../formatTime'

const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const fmt = (value: number) => number.format(value)
const percent = (value: number) => fmt(value * 100) + '%'

function upgradeEffect(id: Upgrade, rank: number, status: MatchStatus) {
  const { classId, weapon } = status
  const conversion = weaponConversion(weapon.id, id)
  if (conversion) return 'Conversão: ' + formatWeaponConversion(conversion, rank)
  const effects: Record<Upgrade, string> = {
    power: `+${percent(rank * upgrades.power.bonus)} de dano base`,
    boots: `+${percent(rank * rules.arena.bootsBonus)} de velocidade base`,
    cast: `+${percent(rank * upgrades.cast.bonus)} de cadência base`,
    vitality: `+${rank * vitalityBonus(classId)} PV máximos`,
    regen: `${percent(rank * upgrades.regen.bonus)} da vida máxima/s`,
    magnet: `+${percent(rank * upgrades.magnet.bonus)} de alcance de coleta`,
    double: '+' + rank + ' projéteis por disparo, até ' + rules.weaponEvolution.maxStaffProjectiles,
    range: `+${percent(rank * rules.combat.rangeBonus)} de alcance base`,
    orbit: `${rank} em órbita`,
    crit: `+${fmt(rank * upgrades.crit.bonus * 100)} p.p. de chance crítica`,
    critPower: `+${fmt(rank * upgrades.critPower.bonus * 100)} p.p. de dano crítico`,
    armor: `${percent(rank * upgrades.armor.bonus)} de redução de dano`,
    leech: `${percent(rank * upgrades.leech.bonus)} da vida máxima por abate · intervalo de ${fmt(upgrades.leech.interval)} s`,
    energy: `+${percent(rank * upgrades.energy.bonus)} de carga por abate elegível`,
    pierce: `+${rank} alvos por projétil normal`,
    arc: `+${percent(rank * upgrades.arc.bonus)} de abertura base, até ${maxArcDegrees}°`,
  }
  return effects[id]
}

export function PauseInventory({ status }: { status: MatchStatus }) {
  const acquired = Object.entries(status.acquired) as [keyof Acquired, number][]
  const { classId, weapon, buffs } = status
  const { damage, range, attacksPerSecond, projectiles, blast, regen, speed, crit, multiplier, reduction } = inventoryStats(status)
  const attrs = [
    ['Vida', `${status.health} / ${status.maxHealth} PV`],
    ['Dano normal', `${fmt(damage)} por acerto`],
    ['Regeneração', `${fmt(regen)} PV/s`],
    ['Movimento', `${fmt(speed)} px/s`],
    ['Crítico', `${percent(crit)} · ×${fmt(multiplier)}`],
    ['Alcance', `${fmt(range)} px`],
    ['Velocidade de ataque', fmt(attacksPerSecond) + (weapon.id === 'ray' ? ' pulsos/s' : ' ataques/s')],
  ]
  if (weapon.id === 'staff') attrs.push(['Projéteis por disparo', fmt(projectiles)])
  if (buffs.protection > 0) attrs.push(['Redução de dano', percent(reduction)])
  if (blast) attrs.push(['Raio da explosão', fmt(blast) + ' px'])
  return <>
    <div className="pause-summary">
      <ClassPortrait classId={classId} />
      <div><strong>{classes[classId].name} · Nível {status.level}</strong>
        <p>{weapons[weapon.id].name} · {weapon.tier ? `Evolução ${weapon.tier}` : 'Arma inicial'}</p>
        <p>{formatTime(status.seconds)} / {formatTime(rules.survival.duration)}</p></div>
      <WeaponIcon id={weapon.id} />
    </div>
    {Object.entries(weapon.paths).some(([, rank]) => rank > 0) && <p>{Object.entries(weaponPaths)
      .filter(([id]) => weapon.paths[id as keyof typeof weapon.paths] > 0)
      .map(([id, path]) => `${path.name} ×${weapon.paths[id as keyof typeof weapon.paths]}`).join(' · ')}</p>}
    <h3>Atributos atuais</h3>
    <dl className="pause-stats">{attrs.map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <h3>Buffs ativos</h3>
    <ActiveBuffs buffs={buffs} detailed />
    <h3>Melhorias adquiridas</h3>
    {acquired.length ? <ul className="pause-items">{acquired.map(([id, level]) => {
      const permanent = isUpgrade(id)
      const data = permanent ? upgrades[id] : reserves[id]
      return <li key={id}><UpgradeIcon id={id} /><div><strong>{data.name} · {permanent ? `Nível ${level}` : `${level} adquirido(s)`}</strong>
        <small>{permanent ? upgradeEffect(id, level, status) : data.description}</small></div></li>
    })}</ul> : <p>Nenhuma melhoria adquirida.</p>}
  </>
}
