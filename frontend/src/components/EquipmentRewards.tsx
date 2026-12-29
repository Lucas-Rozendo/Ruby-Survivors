import { equipmentItem, rarities } from '../game/equipment'
import type { EquipmentReward } from '../game/equipmentLoot'
import { EquipmentIcon } from './EquipmentIcon'

export function EquipmentRewards({ loot, elites = 0 }: { loot: readonly EquipmentReward[]; elites?: number }) {
  if (!loot.length) return <p>Nenhum equipamento coletado.</p>
  return <>
    {elites > 0 && <p>{elites} recompensa(s) garantida(s) de elites.</p>}
    <ul className="equipment-rewards">{loot.map(({ itemId, quantity }) => {
      const item = equipmentItem(itemId)
      return <li key={itemId} data-rarity={item.rarity}><span className="equipment-frame"><EquipmentIcon id={itemId} /></span>
        <span><strong>{item.name} ×{quantity}</strong><small className="equipment-rarity">{rarities[item.rarity]}</small></span></li>
    })}</ul>
  </>
}
