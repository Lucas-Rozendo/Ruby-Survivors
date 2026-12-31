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
import { automaticStats, relicHealthBonus, relicSlot, secondarySlots, skillRank, skills, specialDamageScale } from '../game/skills'
import { equipmentItem, equipmentSlots, itemDetails, rarities, slotNames } from '../game/equipment'
import { EquipmentIcon } from './EquipmentIcon'
import { activeSkills } from '../game/activeSkills'
import { EquipmentRewards } from './EquipmentRewards'
import { specializations, specializationModifiers, specializationLevel } from '../game/specializations'
import { necromancerCombat } from '../game/necromancerRules'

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
  const acquired = (Object.entries(status.acquired) as [keyof Acquired, number][]).filter(([id]) => id !== 'orbit')
  const { classId, weapon, buffs } = status
  const spec = status.specialization ? specializations[status.specialization] : undefined
  const build = { ranks: status.upgradeRanks, skillRanks: status.skillRanks, actives:status.activeSlots ? {slots:status.activeSlots.map(slot => slot.id)} : undefined }
  const secondary = secondarySlots(build)
  const relic = relicSlot(build)
  const specialRank = status.skillRanks.specialAttunement + 1
  const { damage, range, attacksPerSecond, projectiles, extraHits, blast, regen, speed, crit, multiplier, reduction } = inventoryStats(status)
  const attrs = [
    ['Vida', `${status.health} / ${status.maxHealth} PV`],
    ['Dano normal', `${fmt(damage)} por acerto`],
    ['Regeneração', `${fmt(regen)} PV/s`],
    ['Movimento', `${fmt(speed)} px/s`],
    ['Crítico', `${percent(crit)} · ×${fmt(multiplier)}`],
    ['Alcance', `${fmt(range)} px`],
    ['Velocidade de ataque', fmt(attacksPerSecond) + (weapon.id === 'ray' ? ' pulsos/s' : ' ataques/s')],
  ]
  if (status.summonCount !== undefined) attrs.push(['Invocações ativas', `${status.summonCount} / ${status.summonLimit}`])
  if (weapon.id === 'staff') attrs.push(['Projéteis por disparo', fmt(projectiles)])
  if (weapon.id === 'bow') attrs.push(['Alvos por flecha', fmt(extraHits + 1)])
  if (reduction > 0) attrs.push(['Redução de dano', percent(reduction)])
  if (blast) attrs.push(['Raio da explosão', fmt(blast) + ' px'])
  return <>
    <div className="pause-summary">
      <ClassPortrait classId={classId} />
      <div><strong>{classes[classId].name} · Nível {status.level}</strong>
        <p>{weapons[weapon.id].name} · {weapon.tier ? `Evolução ${weapon.tier}` : 'Arma inicial'}</p>
        <p>{formatTime(status.seconds)} / {formatTime(rules.survival.duration)}</p></div>
      <WeaponIcon id={weapon.id} />
    </div>
    {spec ? <p><strong style={{ color: spec.color }}>{spec.name}</strong> · {spec.description}</p>
      : status.specialization === null && <p>{status.treeModifiers?'Núcleo principal não equipado. Selecione-o na árvore entre aventuras.':`Especialização disponível no nível ${specializationLevel}.`}</p>}
    {Object.entries(weapon.paths).some(([, rank]) => rank > 0) && <p>{Object.entries(weaponPaths)
      .filter(([id]) => weapon.paths[id as keyof typeof weapon.paths] > 0)
      .map(([id, path]) => `${path.name} ×${weapon.paths[id as keyof typeof weapon.paths]}`).join(' · ')}</p>}
    <h3>Habilidades equipadas</h3>
    <p>A arma marca por {fmt(rules.resonance.markTicks / rules.hz)} s. O losango rubi indica a marca. Quando uma secundária automática atinge esse inimigo, ela consome a marca se a reação estiver pronta.</p>
    {(status.specialization === 'pyroclast' || status.specialization === 'frostweaver') && <p>
      {spec?.special} também consome marcas para reagir quando a recarga elemental permite, sem devolver energia.
    </p>}
    {status.summonCount !== undefined && <p>O cetro ergue criaturas ao acertar (intervalo de {fmt(necromancerCombat.summonCooldown)} s). Elas duram {necromancerCombat.lifetime} s e retardam inimigos comuns. O especial renova as invocações e direciona o ataque por {necromancerCombat.commandSeconds} s.</p>}
    <ul className="pause-items skill-slots">
      {status.activeSlots?.map((slot,index) => <li key={slot.id}><UpgradeIcon id={activeSkills[slot.id].icon}/><div>
        <small>Ativa {index+1} · {index===0?'Q':'E'}</small><strong>{activeSkills[slot.id].name}</strong>
        <small>{activeSkills[slot.id].description} · {activeSkills[slot.id].cooldown}s de recarga</small>
      </div></li>)}
      {Array.from({ length: rules.skillSlots.secondary }, (_, index) => {
        const id = secondary[index]
        const rank = id ? skillRank(build, id) : 0
        const stats = id && id !== 'orbit' ? automaticStats(id, rank, classId, status.upgradeRanks.power) : null
        return <li key={`secondary-${index}`}>
          {id && <UpgradeIcon id={id} />}
          <div><small>Secundária {index + 1} · Automática</small>
            <strong>{id ? (id === 'orbit' ? upgrades.orbit.name : skills[id].name) + ` · Nível ${rank}` : 'Espaço vazio'}</strong>
            {id && <small>{id === 'orbit' ? 'Físico · Onda de impacto' : id === 'ashSeal'
              ? 'Fogo · Explosões em cadeia' : 'Gelo · Estilhaçamento'}</small>}
            <small>{id === 'orbit' ? `${rank} cristal(is) em órbita` : stats ? `${fmt(stats.damage)} de dano base · ${stats.range} px · ${fmt(stats.interval)} s` : 'Adquira ao subir de nível.'}</small>
          </div>
        </li>
      })}
      <li>{relic && <UpgradeIcon id={relic} />}<div><small>Relíquia · Passiva</small>
        <strong>{relic ? `${skills[relic].name} · Nível ${status.skillRanks[relic]}` : 'Espaço vazio'}</strong>
        <small>{relic === 'rubyHeart' ? `+${relicHealthBonus(classId) * status.skillRanks.rubyHeart} PV máximos` : relic === 'ironSigil'
          ? `+${fmt(status.skillRanks.ironSigil * skills.ironSigil.bonus * 100)} p.p. de redução de dano` : 'Adquira ao subir de nível.'}</small></div></li>
      <li><UpgradeIcon id="specialAttunement" /><div><small>Especial · Manual</small>
        <strong>{spec?.special ?? classes[classId].special} · Nível {specialRank}</strong>
        <small>{fmt(specialDamageScale(status.skillRanks) * (status.treeModifiers??specializationModifiers(status.specialization)).specialDamage * 100)}% do dano especial original · {rules.combat.specialCost} de energia</small></div></li>
    </ul>
    <h3>Atributos atuais</h3>
    <dl className="pause-stats">{attrs.map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {status.equipment && equipmentSlots.some(slot => status.equipment?.[slot]) && <>
      <h3>Equipamentos permanentes</h3>
      <ul className="pause-items equipment-pause">{equipmentSlots.map(slot => {
        const id = status.equipment?.[slot]
        if (!id) return null
        const item = equipmentItem(id)
        return <li key={slot} data-rarity={item.rarity}><span className="equipment-frame"><EquipmentIcon id={id} /></span>
          <div><small>{slotNames[slot]} · {rarities[item.rarity]}</small><strong>{item.name}</strong>
            <small>{itemDetails(id).join(' · ')}</small></div></li>
      })}</ul>
    </>}
    {status.loot !== undefined && <>
      <h3>Espólios da aventura</h3>
      <p>Itens coletados são recuperados no arsenal ao concluir a partida, mesmo em derrota.</p>
      <EquipmentRewards loot={status.loot} elites={status.eliteRewards} />
    </>}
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
