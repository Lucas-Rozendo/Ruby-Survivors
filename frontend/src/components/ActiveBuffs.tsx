import { crystalArt, rareCrystalSheet } from '../game/dropArt'
import { crystalRules, timedBuffs } from '../game/rareDrops'
import type { BuffTimers } from '../game/rareDrops'

const descriptions = {
  fury: '+' + crystalRules.fury.bonus * 100 + '% de dano',
  agility: '+' + crystalRules.agility.bonus * 100 + '% de movimento e velocidade de ataque',
  protection: '-' + crystalRules.protection.bonus * 100 + '% de dano recebido',
}

export function ActiveBuffs({ buffs, detailed = false }: { buffs: BuffTimers; detailed?: boolean }) {
  const active = timedBuffs.filter(id => buffs[id] > 0)
  if (!active.length) return detailed ? <p>Nenhum buff ativo.</p> : null
  return <ul className="buff-list" aria-label="Buffs ativos">
    {active.map(id => {
      const { tile, color, label } = crystalArt[id]
      return <li key={id}>
        <span className="buff-icon" aria-hidden="true" style={{
          backgroundImage: 'url(' + rareCrystalSheet + ')',
          backgroundPosition: (tile / 3 * 100) + '% 0',
        }} />
        <div>
          <div className="buff-label"><strong style={{ color }}>{label}</strong><span>{buffs[id]} s</span></div>
          {detailed && <small>{descriptions[id]}</small>}
          <progress aria-label={'Tempo restante de ' + label} value={buffs[id]} max={crystalRules[id].duration}
            style={{ color }} />
        </div>
      </li>
    })}
  </ul>
}
