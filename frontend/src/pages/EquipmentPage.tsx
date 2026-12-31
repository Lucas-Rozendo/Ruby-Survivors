import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ClassPortrait } from '../components/ClassPortrait'
import { UpgradeIcon } from '../components/UpgradeIcon'
import { EquipmentIcon } from '../components/EquipmentIcon'
import { classes } from '../game/classes'
import type { ClassId } from '../game/classes'
import { categoryNames, compareEquipment, equipmentIds, equipmentItem, equipmentSlots, fitsSlot, itemDetails,
  rarities, rarityOrder, slotCategory, slotNames } from '../game/equipment'
import type { EquipmentId, EquipmentSlot, ItemSlot, Rarity } from '../game/equipment'
import { readPlayerSave, setEquipment } from '../services/playerSave'

export function EquipmentPage({ classId, home, initialAll = false }: { classId: ClassId; home: () => void; initialAll?: boolean }) {
  const [active, setActive] = useState<EquipmentSlot>('weapon')
  const [category, setCategory] = useState<ItemSlot | 'all'>(initialAll ? 'all' : 'weapon')
  const [rarity, setRarity] = useState<Rarity | 'all'>('all')
  const [save, setSave] = useState(readPlayerSave)
  const [notice, setNotice] = useState('')
  const equipped = save.data.equipment[classId]
  const owned = new Map(save.data.inventory.map(i => [i.itemId, i.quantity]))
  const available = equipmentIds.filter(id => {
    const item = equipmentItem(id)
    return owned.has(id) && (category === 'all' || item.slot === category) && (rarity === 'all' || item.rarity === rarity)
  }).sort((a, b) => {
    const aa = equipmentItem(a), bb = equipmentItem(b)
    return rarityOrder.indexOf(bb.rarity) - rarityOrder.indexOf(aa.rarity) || aa.name.localeCompare(bb.name, 'pt-BR')
  })
  const blocked = save.state === 'future' || save.state === 'unavailable'
  function change(slot: EquipmentSlot, id: EquipmentId | null) {
    if (!setEquipment(classId, slot, id)) {
      setNotice('Não foi possível salvar a alteração. Confira o salvamento e o espaço selecionado.')
    } else {
      setNotice(id ? 'Equipado: ' + equipmentItem(id).name + '.' : 'Espaço liberado: ' + slotNames[slot] + '.')
    }
    setSave(readPlayerSave())
  }
  function focusAdjacent(event: KeyboardEvent<HTMLElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) || !(event.target instanceof HTMLButtonElement)) return
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
    const index = buttons.indexOf(event.target)
    if (index < 0 || !buttons.length) return
    event.preventDefault()
    const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1
    buttons[(index + direction + buttons.length) % buttons.length].focus()
  }
  function targetSlot(id: EquipmentId): EquipmentSlot {
    const type = equipmentItem(id).slot
    if (type !== 'ring') return type
    if (active === 'ring1' || active === 'ring2') return active
    return equipped.ring1 === id ? 'ring1' : equipped.ring2 === id ? 'ring2' : equipped.ring1 ? 'ring2' : 'ring1'
  }
  const signed = (value: number) => (value > 0 ? '+' : '') + value
  return <section className="screen equipment-screen" aria-labelledby="equipment-title"
    onKeyDown={event => { if (event.key === 'Escape' && !(event.target instanceof HTMLSelectElement)) { event.preventDefault(); home() } }}>
    <div className="screen-top"><h1 id="equipment-title">Arsenal</h1><button type="button" onClick={home}>Voltar ao menu</button></div>
    <div className="equipment-hero">
      <ClassPortrait classId={classId} />
      <div><h2>{classes[classId].name}</h2><p>{equipmentSlots.filter(slot => equipped[slot]).length} / {equipmentSlots.length} peças equipadas</p>
        <small>Seu arsenal permanece entre partidas de aventura. O competitivo não utiliza equipamentos persistentes.</small></div>
    </div>
    <div className="equipment-layout">
      <div className="equipment-loadout">
      <h2>Equipados</h2>
      <div className="equipment-slots" role="group" aria-label="Espaços de equipamento" onKeyDown={focusAdjacent}>
        {equipmentSlots.map(slot => {
          const id = equipped[slot]
          const item = id && equipmentItem(id)
          return <button type="button" key={slot} data-slot={slot} aria-pressed={slot === active} data-rarity={item ? item.rarity : undefined}
            onClick={() => { setActive(slot); setCategory(slotCategory(slot)); setRarity('all'); setNotice('') }}>
            <span className="equipment-frame">{id ? <EquipmentIcon id={id} /> : <span className="empty-equipment-mark"><UpgradeIcon id={slot === 'weapon' ? 'power' : slot === 'armor' ? 'armor' : slot === 'boots' ? 'boots' : slot === 'relic' ? 'ironSigil' : 'rubyHeart'} /></span>}</span>
            <span><small>{slotNames[slot]}</small><strong>{item ? item.name : 'Vazio'}</strong>{item && <small className="equipment-rarity">{rarities[item.rarity]}</small>}</span>
          </button>
        })}
      </div>
      </div>
      <div className="equipment-catalog">
        <h2>Mochila <small className="equipment-count">({equipmentIds.filter(id => owned.has(id)).length} tipos)</small></h2>
        <div className="equipment-filters">
          <label>Categoria<select value={category} onChange={event => {
            const next = event.target.value as typeof category
            setCategory(next); setNotice('')
            if (next === 'ring' && active !== 'ring1' && active !== 'ring2') setActive('ring1')
            else if (next !== 'all' && next !== 'ring') setActive(next)
          }}><option value="all">Todas</option>{Object.entries(categoryNames).map(([id, label]) =>
            <option value={id} key={id}>{label}</option>)}</select></label>
          <label>Raridade<select value={rarity} onChange={event => { setRarity(event.target.value as typeof rarity); setNotice('') }}>
            <option value="all">Todas</option>{rarityOrder.map(id => <option key={id} value={id}>{rarities[id]}</option>)}</select></label>
        </div>
        {category === 'ring' && <p>Comparando com {slotNames[active === 'ring2' ? 'ring2' : 'ring1']}. Selecione outro espaço para trocar o alvo.</p>}
        {available.length === 0 && <p>Nenhuma peça compatível no arsenal.</p>}
        <p className="equipment-notice" role="status">{notice}</p>
        <div className="equipment-list" onKeyDown={focusAdjacent}>
        {available.map(id => {
          const item = equipmentItem(id)
          const slot = targetSlot(id)
          const current = equipped[slot]
          const selected = current === id
          const otherSlot = equipmentSlots.find(key => key !== slot && equipped[key] === id)
          const compatible = fitsSlot(id, slot, classId)
          const comparison = compareEquipment(current, selected ? null : id)
          const effectChanges = !selected && current && equipmentItem(current).effect !== item.effect && equipmentItem(current).effect
          return <article className="equipment-card" key={id} data-rarity={item.rarity} data-equipped={selected}>
            <div className="equipment-card-heading"><span className="equipment-frame"><EquipmentIcon id={id} /></span>
              <div><small className="equipment-rarity">{rarities[item.rarity]} · {categoryNames[item.slot]}</small><h3>{item.name}</h3>
                <small>{selected && 'Equipado · '}Quantidade: {owned.get(id)}{item.classId ? ' · ' + classes[item.classId].name : ''}</small></div></div>
            <ul>{itemDetails(id).map(detail => <li key={detail}>{detail}</li>)}</ul>
            {compatible && !otherSlot && <div className="equipment-compare">
              <p>{selected ? 'Ao desequipar' : 'Comparar com'} <strong>{slotNames[slot]} · {current ? equipmentItem(current).name : 'Vazio'}</strong></p>
              {comparison.length > 0 && <table><thead><tr><th>Atributo</th><th>Atual</th><th>Depois</th><th>Δ</th></tr></thead>
                <tbody>{comparison.map(row => <tr key={row.key}><th scope="row">{row.label}</th><td>{row.before}{row.unit}</td>
                  <td>{row.after}{row.unit}</td><td data-delta={Math.sign(row.delta)}>{signed(row.delta)}{row.unit}</td></tr>)}</tbody></table>}
              {(effectChanges || (selected && item.effect)) && <p className="equipment-loss">Perde o efeito especial atual.</p>}
              {!selected && item.effect && <p className="equipment-gain">Ganha o efeito especial descrito acima.</p>}
            </div>}
            <button type="button" disabled={blocked || !compatible || (!!otherSlot && !selected)}
              aria-label={(selected ? 'Desequipar ' : 'Equipar ') + item.name + ' em ' + slotNames[slot]}
              onClick={() => change(slot, selected ? null : id)}>{!compatible ? 'Outra classe' : selected ? 'Desequipar' : otherSlot ? 'Equipado em ' + slotNames[otherSlot] : 'Equipar'}</button>
          </article>
        })}
        </div>
        {blocked && <p role="alert">O salvamento não está disponível para alterações.</p>}
      </div>
    </div>
  </section>
}
