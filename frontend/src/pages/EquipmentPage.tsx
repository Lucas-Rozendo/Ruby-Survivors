import { useState } from 'react'
import { ClassPortrait } from '../components/ClassPortrait'
import { EquipmentIcon } from '../components/EquipmentIcon'
import { classes } from '../game/classes'
import type { ClassId } from '../game/classes'
import { equipmentIds, equipmentItem, equipmentSlots, fitsSlot, itemDetails, rarities, slotNames } from '../game/equipment'
import type { EquipmentId, EquipmentSlot } from '../game/equipment'
import { readPlayerSave, setEquipment } from '../services/playerSave'

export function EquipmentPage({ classId, home }: { classId: ClassId; home: () => void }) {
  const [active, setActive] = useState<EquipmentSlot>('weapon')
  const [save, setSave] = useState(readPlayerSave)
  const [notice, setNotice] = useState('')
  const equipped = save.data.equipment[classId]
  const available = equipmentIds.filter(id => fitsSlot(id, active, classId)
    && save.data.inventory.some(i => i.itemId === id && i.quantity > 0))
  const blocked = save.state === 'future' || save.state === 'unavailable'
  function change(id: EquipmentId | null) {
    if (!setEquipment(classId, active, id)) {
      setNotice('Não foi possível salvar a alteração. Confira o salvamento e o espaço selecionado.')
    } else {
      setNotice(id ? 'Equipado: ' + equipmentItem(id).name + '.' : 'Espaço liberado: ' + slotNames[active] + '.')
    }
    setSave(readPlayerSave())
  }
  return <section className="screen equipment-screen" aria-labelledby="equipment-title">
    <div className="screen-top"><h1 id="equipment-title">Arsenal</h1><button type="button" onClick={home}>Voltar ao menu</button></div>
    <div className="equipment-hero">
      <ClassPortrait classId={classId} />
      <div><h2>{classes[classId].name}</h2><p>{equipmentSlots.filter(slot => equipped[slot]).length} / {equipmentSlots.length} peças equipadas</p>
        <small>Seu arsenal permanece entre partidas de aventura. O competitivo não utiliza equipamentos persistentes.</small></div>
    </div>
    <div className="equipment-layout">
      <div className="equipment-slots" role="group" aria-label="Espaços de equipamento">
        {equipmentSlots.map(slot => {
          const id = equipped[slot]
          const item = id && equipmentItem(id)
          return <button type="button" key={slot} data-slot={slot} aria-pressed={slot === active} data-rarity={item ? item.rarity : undefined}
            onClick={() => { setActive(slot); setNotice('') }}>
            <span className="equipment-frame">{id ? <EquipmentIcon id={id} /> : <span className="empty-equipment-mark" aria-hidden="true">+</span>}</span>
            <span><small>{slotNames[slot]}</small><strong>{item ? item.name : 'Vazio'}</strong>{item && <small className="equipment-rarity">{rarities[item.rarity]}</small>}</span>
          </button>
        })}
      </div>
      <div className="equipment-catalog">
        <h2>{slotNames[active]}</h2>
        {available.length === 0 && <p>Nenhuma peça compatível no arsenal.</p>}
        {available.map(id => {
          const item = equipmentItem(id)
          const selected = equipped[active] === id
          const otherSlot = equipmentSlots.find(slot => slot !== active && equipped[slot] === id)
          return <article className="equipment-card" key={id} data-rarity={item.rarity}>
            <div className="equipment-card-heading"><span className="equipment-frame"><EquipmentIcon id={id} /></span>
              <div><small className="equipment-rarity">{rarities[item.rarity]}</small><h3>{item.name}</h3></div></div>
            <ul>{itemDetails(id).map(detail => <li key={detail}>{detail}</li>)}</ul>
            <button type="button" disabled={blocked || (!!otherSlot && !selected)}
              onClick={() => change(selected ? null : id)}>{selected ? 'Desequipar' : otherSlot ? 'Equipado em ' + slotNames[otherSlot] : 'Equipar'}</button>
          </article>
        })}
        {blocked && <p role="alert">O salvamento não está disponível para alterações.</p>}
        {notice && <p role="status">{notice}</p>}
      </div>
    </div>
  </section>
}
