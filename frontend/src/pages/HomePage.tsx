import type { Session } from '../game/session'
import { useRef } from 'react'
import { ArenaArt } from '../components/ArenaArt'
import { survivalConfig } from '../game/survival'
import { classes, isCompetitiveClassId, specialCost } from '../game/classes'
import type { ClassId } from '../game/classes'
import { ClassPortrait } from '../components/ClassPortrait'
import { getMap, mapIds } from '../game/maps'
import type { MapId } from '../game/maps'
import { specializations } from '../game/specializations'
import { activeSkills, selectActiveSlot } from '../game/activeSkills'
import type { ActiveLoadout, ActiveId } from '../game/activeSkills'
import { talentBranches, spentPoints, validTalentSnapshot, unlockedActives } from '../game/talents'
import type { TalentSnapshot,TalentBuild } from '../game/talents'
import { permanentWeaponLevels, weaponOffers, weapons, weaponPaths, isWeapon, plannedWeapon } from '../game/weapons'
import { comboGuide } from '../game/combos'
import type { WeaponChoice } from '../game/weapons'

type Props = {
  player: string
  setPlayer: (name: string) => void
  play: (mode: Session['mode']) => void
  offlineReady: boolean | null
  recover?: () => void
  ranking: () => void
  equipment: () => void
  classId: ClassId
  setClassId: (classId: ClassId) => void
  mapId: MapId
  setMapId: (id: MapId) => void
  activeKit: ActiveLoadout
  setActiveKit: (kit: ActiveLoadout) => void
  build: TalentSnapshot
  setBuild: (build: TalentBuild) => void
  permanentXp?:number
  weaponPlan?:readonly WeaponChoice[]
  setWeaponPlan?:(plan:readonly WeaponChoice[])=>void
  profileUnlocks?:readonly string[]
}

export function HomePage({ player, setPlayer, play, offlineReady, recover, ranking, equipment, classId, setClassId, mapId, setMapId, activeKit, setActiveKit,build,setBuild,permanentXp,weaponPlan,setWeaponPlan,profileUnlocks }: Props) {
  const guide = useRef<HTMLDialogElement>(null)
  const onlineClass = isCompetitiveClassId(classId)

  return (
    <>
      <section className="hero" aria-labelledby="title">
        <ArenaArt champions />
        <div className="hero-copy">
          <p className="eyebrow">A cripta rubra</p>
          <h1 id="title">Ruby <em>Survivors</em></h1>
          <p>Sobreviva à horda carmesim.</p>
        </div>
      </section>
      <form className="menu" onSubmit={(event) => {
        event.preventDefault()
        if (onlineClass && player.trim()) play('competitive')
      }}>
        <fieldset className="class-picker">
          <legend>Escolha a classe</legend>
          <div className="class-grid">
            {(Object.keys(classes) as ClassId[]).map(id => {
              const character = classes[id]
              return (
                <label className="class-option" key={id}>
                  <input type="radio" name="classId" value={id} checked={classId === id} onChange={() => setClassId(id)} />
                  <div className="class-card" data-class={id}>
                    <div className="class-card-heading">
                      <ClassPortrait classId={id} />
                      <div><strong>{character.name}</strong><small>{character.weapon}</small>{classId === id && <span className="class-selected">Selecionado</span>}</div>
                    </div>
                    <small>{character.health} HP · {character.damage} de dano · {id === 'knight' ? 'Corpo a corpo' : id === 'archer' ? 'Precisão a distância' : id === 'necromancer' ? 'Invocações e controle' : 'Longo alcance'}</small>
                    <p>{character.description}</p>
                    <p><strong>{character.special}</strong><small>{character.specialDescription}</small></p>
                    <small>Aventura · Ramos: {talentBranches[id].map(branch=>branch.name).join(' · ')}</small>
                    {!isCompetitiveClassId(id) && <small>Exclusivo da Aventura</small>}
                  </div>
                </label>
              )
            })}
          </div>
        </fieldset>
        <div className="expedition-setup">
        <section className="setup-panel" aria-labelledby="build-title">
        <h2 id="build-title">Preparar personagem</h2>
        <button type="button" className="arsenal-link" onClick={equipment}>Equipamentos</button>
        {permanentXp!==undefined&&<p>XP permanente: {permanentXp} / 2900 · Nível {build.level}</p>}
        {weaponPlan&&setWeaponPlan&&<details className="active-picker">
          <summary>Evolução permanente da arma (aventura)</summary>
          {permanentWeaponLevels.map((level,i)=><label key={level} className="field">Nível {level}
            <select value={weaponPlan[i]??''} disabled={build.level<level||i>weaponPlan.length}
              onChange={event=>setWeaponPlan([...weaponPlan.slice(0,i),...(event.target.value?[event.target.value as WeaponChoice,...weaponPlan.slice(i+1)]:[])])}>
              <option value="">Sem evolução</option>
              {weaponOffers(classId,level)?.map(id=><option key={id} value={id}>{isWeapon(id)?weapons[id].name:weaponPaths[id].name}</option>)}
            </select></label>)}
        </details>}
        <details className="active-picker">
          <summary>Árvore de habilidades · Nível {build.level} · {build.level-1-spentPoints(classId,build)} pontos livres</summary>
          <p>Escolha um ramo; núcleo principal no nível 5, segundo ramo no nível 15. Redistribuição gratuita entre aventuras.</p>
          {talentBranches[classId].map(branch=><fieldset key={branch.core}>
            <legend>{branch.name}</legend>
            {branch.nodes.map(node=>{
              const acquired=build.nodes.includes(node.id)
              const next={...build,nodes:[...build.nodes,node.id]}
              return <div key={node.id} className="field"><strong>{node.name} · {node.cost} ponto(s)</strong><small>{node.description}{node.requires?' · Requer '+branch.nodes.find(n=>n.id===node.requires)?.name:''}</small>
                <button type="button" disabled={acquired||!validTalentSnapshot(classId,next)} onClick={()=>setBuild(next)}>{acquired?'Desbloqueado':'Investir'}</button></div>
            })}
            <button type="button" disabled={build.core===branch.core||!validTalentSnapshot(classId,{...build,core:branch.core})} onClick={()=>setBuild({...build,core:branch.core})}>{build.core===branch.core?'Núcleo escolhido':`Núcleo: ${specializations[branch.core].name}`}</button>
            <small>{specializations[branch.core].description}</small>
          </fieldset>)}
          <button type="button" disabled={!build.nodes.length} onClick={()=>setBuild({nodes:[],core:null})}>Redistribuir todos os pontos</button>
        </details>
        <fieldset className="active-picker">
          <legend>Habilidades da aventura</legend>
          {([0,1] as const).map(slot => <label className="field" key={slot}>
            {slot === 0 ? 'Q — habilidade 1' : 'E — habilidade 2'}
            <select value={activeKit[slot]} onChange={event => {
              setActiveKit(selectActiveSlot(activeKit,slot,event.currentTarget.value as ActiveId))
            }}>
              {unlockedActives(classId,build).map(id => <option key={id} value={id}>{activeSkills[id].name} ({activeSkills[id].cooldown}s){id===activeKit[1-slot]?' — trocar de slot':''}</option>)}
            </select>
            <small>{activeSkills[activeKit[slot]].description}</small>
          </label>)}
          <small>Combo: {comboGuide(classId,activeKit,plannedWeapon(classId,weaponPlan??[]).id)}</small>
        </fieldset>
        </section>
        <section className="setup-panel" aria-labelledby="expedition-title">
        <h2 id="expedition-title">Expedição</h2>
        <label className="field">
          Mapa da aventura
          <select className="map-select" value={mapId} onChange={event => setMapId(event.currentTarget.value as MapId)}>
            {mapIds.map(id => <option key={id} value={id}>{getMap(id).name}{profileUnlocks?.includes(`region:${id}:mastered`)?' ✓ explorado':''}</option>)}
          </select>
          <small className="map-description">{getMap(mapId).description}</small>
          {profileUnlocks&&mapId!=='classic'&&mapId!=='ruinedCloister'&&<small>Complete os objetivos da região para desbloquear uma recompensa compartilhada entre personagens.</small>}
        </label>
        <button className="primary" type="button" onClick={() => play('adventure')}>Jogar aventura offline</button>
        <p className="arena-controls">Partida local, sem ranking e sem necessidade de informar um nome.
          {offlineReady ? ' Jogo preparado para abrir sem conexão neste navegador.'
            : offlineReady === null ? ' A abertura sem conexão requer o build de produção com cache habilitado.'
            : ' Para abrir sem conexão, carregue o jogo primeiro e aguarde a preparação dos arquivos.'}</p>
        <div className="competitive-setup">
        <h3>Competitivo</h3>
        <label className="field">
          Nome do sobrevivente (competitivo)
          <input required={onlineClass} disabled={!onlineClass} maxLength={24} pattern={'.*\\S.*'} value={player}
            onChange={(event) => setPlayer(event.target.value)} placeholder="Digite seu nome" />
        </label>
        <button type="submit" disabled={!onlineClass}>Jogar competitivo online</button>
        <p className="arena-controls">O competitivo usa sempre a arena clássica.</p>
        {!onlineClass && <p className="arena-controls">{classes[classId].name} é exclusivo da Aventura. Para disputar o ranking, selecione Mago ou Cavaleiro.</p>}
        {recover && <button type="button" onClick={recover}>Recuperar partida competitiva</button>}
        </div>
        <div className="actions">
          <button type="button" onClick={ranking}>Ranking</button>
          <button type="button" onClick={() => guide.current?.showModal()}>Como jogar</button>
        </div>
        </section>
        </div>
      </form>
      <dialog ref={guide} aria-labelledby="guide-title">
        <h2 id="guide-title">Como jogar</h2>
        <p>Use WASD ou as setas no teclado, ou arraste o joystick na tela.</p>
        <p>Pressione Shift ou toque em Esquiva para escapar na direção do movimento. Parado, segue a mira. Aguarde a recarga.</p>
        <p>No computador, mire com o mouse e segure o botão esquerdo para atacar. No celular, use o joystick direito para mirar e atacar, ou toque em Atacar para usar a última mira.</p>
        <p>Abates comuns carregam 1 de {specialCost} pontos de energia. Elites e chefões carregam mais. Com a barra cheia, pressione Espaço ou toque em Especial. Abates do próprio especial não devolvem carga.</p>
        <p>O Necromante ergue criaturas aliadas temporárias ao acertar com o cetro. Use o Especial para renovar as invocações e ordenar um ataque à região da mira.</p>
        <p>Aproxime-se dos cristais para ganhar XP e escolher melhorias.</p>
        <p>Na aventura, aproxime-se dos ícones de equipamentos para recolhê-los. Elites sempre entregam uma recompensa rara ou superior. Os espólios são guardados ao concluir a partida, mesmo em derrota.</p>
        <p>Evite o contato com os inimigos e sobreviva por até {survivalConfig.duration / 60} minutos.</p>
        <form method="dialog"><button className="primary">Voltar</button></form>
      </dialog>
    </>
  )
}
