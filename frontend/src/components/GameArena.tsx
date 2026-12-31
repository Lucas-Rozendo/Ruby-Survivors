import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { loadRareCrystalArt } from '../game/dropArt'
import { loadActors } from '../game/actorArt'
import { loadHeroes } from '../game/heroArt'
import { startArena } from '../game/arenaEngine'
import { graphicsLevels, graphicsNames, isGraphicsLevel } from '../game/graphicsArt'
import { readGraphicsSettings, saveGraphicsSettings } from '../services/storage'
import { bindControls } from '../game/controls'
import type { GameAudio } from '../game/audio'
import { isUpgrade, reserves, upgradeLimit, upgrades } from '../game/progression'
import type { MatchStatus } from '../game/matchStatus'
import { UpgradeIcon } from './UpgradeIcon'
import { formatWeaponConversion, WeaponIcon } from './WeaponIcon'
import { evolveWeapon, isWeapon, isWeaponPath, weaponConversion, weaponPaths, weapons } from '../game/weapons'
import { equippedStats } from '../game/combat'
import { isSpecialization, specializations, specializationModifiers } from '../game/specializations'
import { talentBonuses } from '../game/talents'
import { equipmentSnapshot } from '../game/equipment'
import { classes } from '../game/classes'
import { isSkill, skills } from '../game/skills'
import { activeSkills } from '../game/activeSkills'
import { comboGuide, comboNames } from '../game/combos'

import type { GameSetup } from '../game/session'

type Props = {
  manualPause: boolean
  game: GameSetup
  adventureLoot?: boolean
  specialization?: MatchStatus['specialization']
  player: string
  onStatus: (status: MatchStatus) => void
  offers: MatchStatus['offers']
  level: number
  weapon: MatchStatus['weapon']
  upgradeRanks: MatchStatus['upgradeRanks']
  choiceSeconds: number
  audio: GameAudio
  boss: MatchStatus['boss']
  specialReady: boolean
  dodgeCooldown: number
  activeSlots?: MatchStatus['activeSlots']
  primaryCooldown?: number
  specialCooldown?: number
}

export function GameArena({ game, player, onStatus, offers, level, weapon, upgradeRanks, choiceSeconds, audio, boss, specialReady, dodgeCooldown, activeSlots, primaryCooldown = 0, specialCooldown = 0, manualPause, adventureLoot = false, specialization }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const padRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLSpanElement>(null)
  const aimPadRef = useRef<HTMLDivElement>(null)
  const aimThumbRef = useRef<HTMLSpanElement>(null)
  const attackRef = useRef<HTMLButtonElement>(null)
  const specialRef = useRef<HTMLButtonElement>(null)
  const dodgeRef = useRef<HTMLButtonElement>(null)
  const activeOneRef = useRef<HTMLButtonElement>(null)
  const activeTwoRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const arenaRef = useRef<ReturnType<typeof startArena> | null>(null)
  const [failed, setFailed] = useState(false)
  const [paused, setPaused] = useState(false)
  const [shake, setShake] = useState(false)
  const shakeRef = useRef(false)
  const [quality,setQuality]=useState(readGraphicsSettings)
  const qualityRef=useRef(quality)
  const pauseRef = useRef(manualPause)
  const choosing = offers.length > 0
  const evolving = offers.some(({ id }) => isWeapon(id) || isWeaponPath(id))
  const specializing = offers.some(({ id }) => isSpecialization(id))

  useEffect(() => {
    const canvas = canvasRef.current
    const pad = padRef.current
    const thumb = thumbRef.current
    const aimPad = aimPadRef.current
    const aimThumb = aimThumbRef.current
    const attackButton = attackRef.current
    const specialButton = specialRef.current
    const dodgeButton = dodgeRef.current
    if (!canvas || !pad || !thumb || !aimPad || !aimThumb || !attackButton || !specialButton || !dodgeButton) return
    let active = true
    const enabled = () => !pauseRef.current && !document.hidden && document.hasFocus() && !dialogRef.current?.open
    const activeButtons = game.activeLoadout && activeOneRef.current && activeTwoRef.current ? [activeOneRef.current,activeTwoRef.current] as const : undefined
    const controls = bindControls({ canvas, pad, thumb, aimPad, aimThumb, attackButton, specialButton, dodgeButton, activeButtons }, enabled)
    canvas.focus({ preventScroll: true })
    Promise.all([loadActors(), loadRareCrystalArt(), loadHeroes()]).then(([actors, dropSheet, heroes]) => {
      if (!active) return
      arenaRef.current = startArena(canvas, actors, dropSheet, controls.readMovement, controls.readAttack, status => {
        if (status.offers.length) controls.clear()
        onStatus(status)
      }, game.seed, game.classId, game.replay, audio, value => {
        if (value) controls.clear()
        setPaused(value)
      }, () => shakeRef.current, game.equipment, adventureLoot, adventureLoot, game.mapId, game.activeLoadout,game.talents,game.weaponPlan,heroes,()=>qualityRef.current)
      arenaRef.current.setManualPause(pauseRef.current)
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => {
      active = false
      arenaRef.current?.dispose()
      arenaRef.current = null
      controls.dispose()
    }
  }, [audio, onStatus, game, adventureLoot])

  useLayoutEffect(() => {
    pauseRef.current = manualPause
    arenaRef.current?.setManualPause(manualPause)
    if (!manualPause && !choosing) canvasRef.current?.focus({ preventScroll: true })
  }, [manualPause, choosing])

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (choosing) {
      if (!dialog.open) dialog.showModal()
      dialog.querySelector<HTMLButtonElement>('.upgrade-grid button')?.focus()
    } else if (dialog.open) {
      dialog.close()
      canvasRef.current?.focus({ preventScroll: true })
    }
  }, [choosing, level])

  function navigateUpgrades(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const previous = ['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(event.code)
    const next = ['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(event.code)
    if (!previous && !next && event.key !== 'Enter') return
    event.preventDefault()
    if (event.repeat && event.key === 'Enter') return
    const cards = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.upgrade-grid button'))
    if (!cards.length) return
    const index = cards.findIndex(card => card === document.activeElement)
    if (event.key === 'Enter') cards[Math.max(0, index)].click()
    else {
      const target = index < 0 ? (previous ? cards.length - 1 : 0)
        : (index + cards.length + (previous ? -1 : 1)) % cards.length
      cards[target].focus()
    }
  }

  return (
    <>
      <div className="arena" onContextMenu={event => event.preventDefault()}>
        <canvas ref={canvasRef} tabIndex={0} aria-label={`Arena de ${classes[game.classId].name}`} aria-describedby="arena-controls" />
        {boss && <div className="boss-hud">
          <label htmlFor="boss-life">{boss.name} · {boss.health}/{boss.maxHealth}</label>
          <meter id="boss-life" min={0} max={boss.maxHealth} value={boss.health} />
          {boss.phase !== undefined && <span className="boss-phase">Fase {boss.phase}/3 · {boss.malachar?(boss.vulnerable?'Voto quebrado (+50% dano)':boss.channeling?'Invocação — interrompa!':boss.warded?'Vínculo — elimine os acólitos':'Voto protegido'):boss.varkh?(boss.vulnerable?'Placas abertas (+55% dano)':'Placas fechadas'):boss.tharok?(boss.vulnerable?'Âmago exposto (+50% dano)':'Âmago protegido'):boss.executioner?(boss.vulnerable?'Guarda aberta (+45% dano)':'Guarda fechada'):(boss.vulnerable ? 'Núcleo exposto (+55% dano)' : 'Núcleo protegido')}</span>}
        </div>}
        <span className="tag">{player.trim()}</span>
        <div ref={padRef} className="joystick" aria-hidden="true" hidden={choosing || failed}>
          <span ref={thumbRef} />
        </div>
        <div ref={aimPadRef} className="joystick aim-joystick" aria-hidden="true" hidden={choosing || failed}>
          <span ref={aimThumbRef} />
        </div>
        {!game.activeLoadout && <div className="attack-actions" hidden={choosing || failed}>
          <button ref={attackRef} type="button" aria-label="Atacar na última direção de mira">Atacar</button>
          <button ref={specialRef} type="button" disabled={!specialReady} className="special-action"
            aria-label={specialization ? specializations[specialization].special : classes[game.classId].special}>Especial</button>
          <button ref={dodgeRef} type="button" disabled={dodgeCooldown > 0 || manualPause || paused}
            className="dodge-action" aria-label="Esquivar">Esquiva{dodgeCooldown > 0 ? ` ${dodgeCooldown.toFixed(1)}s` : ''}</button>
        </div>}
      </div>
      {game.activeLoadout && <div className="active-bar" aria-label="Barra de habilidades" hidden={choosing || failed}>
        <button ref={attackRef} type="button" disabled={manualPause || paused} aria-label="Ataque principal"><WeaponIcon id={weapon.id}/><strong>Atacar</strong><small>M1{primaryCooldown>0?` · ${primaryCooldown.toFixed(1)}s`:''}</small></button>
        {game.activeLoadout.map((id,slot) => {
          const skill=activeSkills[id], cooldown=activeSlots?.[slot]?.cooldown ?? 0
          return <button ref={slot===0?activeOneRef:activeTwoRef} key={id} type="button" disabled={manualPause || paused}
            aria-label={`${skill.name}, ${cooldown>0?`${cooldown.toFixed(1)} segundos`:'pronta'}`} title={skill.description} className={cooldown>0?'active-recharging':''}>
            <UpgradeIcon id={skill.icon}/><strong>{skill.name}</strong><small>{slot===0?'Q':'E'} · {cooldown>0?`${cooldown.toFixed(1)}s`:'Pronta'}</small>
            <meter aria-label="Recarga" min={0} max={skill.cooldown} value={skill.cooldown-cooldown}/>
          </button>
        })}
        <button ref={specialRef} type="button" disabled={manualPause || paused} className={!specialReady||specialCooldown>0?'active-recharging':''}><UpgradeIcon id="energy"/><strong>Especial</strong><small>Espaço · {specialCooldown>0?`${specialCooldown.toFixed(1)}s`:specialReady?'Pronto':'Energia'}</small></button>
        <button ref={dodgeRef} type="button" disabled={manualPause || paused} className={dodgeCooldown>0?'active-recharging':''}><UpgradeIcon id="boots"/><strong>Esquiva</strong><small>Shift · {dodgeCooldown>0?`${dodgeCooldown.toFixed(1)}s`:'Pronta'}</small></button>
      </div>}
      <div className="arena-footer">
        <details className="combat-help">
          <summary>Controles<span className="hud-long"> e combo</span></summary>
          <div className="combat-help-panel">
            <p id="arena-controls" className="arena-controls">WASD ou setas para mover. Clique para atacar. {game.activeLoadout && 'Q/E para habilidades. '}Shift para esquivar. Espaço para o especial. No toque, use os joysticks e botões.</p>
      {game.activeLoadout && !choosing && !failed && <p className="arena-controls"><span><strong>{comboNames[game.classId]}</strong>: {comboGuide(game.classId,game.activeLoadout,weapon.id)}. Acertos no mesmo alvo, até 2,5 s por etapa.</span></p>}
          </div>
        </details>
        {failed ? <p role="alert">Não foi possível carregar a arena.</p> : paused ? <p role="status">Partida pausada. Volte à janela para continuar.</p> : null}
        {!failed && <button className="shake-toggle" type="button" aria-label="Tremor de câmera" aria-pressed={shake} onClick={() => {
          shakeRef.current = !shakeRef.current
          setShake(shakeRef.current)
        }}>Tremor<span className="hud-long"> de câmera</span></button>}
        {!failed && <label className="graphics-setting">Efeitos <select aria-label="Intensidade dos efeitos gráficos" value={quality} onChange={event=>{
          const next=event.target.value
          if(isGraphicsLevel(next)){qualityRef.current=next;setQuality(next);saveGraphicsSettings(next)}
        }}>{graphicsLevels.map(level=><option key={level} value={level}>{graphicsNames[level]}</option>)}</select></label>}
      </div>
      <dialog ref={dialogRef} className={evolving || specializing ? 'upgrade-modal weapon-modal' : 'upgrade-modal'} aria-labelledby="upgrade-title"
        aria-describedby="upgrade-help" onCancel={event => event.preventDefault()} onKeyDown={navigateUpgrades}>
        <span className="eyebrow">{game.weaponPlan!==undefined?`Melhoria ${level-1}/5`:`Nível ${level}`}</span>
        <h2 id="upgrade-title">{game.weaponPlan!==undefined?'Ímpeto da expedição':specializing ? 'Especialização de classe' : evolving ? 'Evolução de arma' : 'Escolha uma melhoria'}</h2>
        {specializing && <p>Escolha seu estilo de combate até o fim desta aventura.</p>}
        {evolving && <p>Equipada: <strong>{weapons[weapon.id].name}</strong>. A escolha vale até o fim da partida.</p>}
        <p id="upgrade-help">Use WASD ou setas e Enter, ou toque em um card.</p>
        <p className="choice-timer" aria-live="off">Escolha automática em <strong>{choiceSeconds}s</strong>.</p>
        <div className="upgrade-grid">
          {offers.map(({ id, rank }) => {
            if (isSpecialization(id)) {
              const data = specializations[id]
              return <button key={`${level}:${id}`} type="button"
                onClick={event => { if (event.detail <= 1) arenaRef.current?.choose(id, level) }}>
                <div className="upgrade-icon"><UpgradeIcon id={data.icon} /></div>
                <strong style={{ color: data.color }}>{data.name}</strong>
                <small className="skill-category">{data.role}</small>
                <small>{data.description}</small>
                <small className="upgrade-rank">{data.special}</small>
              </button>
            }
            if (isWeapon(id) || isWeaponPath(id)) {
              const next = evolveWeapon(weapon, id)
              const stats = equippedStats({ weapon: next, classId: game.classId, ranks: upgradeRanks,
                equipment: equipmentSnapshot(game.classId, game.equipment), specialization,
                treeModifiers:game.talents?specializationModifiers(game.talents.core,talentBonuses(game.classId,game.talents)):undefined })
              const option = isWeapon(id) ? weapons[id] : weaponPaths[id]
              const conversions = isWeapon(id) ? Object.entries(weapons[id].conversions)
                .flatMap(([key, conversion]) => {
                  const upgrade = key as keyof typeof upgrades
                  const rank = upgradeRanks[upgrade]
                  return rank ? [upgrades[upgrade].name + ' → ' + formatWeaponConversion(conversion, rank)] : []
                }) : []
              return (
                <button key={`${level}:${id}`} type="button"
                  onClick={event => { if (event.detail <= 1) arenaRef.current?.choose(id, level) }}>
                  <div className="upgrade-icon"><WeaponIcon id={next.id} /></div>
                  <strong>{option.name}</strong>
                  <small>{option.description}</small>
                  {conversions.length > 0 && <small>Conversões: {conversions.join(' · ')}</small>}
                  <small className="upgrade-rank">
                    Dano {Math.round(stats.damage)} · Alcance {Math.round(stats.range)} · {(1 / stats.interval).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}/s
                    {next.id === 'staff' && ` · ${stats.projectiles} proj.`}
                    {next.id === 'bow' && ` · ${stats.extraHits + 1} alvos/flecha`}
                  </small>
                </button>
              )
            }
            const upgrade = isUpgrade(id) ? upgrades[id] : isSkill(id) ? skills[id] : reserves[id]
            const conversion = isUpgrade(id) ? weaponConversion(weapon.id, id) : undefined
            const skill = isSkill(id) ? skills[id] : undefined
            const converted = (id === 'runicShard' || id === 'ashSeal') && game.activeLoadout?.includes(id)
            const slot = converted ? 'Aprimoramento ativo' : id === 'orbit' || skill?.slot === 'secondary' ? 'Secundária automática'
              : skill?.slot === 'relic' ? 'Relíquia passiva' : skill?.slot === 'special' ? 'Especial manual' : ''
            const displayedRank = rank + (skill?.slot === 'special' ? 1 : 0)
            const limit = isUpgrade(id) ? upgradeLimit(id, level) : skill ? skill.max + (skill.slot === 'special' ? 1 : 0) : 0
            return (
              <button key={`${level}:${id}`} type="button"
                onClick={event => { if (event.detail <= 1) arenaRef.current?.choose(id, level) }}>
                <div className="upgrade-icon"><UpgradeIcon id={id} /></div>
                <strong>{upgrade.name}</strong>
                {slot && <small className="skill-category">{slot}</small>}
                <small>{converted ? '+12% do dano base do ativo por rank.' : conversion ? formatWeaponConversion(conversion, 1) : upgrade.description}</small>
                <small className="upgrade-rank">{limit
                  ? `${slot && displayedRank === 0 && !converted ? 'Equipar' : `Nível ${displayedRank} → ${displayedRank + 1}`} · Limite ${limit}` : 'Recompensa cumulativa'}</small>
              </button>
            )
          })}
        </div>
      </dialog>
    </>
  )
}
