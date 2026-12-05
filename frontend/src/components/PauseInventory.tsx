import { ActiveBuffs } from './ActiveBuffs'
import { agilityScale, furyScale, movementSpeed, protectionScale } from '../game/rareDrops'
import { UpgradeIcon } from './UpgradeIcon'
import { ClassPortrait } from './ClassPortrait'
import { formatWeaponConversion, WeaponIcon } from './WeaponIcon'
import { isUpgrade, reserves, upgrades } from '../game/combat'
import type { Choice, MatchStatus, Upgrade } from '../game/combat'
import { isWeapon, isWeaponPath, weaponConversion, weaponPaths, weapons, weaponStats } from '../game/weapons'
import { classes } from '../game/classes'
import type { Replay } from '../game/match'
import rules from '../game/rules.json'
import { formatTime } from '../pages/PreviewPages'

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
    vitality: `+${rank * Math.round(classes[classId].health * upgrades.vitality.bonus)} PV máximos`,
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
    arc: `+${percent(rank * upgrades.arc.bonus)} de abertura base, até 275°`,
  }
  return effects[id]
}

export function PauseInventory({ status, choices }: { status: MatchStatus; choices: Replay['choices'] }) {
  const acquired = new Map<Exclude<Choice, keyof typeof weapons | keyof typeof weaponPaths>, number>()
  for (const [, id] of choices) {
    if (!isWeapon(id) && !isWeaponPath(id)) {
      acquired.set(id, isUpgrade(id) ? status.upgradeRanks[id] : (acquired.get(id) ?? 0) + 1)
    }
  }
  const { classId, weapon, upgradeRanks, buffs } = status
  const { damage, range, interval, projectiles, blast } = weaponStats(weapon, classId, upgradeRanks)
  const rank = (id: Upgrade) => upgradeRanks[id]
  const attrs = [
    ['Vida', `${status.health} / ${status.maxHealth} PV`],
    ['Dano normal', `${fmt(damage * furyScale(buffs.fury > 0))} por acerto`],
    ['Regeneração', `${fmt(status.maxHealth * rank('regen') * upgrades.regen.bonus)} PV/s`],
    ['Movimento', `${fmt(movementSpeed(rank('boots'), buffs.agility > 0))} px/s`],
    ['Crítico', `${percent(rules.progression.criticalChance + rank('crit') * upgrades.crit.bonus)} · ×${fmt(rules.progression.criticalDamage + rank('critPower') * upgrades.critPower.bonus)}`],
    ['Alcance', `${fmt(range)} px`],
    ['Velocidade de ataque', fmt(agilityScale(buffs.agility > 0) / interval) + (weapon.id === 'ray' ? ' pulsos/s' : ' ataques/s')],
  ]
  if (weapon.id === 'staff') attrs.push(['Projéteis por disparo', fmt(projectiles)])
  if (buffs.protection > 0) {
    const damageScale = (1 - rank('armor') * upgrades.armor.bonus) * protectionScale(true)
    attrs.push(['Redução de dano', percent(1 - damageScale)])
  }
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
    {acquired.size ? <ul className="pause-items">{[...acquired].map(([id, level]) => {
      const permanent = isUpgrade(id)
      const data = permanent ? upgrades[id] : reserves[id]
      return <li key={id}><UpgradeIcon id={id} /><div><strong>{data.name} · {permanent ? `Nível ${level}` : `${level} adquirido(s)`}</strong>
        <small>{permanent ? upgradeEffect(id, level, status) : data.description}</small></div></li>
    })}</ul> : <p>Nenhuma melhoria adquirida.</p>}
  </>
}
