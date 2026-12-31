import { drawMark, drawReaction } from './resonanceArt'
import { crystalArt } from './dropArt'
import { drawEquipmentIcon } from './equipmentArt'
import { equipmentItem } from './equipment'
import { aimAngle } from './aim'
import rules from './rules.json'
import { paintClassicArena, drawSceneryLights, sceneryLights } from './sceneryArt'
import { createGraphicsPass, defaultGraphics, effectInk, graphicsBudget } from './graphicsArt'
import type { GraphicsLevel } from './graphicsArt'
import { paintTileMap } from './mapArt'
import { paintCemetery, drawCemeteryEvents } from './cemeteryArt'
import { paintForest, drawForestEvents } from './forestArt'
import { paintMine, drawMineEvents } from './mineArt'
import { paintCatacombs, drawCatacombEvents } from './catacombArt'
import { drawTacticalActor, drawTacticalBadge, drawTacticalWarning } from './tacticalArt'
import { getMap } from './maps'
import type { MapId } from './maps'
import { drawActor, enemyArtSize } from './actorArt'
import { drawHero, heroDirection, heroPose, heroDeathSeconds } from './heroArt'
import type { HeroMotion } from './heroArt'
import { dodgeRule } from './dodge'
import { equippedStats } from './combat'
import { orbitPositions } from './abilities'
import { weaponGrip, weaponTip } from './weapons'
import { drawArrow, drawEnergyLine, drawWeapon } from './weaponArt'
import { archerCombat } from './archerRules'
import { necromancerCombat } from './necromancerRules'
import { drawStormSeal, drawStormShard, drawWhirlwind } from './specialArt'
import { specializations, specializationModifiers } from './specializations'
import type { SpecializationId } from './specializations'
import { golemImpactDuration } from './golem'
import type { GolemAttack } from './golem'
import { drawBoulder, drawGolemImpact, drawGolemWarning, drawThrownBoulder } from './golemArt'
import { drawObsidianGolem, drawObsidianFrame, drawObsidianWave } from './obsidianGolemArt'
import { drawExecutioner, drawExecutionerFrame, drawExecutionerPattern } from './executionerArt'
import { drawTharok, drawTharokFrame, drawTharokPattern } from './tharokArt'
import { drawVarkh, drawVarkhFrame, drawVarkhPattern } from './varkhArt'
import { drawMalachar, drawMalacharFrame, drawMalacharPattern, drawMalacharWard } from './malacharArt'
import { encounterRules } from './golemEncounter'
import { drawCamera } from './camera'
import { agilityScale, buffActive } from './rareDrops'
import { enemiesConfig, isBoss } from './survival'
import type { Match } from './match'
import type { Vector } from './movement'

type ReadView<T> = { readonly [K in keyof T]: ReadView<T[K]> }
type Scene = ReadView<Pick<Match, 'position' | 'combat' | 'survival'>>
type Animation = Readonly<{
  previous: Vector; facing: number; aim: number; walking: boolean; animationTime: number
  specialAngle: number
  movementAngle?: number; hurtAge?: number; activeAge?: number; activeAngle?: number; deathAge?: number
  poseTime?: number; trailTick?: number; trail?: readonly { x: number; y: number; tick: number; facing: number }[]
}>

const step = 1 / rules.hz
// Different pixel silhouettes keep the ground badge identifiable without hue.
const specBadges: Record<SpecializationId, readonly string[]> = {
  pyroclast: ['00100', '01110', '11011', '01110'],
  frostweaver: ['00100', '11111', '01110', '00100'],
  arcanist: ['00100', '01010', '10001', '01110'],
  sentinel: ['11111', '10001', '01110', '00100'],
  breaker: ['11111', '01110', '00100', '00100'],
  crimsonstep: ['01010', '10101', '01010', '10101'],
  amberEye: ['01110', '10101', '10101', '01110'],
  veilpiercer: ['11100', '00111', '11100', '00111'],
  duskScout: ['10001', '01010', '00100', '01010'],
  bonewarden: ['10101','11111','00100','01110'],
  soulreaper: ['00100','01110','11111','01010'],
  gravebinder: ['10001','10101','11111','00100'],
}
const sparks = Array.from({ length: 12 }, (_, i) => {
  const angle = Math.PI / 9 + i * Math.PI / 6
  return [Math.cos(angle), Math.sin(angle)]
})
const terrainArt = new Map<MapId, HTMLCanvasElement>()

export function createArenaRenderer(canvas: HTMLCanvasElement, actors: HTMLImageElement, dropSheet: HTMLImageElement,
  mapId: MapId = 'classic', heroes?: HTMLImageElement) {
  const map = getMap(mapId)
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Canvas 2D indisponível')
  let terrainBackground = terrainArt.get(mapId)
  if (!terrainBackground) {
    terrainBackground = document.createElement('canvas')
    terrainBackground.width = map.width / 2
    terrainBackground.height = map.height / 2
    const terrain = terrainBackground.getContext('2d')
    if (!terrain) throw new Error('Canvas 2D indisponível')
    if (mapId === 'classic') paintClassicArena(terrain,map)
    else if (mapId === 'condemnedCemetery') paintCemetery(terrain,map)
    else if (mapId === 'cursedForest') paintForest(terrain,map)
    else if (mapId === 'abyssalMines') paintMine(terrain,map)
    else if (mapId === 'crimsonCatacombs') paintCatacombs(terrain,map)
    else paintTileMap(terrain, map)
    terrainArt.set(mapId, terrainBackground)
  }
  const background = terrainBackground
  const ctx = context
  const graphics = createGraphicsPass(ctx)

  function resize() {
    const { width: cssWidth, height: cssHeight } = canvas.getBoundingClientRect()
    if (!cssWidth || !cssHeight) return
    const scale = Math.min(map.camera.viewHeight / cssHeight, map.camera.viewWidth / cssWidth)
    const nextWidth = Math.max(1, Math.round(cssWidth * scale))
    const nextHeight = Math.max(1, Math.round(cssHeight * scale))
    if (canvas.width !== nextWidth) canvas.width = nextWidth
    if (canvas.height !== nextHeight) canvas.height = nextHeight
    ctx.imageSmoothingEnabled = false
    return true
  }

  function render(scene: Scene, animation: Animation, blend: number, shake: boolean, quality: GraphicsLevel = defaultGraphics) {
    const { position, combat, survival } = scene
    const { classId } = combat
    const { id: weapon } = combat.weapon
    const spec = combat.specialization ? specializations[combat.specialization] : undefined
    const knight = classId === 'knight'
    const { previous, facing, aim, walking, animationTime, specialAngle } = animation
    const x = Math.round(previous.x + (position.x - previous.x) * blend)
    const y = Math.round(previous.y + (position.y - previous.y) * blend)
    const { width: viewWidth, height: viewHeight } = canvas
    const specialAge = survival.elapsed - combat.lastSpecialAt
    const feedback = combat.weapon.id === 'bow' ? archerCombat.feedback : combat.weapon.id === 'shadowStaff' ? necromancerCombat.feedback : rules.combat.feedback[combat.weapon.id]
    const strong = animation.poseTime !== undefined && survival.elapsed - combat.lastStrongImpactAt < .10
    const { cameraX, cameraY, offset } = drawCamera(x, y, viewWidth, viewHeight, specialAge, shake,
      survival.elapsed - (strong ? combat.lastStrongImpactAt : combat.lastImpactAt), strong ? 3 : Math.min(3, feedback.recoil * .45), map)
    const visible = (px: number, py: number, margin: number) => px >= cameraX - margin
      && px <= cameraX + viewWidth + margin && py >= cameraY - margin && py <= cameraY + viewHeight + margin
    const density = survival.enemies.length
    const budget = graphicsBudget(quality,density)
    const crowded = density >= 96
    graphics.start(quality,density,cameraX,cameraY,viewWidth,viewHeight,survival.elapsed,mapId)
    ctx.drawImage(background, cameraX / 2, cameraY / 2, viewWidth / 2, viewHeight / 2,
      0, 0, viewWidth, viewHeight)
    // Environment and cast shadows sit entirely below regional and enemy telegraphs.
    graphics.fog()
    for(const enemy of survival.enemies){
      const size=enemy.malachar?114:enemy.varkh?116:enemy.tharok?112:enemy.executioner?106:enemy.golemEncounter?108:enemyArtSize(enemy.kind)
      if(visible(enemy.x,enemy.y,size))graphics.shadow(Math.round(enemy.x-cameraX),Math.round(enemy.y-cameraY),size)
    }
    for(const unit of combat.necromancy?.summons??[])if(visible(unit.x,unit.y,42))
      graphics.shadow(Math.round(unit.x-cameraX),Math.round(unit.y-cameraY),36)
    graphics.shadow(x-cameraX,y-cameraY,52)
    if(quality!=='low'){
      for(const lamp of sceneryLights(background))graphics.light('amber',lamp.x,lamp.y+8,55,.55+.05*Math.sin(survival.elapsed*6+lamp.phase),true)
      const confirmed=combat.lastCast
      const castAge=confirmed?survival.elapsed-confirmed.at:Infinity
      const ink=classId==='necromancer'?'shadow':classId==='archer'?'amber':knight?'steel':'ruby'
      const castAngle=confirmed?aimAngle(confirmed.aim):aimAngle(aim),dx=Math.cos(castAngle),dy=Math.sin(castAngle)
      if(confirmed&&confirmed.weapon===weapon&&castAge>=0&&castAge<.18){
        const reach=weaponGrip.forward+weaponTip[weapon]
        graphics.light(ink,x+dx*reach,y-weaponGrip.height+dy*reach,65,.63*(1-castAge/.18))
        if(weapon==='ray'&&castAge<.12)for(const distance of [64,118])
          graphics.light('arcane',x+dx*distance,y-weaponGrip.height+dy*distance,44,.44*(1-castAge/.12))
      }
      if(specialAge>=0&&specialAge<.25)graphics.light(ink,x,y,100,.58*(1-specialAge/.25))
      // Prioritize confirmed large/critical effects over ordinary hit lights.
      for(const fx of combat.effects)if(fx.radius!==undefined||fx.critical||fx.major){
        const age=1-fx.life/fx.duration
        if(age>=0&&age<.8)graphics.light(effectInk(fx),fx.x,fx.y,Math.max(38,(fx.radius??40)*.7),.58*(1-age))
        graphics.particles(fx)
      }
      for(const shot of combat.shots){
        if(shot.arrow&&!shot.burst)continue
        const launch=Math.max(0,1-(shot.flight??0)/.18)
        const sx=shot.x+(shot.muzzle?.x??0)*launch,sy=shot.y+(shot.muzzle?.y??0)*launch
        const shotInk=shot.blast||shot.stormSpecialization==='pyroclast'?'fire':shot.stormSpecialization==='frostweaver'?'ice':shot.burst?'arcane':ink
        graphics.light(shotInk,sx,sy,shot.blast?45:31,shot.blast ? .57 : .44)
      }
      for(const shot of survival.hostileShots)graphics.light('arcane',shot.x,shot.y,30,.44)
      for(const fx of combat.effects)if(fx.radius===undefined&&!fx.critical&&!fx.major){
        const age=1-fx.life/fx.duration
        if(!crowded&&fx.kind==='hit'&&age>=0&&age<.26)graphics.light(effectInk(fx),fx.x,fx.y,29,.4*(1-age))
        graphics.particles(fx)
      }
    }
    // Area spell visuals sit on the floor; directional weapons retain a foreground silhouette.
    function groundEffect(fx:Scene['combat']['effects'][number]){
      return fx.radius!==undefined&&fx.kind!=='slash'&&fx.kind!=='thrust'&&fx.kind!=='runicShard'&&fx.kind!=='volley'
    }
    function drawRadiusEffect(fx:Scene['combat']['effects'][number]){
      if(fx.radius===undefined||!visible(fx.x,fx.y,fx.radius+8))return
      const progress=1-fx.life/fx.duration
      ctx.globalAlpha=1-progress
      if(groundEffect(fx)&&(crowded||combat.effects.length>=36)&&!fx.major&&!fx.critical){
        // Same center, expanding extent and elemental shape, without multiple opaque rings.
        const px=fx.x-cameraX,py=fx.y-cameraY
        const resonance=fx.kind==='fire'||fx.kind==='ice'||fx.kind==='physical'
        const r=resonance?fx.radius*(1-(1-progress)**4):fx.kind==='combo'?9+fx.radius*progress:
          fx.kind==='whirlwind'?fx.radius:fx.radius*(.4+.6*progress)
        const ink=effectInk(fx)
        ctx.globalAlpha=Math.min(.56,1-progress)
        ctx.strokeStyle=ink==='ice'?'#a7e4f8':ink==='fire'?'#ffb976':ink==='shadow'?'#a9d5b2':
          ink==='arcane'?'#c4a1e3':ink==='amber'?'#ffdc98':'#c7cad8'
        ctx.lineWidth=1.5;ctx.beginPath()
        if(ink==='ice'){
          for(let i=0;i<4;i++){const a=i*Math.PI/2,dx=Math.cos(a),dy=Math.sin(a)
            ctx.moveTo(px+dx*r-dy*3,py+dy*r+dx*3);ctx.lineTo(px+dx*(r+5),py+dy*(r+5));ctx.lineTo(px+dx*r+dy*3,py+dy*r-dx*3)}
        }else ctx.arc(px,py,r,0,Math.PI*2)
        ctx.stroke();return
      }
      const px = fx.x - cameraX, py = fx.y - cameraY
      if (fx.kind === 'combo') {
        const radius = 9 + fx.radius * progress
        ctx.strokeStyle = '#ffd38a'; ctx.lineWidth = 3 - progress * 2
        ctx.beginPath(); ctx.arc(px, py, radius, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = '#fff2cb'; ctx.beginPath()
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3, dx = Math.cos(angle), dy = Math.sin(angle)
          ctx.moveTo(px + dx * radius * .7, py + dy * radius * .7)
          ctx.lineTo(px + dx * (radius + 9), py + dy * (radius + 9))
        }
        ctx.stroke(); return
      }
      if (fx.kind === 'fire' || fx.kind === 'ice' || fx.kind === 'physical') {
        drawReaction(ctx, fx.kind, px, py, fx.radius, progress, budget.fill)
        return
      }
      if (fx.kind === 'runicShard') {
        const dx = Math.cos(fx.angle ?? 0), dy = Math.sin(fx.angle ?? 0)
        const tx = px + dx * fx.radius, ty = py + dy * fx.radius
        ctx.strokeStyle = fx.activeElement === 'ice' ? '#94daef' : fx.activeElement === 'physical' ? '#f4ae89' : '#bd85ff'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(px, py - 10)
        ctx.lineTo(tx, ty - 8)
        ctx.stroke()
        crystal(tx + cameraX, ty + cameraY - 8, 5, '#e2c4ff')
        return
      }
      if(fx.kind==='slash'&&fx.activeElement){
        // Active arcs originate at the player, not the equipped weapon's blade.
        const angle=fx.angle??0,half=(fx.arc??0)/2
        ctx.strokeStyle=fx.activeElement==='fire'?'#ffbc73':'#eee3d2'
        ctx.lineWidth=3
        ctx.beginPath();ctx.arc(px,py,fx.radius,angle-half,angle+half);ctx.stroke()
        ctx.lineWidth=1
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(angle-half)*fx.radius,py+Math.sin(angle-half)*fx.radius)
        ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(angle+half)*fx.radius,py+Math.sin(angle+half)*fx.radius);ctx.stroke()
        return
      }
      if (fx.kind === 'ashSeal') {
        const radius = fx.radius * (.4 + .6 * progress)
        ctx.strokeStyle = '#dfa56b'
        ctx.lineWidth = 2
        ctx.beginPath()
        for (let i = 0; i <= 8; i++) {
          const a = Math.PI * i / 4
          const x = px + Math.cos(a) * radius, y = py + Math.sin(a) * radius
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
        }
        ctx.stroke()
        ctx.fillStyle = '#efb87c'
        for (const [dx, dy] of sparks) ctx.fillRect(px + dx * radius, py + dy * radius, 3, 2)
        return
      }
      if (fx.kind === 'whirlwind') {
        drawWhirlwind(ctx, px, py, fx.radius, fx.angle ?? 0, fx.pulse ?? 0, progress, spec?.color, budget.fill)
        return
      }
      if (fx.kind === 'storm') {
        drawStormSeal(ctx, px, py, fx.radius, progress, spec?.color)
        return
      }
      if (fx.kind === 'shadowCommand') {
        const r = fx.radius * (.35+.65*progress)
        ctx.strokeStyle = '#d1b2eb'; ctx.lineWidth = 2
        ctx.beginPath(); ctx.arc(px,py,r,0,Math.PI*2); ctx.stroke()
        ctx.fillStyle = '#a5d9ad'
        for (const [dx,dy] of sparks) ctx.fillRect(px+dx*r,py+dy*r,3,4)
        return
      }
      if (fx.kind === 'volley') {
        const a = fx.angle ?? 0, spread = fx.arc ?? 0, r = fx.radius * (.3 + .7 * progress)
        ctx.strokeStyle = spec?.color ?? '#a8d5b3'
        ctx.lineWidth = 2
        ctx.beginPath(); ctx.arc(px, py, r, a - spread / 2, a + spread / 2); ctx.stroke()
        return
      }
      if (fx.kind === 'thrust' && fx.angle !== undefined) {
        const reach = weaponTip.spear + 13 * (1 - progress)
        drawEnergyLine(ctx, px + (Math.cos(fx.angle) < 0 ? -1 : 1) * weaponGrip.forward + Math.cos(fx.angle) * reach,
          py - weaponGrip.height + Math.sin(fx.angle) * reach, fx.angle, Math.max(8, fx.radius - reach), 7, progress, false)
        return
      }
      if (fx.kind === 'explosion') {
        const radius = fx.radius * (.42 + progress * .58)
        ctx.fillStyle = '#cf3a476e'
        ctx.strokeStyle = '#ffc380'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(px, py, radius, 0, Math.PI * 2)
        ctx.globalAlpha = (1-progress)*budget.fill
        ctx.fill();ctx.globalAlpha = 1-progress
        ctx.stroke()
        ctx.fillStyle = '#fff1b9'
        for (const [dx, dy] of sparks) ctx.fillRect(px + dx * radius, py + dy * radius, 3, 2)
        return
      }
      const slash = fx.kind === 'slash'
      const radius = slash ? weaponTip[weapon] + (fx.radius - weaponTip[weapon]) * Math.min(1, .55 + progress) : fx.radius
      const arc = fx.arc ?? 0
      const start = fx.angle === undefined ? 0 : fx.angle - arc / 2
      const from = slash ? start + arc * Math.max(0, progress - .52) : start
      const to = slash ? start + arc * Math.min(1, progress + .22)
        : fx.angle === undefined ? Math.PI * 2 : fx.angle + arc / 2
      ctx.strokeStyle = '#ffd9ac'
      ctx.fillStyle = '#c14c63bf'
      ctx.lineWidth = 2
      ctx.beginPath()
      const bladeX = slash ? px + (Math.cos(fx.angle ?? 0) < 0 ? -1 : 1) * weaponGrip.forward : px
      const bladeY = slash ? py - weaponGrip.height : py
      ctx.arc(bladeX, bladeY, radius, from, to)
      if (slash) {
        ctx.arc(bladeX, bladeY, weaponTip[weapon] + (radius - weaponTip[weapon]) * progress, to, from, true)
        ctx.closePath()
        ctx.globalAlpha = (1-progress)*budget.fill
        ctx.fill();ctx.globalAlpha = 1-progress
      }
      ctx.stroke()
      ctx.strokeStyle = '#fff3da'
      ctx.beginPath()
      ctx.arc(bladeX, bladeY, radius * .94, from + (to - from) * .09, to - (to - from) * .1)
      ctx.stroke()
      return
    }
    for(const fx of combat.effects)if(groundEffect(fx))drawRadiusEffect(fx)
    ctx.globalAlpha=1
    drawSceneryLights(ctx,background,survival.elapsed,cameraX,cameraY)
    if(survival.exploration)drawCemeteryEvents(ctx,map,survival.exploration,cameraX,cameraY)
    if(survival.forest)drawForestEvents(ctx,map,survival.forest,survival.elapsed,cameraX,cameraY)
    if(survival.mine)drawMineEvents(ctx,map,survival.mine,survival.elapsed,cameraX,cameraY)
    if(survival.catacomb)drawCatacombEvents(ctx,map,survival.catacomb,survival.elapsed,cameraX,cameraY)

    function crystal(worldX: number, worldY: number, size: number, color: string) {
      if (!visible(worldX, worldY, size)) return
      const px = Math.round(worldX - cameraX)
      const py = Math.round(worldY - cameraY)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(px, py - size)
      ctx.lineTo(px + size * 0.7, py)
      ctx.lineTo(px, py + size)
      ctx.lineTo(px - size * 0.7, py)
      ctx.fill()
      ctx.fillStyle = '#ffedd4'
      ctx.beginPath()
      ctx.moveTo(px, py - size + 1)
      ctx.lineTo(px, py + size * .65)
      ctx.lineTo(px - size * .51, py - 1)
      ctx.fill()
    }

    for (const drop of combat.crystals) crystal(drop.x, drop.y, 4 + drop.xp, '#f5ac55')
    for (const drop of combat.healthDrops) {
      if (!visible(drop.x, drop.y, 10)) continue
      const px = Math.round(drop.x - cameraX), py = Math.round(drop.y - cameraY)
      ctx.fillStyle = '#250e20'
      ctx.fillRect(px - 6, py - 5, 12, 11)
      ctx.fillRect(px - 3, py - 9, 6, 5)
      ctx.fillStyle = '#e9b37e'
      ctx.fillRect(px - 2, py - 8, 4, 3)
      ctx.fillStyle = '#d74267'
      ctx.fillRect(px - 5, py - 4, 10, 9)
      ctx.fillStyle = '#fff0d7'
      ctx.fillRect(px - 1, py - 3, 2, 7)
      ctx.fillRect(px - 3, py - 1, 6, 3)
    }
    for (const drop of combat.rareDrops) {
      if (!visible(drop.x, drop.y, 22)) continue
      const px = Math.round(drop.x - cameraX)
      const py = Math.round(drop.y - cameraY)
      const bob = Math.round(Math.sin(survival.elapsed * 5 + drop.x) * 2)
      shadow(px, py, 23)
      ctx.drawImage(dropSheet, crystalArt[drop.kind].tile * 16, 0, 16, 16, px - 12, py - 22 + bob, 24, 24)
    }
    for (const drop of combat.equipmentLoot?.ground ?? []) {
      if (!visible(drop.x, drop.y, 22)) continue
      const px = Math.round(drop.x - cameraX), py = Math.round(drop.y - cameraY)
      const bob = Math.round(Math.sin(survival.elapsed * 4 + drop.x) * 2)
      const color = { common: '#d6c9ba', uncommon: '#9dc59b', rare: '#8dbde6', epic: '#cfabf1',
        legendary: '#ffd08a' }[equipmentItem(drop.itemId).rarity]
      shadow(px, py, 22)
      ctx.fillStyle = '#17101d'
      ctx.fillRect(px - 10, py - 20 + bob, 20, 20)
      ctx.strokeStyle = color
      ctx.lineWidth = 1
      ctx.strokeRect(px - 10, py - 20 + bob, 20, 20)
      ctx.fillStyle = color
      ctx.fillRect(px - 2, py - 24 + bob, 4, 3)
      drawEquipmentIcon(ctx, drop.itemId, px - 8, py - 18 + bob)
    }
    function areaRing(px: number, py: number, radius: number, color: string, fill: string) {
      if (!visible(px, py, radius + 2)) return
      ctx.beginPath()
      ctx.arc(px - cameraX, py - cameraY, radius, 0, Math.PI * 2)
      ctx.fillStyle = fill
      ctx.fill()
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.stroke()
    }
    function warnGolem(px: number, py: number, kind: GolemAttack, progress: number, radius = rules.attacks.golem[kind].radius) {
      if (visible(px, py, radius + 2)) drawGolemWarning(ctx, px - cameraX, py - cameraY, radius, kind, progress)
    }
    for (const enemy of survival.enemies) {
      if(enemy.malachar?.cast&&visible(enemy.x,enemy.y,330))drawMalacharPattern(ctx,enemy.malachar.cast,survival.elapsed,cameraX,cameraY)
      if((enemy.malachar?.warded||enemy.malacharAcolyte)&&visible(enemy.x,enemy.y,45))drawMalacharWard(ctx,enemy.x-cameraX,enemy.y-cameraY,survival.elapsed,enemy.malacharAcolyte)
      if(enemy.varkh?.cast&&visible(enemy.x,enemy.y,380))drawVarkhPattern(ctx,enemy.varkh.cast,survival.elapsed,cameraX,cameraY)
      if(enemy.tharok?.cast&&visible(enemy.x,enemy.y,380))drawTharokPattern(ctx,enemy.tharok.cast,survival.elapsed,cameraX,cameraY)
      if(enemy.executioner&&visible(enemy.x,enemy.y,280)){
        const {cast,impact}=enemy.executioner
        if(impact){ctx.save();ctx.globalAlpha=Math.max(0,1-(survival.elapsed-impact.at)/.3);drawExecutionerPattern(ctx,impact.cast,survival.elapsed,cameraX,cameraY,true);ctx.restore()}
        if(cast&&!cast.released)drawExecutionerPattern(ctx,cast,survival.elapsed,cameraX,cameraY)
      }
      if(enemy.tactics&&visible(enemy.x,enemy.y,220))drawTacticalWarning(ctx,enemy,cameraX,cameraY)
      const area = enemy.area
      if (area) areaRing(area.x, area.y, area.radius, '#ff8b75', area.remaining < 0.35 ? '#ff624f66' : '#ff624f33')
      const cast = enemy.golemCast
      if (!cast || cast.released) continue
      const progress = (survival.elapsed - cast.startedAt) / (cast.strikeAt - cast.startedAt)
      warnGolem(cast.center.x, cast.center.y, cast.kind, progress * (cast.kind === 'rock' ? .5 : 1),cast.waveRadius===undefined?undefined:cast.waveRadius+encounterRules.waveThickness)
      if(cast.waveRadius!==undefined&&cast.pulses===2&&visible(cast.center.x,cast.center.y,cast.waveRadius+12)){
        ctx.save();ctx.strokeStyle='#ffd18b';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();ctx.arc(cast.center.x-cameraX,cast.center.y-cameraY,cast.waveRadius-15,0,Math.PI*2);ctx.stroke();ctx.restore()
      }
      if (cast.extra) warnGolem(cast.extra.x, cast.extra.y, cast.kind, progress)
      if (cast.extra2) warnGolem(cast.extra2.x, cast.extra2.y, cast.kind, progress)
    }
    for(const wave of survival.golemWaves)if(visible(wave.x,wave.y,wave.radius+16))drawObsidianWave(ctx,wave,survival.elapsed,cameraX,cameraY)
    const rock = survival.golemRock
    if (rock) {
      const flight = (survival.elapsed - rock.startedAt) / (rock.impactAt - rock.startedAt)
      warnGolem(rock.center.x, rock.center.y, 'rock', .5 + flight * .5)
    }
    for (const impact of survival.impacts) {
      if (impact.golem) {
        if (visible(impact.x, impact.y, impact.radius + 55)) drawGolemImpact(ctx,
          impact.x - cameraX, impact.y - cameraY, impact.radius, impact.golem,
          1 - impact.life / golemImpactDuration[impact.golem])
        continue
      }
      const progress = Math.max(0, 1 - impact.life / .28)
      ctx.globalAlpha = 1 - progress
      areaRing(impact.x, impact.y, impact.radius, '#ffdaaa', '#d168503f')
      areaRing(impact.x, impact.y, impact.radius * (.3 + progress * .65), '#e88a65', '#6f403525')
      if (visible(impact.x, impact.y, impact.radius + 12)) {
        const px = impact.x - cameraX, py = impact.y - cameraY
        ctx.fillStyle = '#bc967f'
        for (const [dx, dy] of sparks) {
          const distance = impact.radius * (.28 + progress * .7)
          ctx.fillRect(Math.round(px + dx * distance), Math.round(py + dy * distance - 8 * progress), 3, 2)
        }
      }
      ctx.globalAlpha = 1
    }
    function shadow(px: number, py: number, size: number) {
      graphics.shadow(px,py,size)
    }
    for (const enemy of survival.enemies) {
      const enemyX = Math.round(enemy.x - cameraX)
      const enemyY = Math.round(enemy.y - cameraY)
      const size = enemy.malachar?114:enemy.varkh?116:enemy.tharok?112:enemy.executioner?106:enemy.golemEncounter?108:enemyArtSize(enemy.kind)
      if (enemyX < -size || enemyX > viewWidth + size || enemyY < -size || enemyY > viewHeight + size) continue
      const pace = enemy.kind === 'bat' ? 13 : enemy.rageAt !== undefined ? 7 : isBoss(enemy.kind) ? 5 : 9
      const time = survival.elapsed
      const walkingFrame = 1 + Math.floor((time + enemy.phase) * pace) % 4
      let frame = (enemy.comboFrozenUntil ?? 0) > time ? 0 : walkingFrame
      const cast = enemy.golemCast
      const charge = cast ? Math.min(1, (time - cast.startedAt) / (cast.strikeAt - cast.startedAt)) : 0
      if (cast) {
        const recoil = time - cast.strikeAt
        if (cast.kind === 'seismic') frame = cast.released ? (recoil < .14 ? 7 : 8) : charge < .42 ? 5 : 6
        if (cast.kind === 'eruption') frame = cast.released ? (recoil < .24 ? 14 : 8) : charge < .42 ? 12 : 13
        if (cast.kind === 'rock') frame = cast.released ? (recoil < .24 ? 17 : 8) : charge < .47 ? 15 : 16
      } else if (enemy.area) {
        const windup = rules.attacks.miniboss.windup
        frame = enemy.area.remaining > windup * .55 ? 5 : 6
      } else if (enemy.kind === 'miniboss' && enemy.attackAt !== undefined) {
        const config = rules.attacks.miniboss
        const impactAge = time - (enemy.attackAt - config.interval + config.windup)
        if (impactAge >= -step && impactAge < .26) frame = impactAge < .12 ? 7 : 8
      } else if (enemy.castAt !== undefined) {
        frame = enemy.castAt - time > .22 ? 5 : 6
      } else if (enemy.kind === 'cultist' && enemy.attackAt !== undefined) {
        const castAge = time - (enemy.attackAt - rules.attacks.cultist.interval + rules.attacks.cultist.windup)
        frame = castAge >= 0 && castAge < .18 ? 7 : 0
      }
      ctx.save()
      ctx.translate(enemyX, enemyY)
      ctx.scale(enemy.facing, 1)
      if(!drawMalachar(ctx,enemy,time,walkingFrame,size)&&!drawVarkh(ctx,enemy,time,walkingFrame,size)&&!drawTharok(ctx,enemy,time,walkingFrame,size)&&!drawExecutioner(ctx,enemy,time,walkingFrame,size)&&!drawObsidianGolem(ctx,enemy,time,walkingFrame,size)&&!drawTacticalActor(ctx,enemy,frame,size))drawActor(ctx, actors, enemy.kind, frame, 0, 0, size)
      if (enemy.rageAt !== undefined && !enemy.golemEncounter) {
        const pulse = .48 + .23 * Math.sin((time - enemy.rageAt) * 11)
        const height = frame === 6 ? -52 : frame === 7 || frame === 12 || frame === 15 ? -34 : -42
        ctx.globalAlpha = pulse
        ctx.fillStyle = '#ff715e'
        ctx.fillRect(-4, height, 9, 6)
        ctx.fillRect(-30, height - 16, 4, 4)
        ctx.fillRect(29, height - 16, 4, 4)
        ctx.fillStyle = '#ffddac'
        ctx.fillRect(-1, height + 1, 3, 3)
        ctx.globalAlpha = 1
      }
      if (cast?.kind === 'rock' && !cast.released && !enemy.golemEncounter) {
        const lift = Math.max(0, (charge - .18) / .82)
        drawBoulder(ctx, 31, -4 - 50 * lift, .62 + .38 * lift, .28 * lift)
      }
      ctx.restore()
      if(enemy.tactics)drawTacticalBadge(ctx,{tactical:survival.tactical,map,enemies:survival.enemies},enemy,enemyX,enemyY,size)
      if ((enemy.shadowUntil ?? 0) > survival.elapsed) {
        ctx.fillStyle = '#91c4a3'
        ctx.fillRect(enemyX-6,enemyY+2,4,2); ctx.fillRect(enemyX+2,enemyY+2,4,2)
      }
      if (enemy.rubyUntil) drawMark(ctx, enemyX, enemyY - size * .85, enemy.rubyUntil - Math.round(time * rules.hz))
      if (enemy.combo && enemy.combo.until > time) {
        const stage = enemy.combo.stage, remaining = Math.min(1, (enemy.combo.until - time) / 2.5)
        ctx.fillStyle = stage === 2 ? ((enemy.comboVulnerableUntil ?? 0) > time ? '#f8bc68' : '#e6e0d4') : '#a9e4f5'
        ctx.fillRect(enemyX - 8, enemyY + size * .43, 16 * remaining, 2)
        ctx.fillRect(enemyX - 5, enemyY + size * .43 + 4, 4, 3)
        if (stage === 2) ctx.fillRect(enemyX + 1, enemyY + size * .43 + 4, 4, 3)
      }
      if ((enemy.comboFrozenUntil ?? 0) > time) {
        ctx.strokeStyle = '#c4efff'; ctx.lineWidth = 2; ctx.beginPath()
        for (const side of [-1, 1]) {
          ctx.moveTo(enemyX + side * size * .45, enemyY + size * .30)
          ctx.lineTo(enemyX + side * size * .25, enemyY - size * .16)
          ctx.lineTo(enemyX + side * size * .10, enemyY + size * .30)
        }
        ctx.stroke()
      }
      if (enemy.castAt !== undefined) {
        const remaining = enemy.castAt - survival.elapsed
        crystal(enemy.x, enemy.y - 20, remaining < 0.15 ? 5 : 3, '#fbd3ff')
      }
    }

    for (const unit of combat.necromancy?.summons ?? []) {
      if (!visible(unit.x, unit.y, 42)) continue
      const px = Math.round(unit.x-cameraX), py = Math.round(unit.y-cameraY)
      ctx.strokeStyle = '#aad8a4'; ctx.lineWidth = 1
      ctx.beginPath(); ctx.ellipse(px, py+1, 12, 4, 0, 0, Math.PI*2); ctx.stroke()
      ctx.save(); ctx.translate(px,py); ctx.scale(unit.facing,1)
      const age = survival.elapsed-unit.lastAttack
      const frame = age < .12 ? 6 : age < .25 ? 7 : 1 + Math.floor(animationTime*8+unit.id)%4
      drawActor(ctx, actors, 'summon', frame, 0,0,40)
      ctx.restore()
    }
    const screenX = x - cameraX
    const screenY = y - cameraY
    const angle = aimAngle(aim)
    const stats = equippedStats(combat)
    const ready = Math.max(0, 1 - combat.cooldown / stats.interval)
    const aimingX = Math.round(screenX + Math.cos(angle) * 32)
    const aimingY = Math.round(screenY + Math.sin(angle) * 32)
    ctx.strokeStyle = ready >= 1 ? '#ffd490b0' : '#dd83a978'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(aimingX, aimingY, 4, 0, Math.PI * 2)
    ctx.stroke()
    if (ready < 1) {
      ctx.strokeStyle = '#ffd490'
      ctx.beginPath()
      ctx.arc(aimingX, aimingY, 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ready)
      ctx.stroke()
    }
    if (spec && combat.specialization) {
      ctx.strokeStyle = spec.color + 'b0'
      ctx.lineWidth = combat.specialization === 'sentinel' && survival.wards > 0 ? 2 : 1
      ctx.beginPath()
      ctx.ellipse(screenX, screenY + 1, 19, 7, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = spec.color
      const badge = specBadges[combat.specialization]
      for (let row = 0; row < badge.length; row++) {
        for (let col = 0; col < badge[row].length; col++) {
          if (badge[row][col] === '1') ctx.fillRect(Math.round(screenX) + col - 2, Math.round(screenY) + 5 + row, 1, 1)
        }
      }
    }
    const stepFrame = Math.floor(animationTime * 10) % 4
    const swing = combat.swing
    // Hitstop holds the hero's impact pose only: camera, input, enemies and warnings run normally.
    const poseTime = animation.poseTime ?? survival.elapsed
    const swingAge = swing ? Math.max(0, poseTime - swing.started) : 0
    const strikeProgress = swing
      ? Math.max(0, Math.min(1, (swingAge - stats.windup) / stats.sweep)) : 0
    const showSwing = swing && (animation.poseTime === undefined || !swing.struck || swingAge < stats.windup + stats.sweep + .1) ? swing : null
    const knightFrame = showSwing ? !showSwing.struck ? 5 : strikeProgress < 1 ? 6 : 7
      : walking ? 1 + stepFrame : Math.floor(animationTime * 3) % 2 ? 8 : 0
    const spin = knight && specialAge < rules.classes.knight.specialLock
    const storm = combat.effects.find(fx => fx.kind === 'storm')
    const volley = combat.effects.find(fx => fx.kind === 'volley')
    const archer = classId === 'archer'
    const cast = combat.lastCast?.weapon === weapon ? combat.lastCast : null
    const castAge = cast ? Math.max(0, poseTime - cast.at) : Infinity
    const attackInterval = stats.interval / agilityScale(buffActive(survival.buffs.agility, survival.elapsed))
    const rayOn = weapon === 'ray' && !storm && cast && survival.elapsed - cast.at < Math.min(.12, attackInterval)
    const recoilAge = knight ? (swing?.struck ? Math.max(0, swingAge - stats.windup) : Infinity) : castAge
    const recoil = recoilAge < feedback.recoilSeconds
      ? feedback.recoil * Math.sin(Math.PI * recoilAge / feedback.recoilSeconds) : 0
    // Hold the weapon at the direction of the confirmed cast through its recoil.
    const weaponAngle = archer && swing && !swing.struck ? aimAngle(swing.aim) : archer && volley ? (volley.angle ?? angle)
      : !knight && cast && castAge < feedback.recoilSeconds && !storm ? aimAngle(cast.aim) : angle
    const mageFrame = storm || rayOn || (classId === 'necromancer' && specialAge < .35) ? 6 : castAge < .22 ? castAge < .10 ? 6 : 7
      : walking ? 1 + stepFrame : Math.floor(animationTime * 3) % 2 ? 8 : 0
    const dodge = survival.dodge
    const dodgeAngle = Math.atan2(dodge.y, dodge.x)
    const dodgeProgress = 1 - dodge.remaining / dodgeRule[classId].durationTicks
    const strideAngle = animation.movementAngle ?? angle
    let heroAngle = walking ? strideAngle : angle
    let motion: HeroMotion = walking ? 'walk' : 'idle'
    let age = animationTime
    if (specialAge < .35) { motion = specialAge < .13 ? 'impact' : 'recover'; heroAngle = specialAngle }
    if (castAge < .22) { motion = castAge < .10 ? 'impact' : 'recover'; heroAngle = cast ? aimAngle(cast.aim) : weaponAngle }
    if (showSwing) { motion = !showSwing.struck ? 'prepare' : strikeProgress < 1 ? 'impact' : 'recover'; heroAngle = aimAngle(showSwing.aim) }
    if (spin) { motion = specialAge < .12 ? 'prepare' : 'impact'; heroAngle = specialAngle + specialAge * Math.PI * 2 }
    if ((animation.activeAge ?? Infinity) < .22) { motion = animation.activeAge! < .10 ? 'impact' : 'recover'; heroAngle = animation.activeAngle ?? angle }
    if ((animation.hurtAge ?? Infinity) < .16) { motion = 'hurt'; age = animation.hurtAge! }
    if (dodge.active) { motion = 'dodge'; age = dodgeProgress; heroAngle = dodgeAngle }
    if (survival.health === 0) { motion = 'death'; age = animation.deathAge ?? heroDeathSeconds }
    const pose = heroPose(heroDirection(heroAngle), motion, age, walking)
    if (animation.trail) for (const point of animation.trail) {
      ctx.save()
      ctx.globalAlpha = (quality==='low'||crowded?.14:.23) * Math.max(0, 1 - ((animation.trailTick ?? point.tick) - point.tick) / 10)
      ctx.translate(Math.round(point.x - cameraX), Math.round(point.y - cameraY))
      if (heroes) drawHero(ctx, heroes, classId, heroPose(heroDirection(dodgeAngle), 'dodge', .45))
      else { ctx.scale(point.facing, 1); drawActor(ctx, actors, classId, 2, 0, 0, 55) }
      ctx.restore()
    }
    if (dodge.active) {
      for (let i = animation.trail ? 0 : quality === 'low' || crowded ? 2 : 3; i >= 1; i--) {
        ctx.save()
        ctx.globalAlpha = (4 - i) * .12
        ctx.translate(Math.round(screenX - dodge.x * i * 7), Math.round(screenY - dodge.y * i * 7))
        if (heroes) drawHero(ctx, heroes, classId, heroPose(heroDirection(dodgeAngle), 'dodge', .45))
        else { ctx.scale(Math.abs(dodge.x) > .05 ? Math.sign(dodge.x) : facing, 1); drawActor(ctx, actors, classId, 2, 0, 0, 55) }
        ctx.restore()
      }
      ctx.strokeStyle = '#86d5e6'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.ellipse(screenX, screenY + 1, 17, 6, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.save()
    ctx.translate(screenX, screenY)
    const poseFacing = Math.abs(Math.cos(weaponAngle)) > .05 && !knight ? Math.sign(Math.cos(weaponAngle)) : facing
    if (!heroes) ctx.scale(poseFacing, 1)
    if (survival.health > 0 && survival.immunity > 0 && Math.floor(survival.immunity * 14) % 2 === 1) {
      ctx.globalAlpha = 0.78
    }
    const archerFrame = volley ? (specialAge < .13 ? 6 : 7) : swing && !swing.struck ? 5 : mageFrame
    if (heroes) drawHero(ctx, heroes, classId, pose)
    else drawActor(ctx, actors, classId, knight ? spin ? 5 + Math.floor(specialAge * 22) % 3 : knightFrame : archer ? archerFrame : mageFrame, 0, 0, 55)
    ctx.restore()
    if (survival.health > 0 || !heroes) {
      ctx.save()
      const spinInterval = combat.whirlwind?.pulseInterval ?? rules.classes.knight.specialPulseInterval * specializationModifiers(combat.specialization).pulseInterval
      const spinAngle = spin ? specialAngle + specialAge * Math.PI * 2 / spinInterval : angle
      ctx.translate(screenX + (spin ? Math.cos(spinAngle) : knight ? facing : Math.cos(weaponAngle)) * weaponGrip.forward,
        screenY - weaponGrip.height + (knight ? 0 : Math.sin(weaponAngle) * weaponGrip.forward))
      if (knight) {
        const recovery = Math.max(0.01, stats.interval - stats.windup - stats.sweep)
        const resetBlade = swing ? Math.max(0, Math.min(1, combat.cooldown / recovery)) : 0
        const sweep = weapon === 'spear' ? 0 : stats.arc
        const swordAngle = swing ? aimAngle(swing.aim) + sweep * (strikeProgress - 0.5) * resetBlade : angle
        ctx.rotate(spin ? spinAngle : swordAngle)
        if (weapon === 'spear' && swing) ctx.translate(swing.struck ? 13 * (1 - strikeProgress) - recoil : -7, 0)
        else if (!spin) ctx.translate(-recoil, 0)
      } else {
        ctx.rotate(weaponAngle)
        // Keep the beam attached to the tip even during the recoil.
        ctx.translate(-recoil, 0)
      }
      drawWeapon(ctx, weapon, archer ? Boolean(swing && !swing.struck) : Boolean(storm) || Boolean(rayOn) || castAge < .11)
      // A small gauntlet at the unmodified equipment grip keeps weapon/body
      // contact visible even when walking perpendicular to the current aim.
      if (heroes) {
        ctx.fillStyle = '#0e0d19'; ctx.fillRect(-4,-3,6,6)
        ctx.fillStyle = knight ? '#68798f' : classId === 'necromancer' ? '#a7b6bc' : '#734231'; ctx.fillRect(-3,-2,4,4)
        ctx.fillStyle = knight ? '#a7b6bc' : classId === 'necromancer' ? '#f5e8c9' : '#cf803b'; ctx.fillRect(-3,-2,2,1)
      }
      if (rayOn) drawEnergyLine(ctx, weaponTip.ray, 0, 0, stats.range - weaponTip.ray - weaponGrip.forward + recoil,
        stats.width, 1 - ready, true)
      if (!knight && !storm && castAge < .075) {
        ctx.fillStyle = '#fff1c4'
        ctx.fillRect(weaponTip[weapon] - 2, -2, 5, 4)
      }
      ctx.restore()
    }

    for (const shot of combat.shots) {
      const flight = shot.flight ?? 0
      const launch = Math.max(0, 1 - flight / .18)
      const shotX = shot.x + (shot.muzzle?.x ?? 0) * launch
      const shotY = shot.y + (shot.muzzle?.y ?? 0) * launch
      if (!visible(shotX, shotY, shot.burst ? 31 : 17)) continue
      if (shot.arrow) {
        drawArrow(ctx, shotX - cameraX, shotY - cameraY, Math.atan2(shot.vy, shot.vx),
          shot.stormSpecialization ? specializations[shot.stormSpecialization].color : '#9bcbaa', Boolean(shot.burst))
        continue
      }
      if (shot.burst) {
        drawStormShard(ctx, shot.x - cameraX, shot.y - cameraY, Math.atan2(shot.vy, shot.vx), shot.life,
          shot.stormSpecialization ? specializations[shot.stormSpecialization].color : undefined)
        continue
      }
      ctx.strokeStyle = combat.classId === 'necromancer' ? '#8dbb9399' : shot.blast ? '#ff824cbb' : '#ed477588'
      ctx.lineWidth = shot.blast ? 6 : 3
      ctx.beginPath()
      const trail = Math.min(flight, .035)
      const tail = Math.max(0, 1 - (flight - trail) / .18)
      ctx.moveTo(shot.x - cameraX - shot.vx * trail + (shot.muzzle?.x ?? 0) * tail,
        shot.y - cameraY - shot.vy * trail + (shot.muzzle?.y ?? 0) * tail)
      ctx.lineTo(shotX - cameraX, shotY - cameraY)
      ctx.stroke()
      crystal(shotX, shotY, shot.blast ? 9 : 5, combat.classId === 'necromancer' ? '#b8e8b3' : shot.blast ? '#ff896f' : '#f7548d')
    }
    if (rock) drawThrownBoulder(ctx, rock, survival.elapsed, cameraX, cameraY)
    for (const shot of survival.hostileShots) crystal(shot.x, shot.y, 5, '#cba1ff')
    for (const orbit of orbitPositions(combat.ranks.orbit, { x, y }, survival.elapsed)) {
      crystal(orbit.x, orbit.y, 7, '#bd85ff')
    }
    for(const fx of combat.effects)if(fx.critical||fx.major)graphics.flash(fx)
    for(const fx of combat.effects)if(!fx.critical&&!fx.major)graphics.flash(fx)

    for (const fx of combat.effects) {
      if (!visible(fx.x, fx.y, (fx.radius ?? 50) + 8)) continue
      const progress = 1 - fx.life / fx.duration
      ctx.globalAlpha = 1 - progress
      if (fx.defeated) {
        ctx.save()
        ctx.translate(Math.round(fx.x - cameraX), Math.round(fx.y - cameraY))
        ctx.scale(fx.facing ?? 1, 1)
        if(fx.malachar)drawMalacharFrame(ctx,16+Math.min(3,Math.floor(progress*4)))
        else if(fx.varkh)drawVarkhFrame(ctx,16+Math.min(3,Math.floor(progress*4)))
        else if(fx.tharok)drawTharokFrame(ctx,14+Math.min(3,Math.floor(progress*4)))
        else if(fx.executioner)drawExecutionerFrame(ctx,14+Math.min(3,Math.floor(progress*4)))
        else if(fx.golemEnhanced)drawObsidianFrame(ctx,18+Math.min(3,Math.floor(progress*4)))
        else drawActor(ctx, actors, fx.defeated, 9 + Math.min(2, Math.floor(progress * 4)), 0, 0, enemyArtSize(fx.defeated))
        ctx.restore()
      }
      if (fx.radius !== undefined) {
        if(!groundEffect(fx))drawRadiusEffect(fx)
        continue
      }
      ctx.strokeStyle = fx.crystal ? crystalArt[fx.crystal].color
        : fx.powered ? '#ffb28d' : fx.kind === 'level' || fx.kind === 'collect' ? '#ffd887' : '#ff719e'
      const minorRing = crowded && !fx.critical && !fx.major && (fx.kind==='collect'||fx.kind==='hit'&&progress>.24)
      if ((!fx.powered || fx.major) && !minorRing) {
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(fx.x - cameraX, fx.y - cameraY, 4 + progress * (fx.kind === 'level' ? 45 : 15), 0, Math.PI * 2)
        ctx.stroke()
      }
      if (fx.kind === 'kill' || fx.kind === 'collect' || (fx.kind === 'hit' && progress < .35)) {
        ctx.fillStyle = ctx.strokeStyle
        const distance = 4 + progress * (fx.critical ? 42 : fx.powered ? 35 : 24)
        for (let i = 0; i < sparks.length; i += fx.powered || crowded || quality==='low' ? 2 : 1) {
          const [dx, dy] = sparks[i]
          ctx.fillRect(fx.x - cameraX + dx * distance, fx.y - cameraY + dy * distance, fx.powered ? 4 : 3, 2)
        }
      }
    }
    // Critical and major damage labels reserve space first. Place other labels only
    // when legible, keeping the same damage values and avoiding edge clipping.
    let ordinaryDamageLabels = 0, criticalDamageLabels = 0, specialDamageLabels = 0
    const labelBoxes: {left:number;right:number;top:number;bottom:number}[] = []
    function damageLabel(fx:Scene['combat']['effects'][number], priority:boolean) {
      if (fx.damage===undefined || Boolean(fx.critical||fx.major)!==priority ||
          !visible(fx.x,fx.y,8) || fx.duration<=0) return
      if (priority ? criticalDamageLabels>=budget.criticalLabels :
        ordinaryDamageLabels>=budget.labels || (crowded&&(fx.x-x)**2+(fx.y-y)**2<=36**2) ||
        (fx.powered&&specialDamageLabels>=6)) return
      const progress=Math.max(0,Math.min(1,1-fx.life/fx.duration))
      if(progress>=.98)return
      const label=(fx.critical?'CRIT ':'')+Math.round(fx.damage)
      const size=fx.critical?14:12,halfWidth=Math.ceil(label.length*size*.32)+3
      if(halfWidth*2>=viewWidth||size+6>=viewHeight)return
      const lx=Math.max(halfWidth,Math.min(viewWidth-halfWidth,Math.round(fx.x-cameraX)))
      const base=Math.round(fx.y-cameraY-16-progress*18)
      for(const shift of [0,-size-3,size+3]){
        const ly=Math.max(size+3,Math.min(viewHeight-4,base+shift))
        const box={left:lx-halfWidth,right:lx+halfWidth,top:ly-size-2,bottom:ly+3}
        if(labelBoxes.some(b=>box.left<b.right&&box.right>b.left&&box.top<b.bottom&&box.bottom>b.top))continue
        labelBoxes.push(box)
        ctx.globalAlpha=Math.min(1,(1-progress)*2)
        ctx.fillStyle=fx.critical?'#ffc260':'#f5e8c9'
        ctx.font=fx.critical?'bold 14px monospace':'bold 12px monospace'
        ctx.textAlign='center';ctx.strokeStyle='#0e0d19';ctx.lineWidth=3
        ctx.strokeText(label,lx,ly);ctx.fillText(label,lx,ly)
        if(priority)criticalDamageLabels++;else{ordinaryDamageLabels++;if(fx.powered)specialDamageLabels++}
        break
      }
    }
    for(const fx of combat.effects)damageLabel(fx,true)
    for(const fx of combat.effects)damageLabel(fx,false)
    ctx.globalAlpha = 1
    // Only the outline of existing circular hostile telegraphs comes forward in a horde.
    // The damage fill stays underneath actors; no new or changed threat geometry.
    if(crowded)for(const enemy of survival.enemies){
      const area=enemy.area
      if(area&&visible(area.x,area.y,area.radius+2)){
        ctx.strokeStyle='#ffad95';ctx.lineWidth=2;ctx.beginPath()
        ctx.arc(area.x-cameraX,area.y-cameraY,area.radius,0,Math.PI*2);ctx.stroke()
      }
    }
    if (survival.immunity > 0.6) {
      ctx.strokeStyle = '#ff668d'
      ctx.globalAlpha = (survival.immunity - 0.6) * 2.5
      ctx.lineWidth = 4
      ctx.strokeRect(2, 2, viewWidth - 4, viewHeight - 4)
      ctx.globalAlpha = 1
    }
    return { ...offset, player: { x: screenX, y: screenY } }
  }

  return { resize, render, graphicsStats: graphics.stats }
}
