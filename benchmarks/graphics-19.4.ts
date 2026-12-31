import { createArenaRenderer } from '../frontend/src/game/arenaRenderer'
import { createArenaRenderer as createBefore, hasBefore } from 'virtual:graphics-before'
import { createMatch } from '../frontend/src/game/match'
import { loadActors } from '../frontend/src/game/actorArt'
import { loadHeroes } from '../frontend/src/game/heroArt'
import { loadRareCrystalArt } from '../frontend/src/game/dropArt'
import { graphicsAtlasBytes, graphicsBudget, graphicsLevels } from '../frontend/src/game/graphicsArt'
import type { GraphicsLevel } from '../frontend/src/game/graphicsArt'
import type { EnemyKind } from '../frontend/src/game/survival'
import type { Effect } from '../frontend/src/game/effects'
import type { MapId } from '../frontend/src/game/maps'
import { freeAt } from '../frontend/src/game/mapCollision'
import { getMap } from '../frontend/src/game/maps'

const modes=[...(hasBefore?['before']:[]),...graphicsLevels] as ('before'|GraphicsLevel)[]
const W=738,H=303,frames=72,warm=18
const next=()=>new Promise<number>(requestAnimationFrame)
const heap=()=>{const m=(performance as Performance & {memory?:{usedJSHeapSize:number}}).memory;return m?m.usedJSHeapSize/1048576:null}
const gc=()=>{(window as Window & {gc?:()=>void}).gc?.()}
const percentile=(a:number[],p:number)=>a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]
const kinds:EnemyKind[]=['slime','bat','guardian','cultist','elite']
const elements:Effect['kind'][]=['fire','ice','physical','explosion','storm','combo','shadowCommand','hit']
const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;canvas.style.cssText='width:1107px;height:454.5px;image-rendering:pixelated'
canvas.getContext('2d',{alpha:false})!.imageSmoothingEnabled=false
document.body.append(canvas)

function scene(count:number,id:MapId='classic'){
  const map=getMap(id),m=createMatch(42,'mage',undefined,true,true,id,true,true)
  if(id==='cursedForest'){m.position={x:1040,y:320};m.survival.elapsed=5.2}
  if(id==='crimsonCatacombs'){m.position={x:464,y:600};m.survival.elapsed=4.8}
  if(id==='condemnedCemetery')m.position={x:1040,y:364}
  const x=m.position.x,y=m.position.y
  for(let i=0;i<count;i++){
    const xx=x-335+(i*139)%670,yy=y-125+(i*71)%250
    if(id!=='classic'&&!freeAt(map,{x:xx,y:yy},15))continue
    m.survival.enemies.push({x:xx,y:yy,kind:kinds[i%kinds.length],health:10,maxHealth:10,speed:0,damage:0,power:1,phase:(i%11)/11,facing:i%2?1:-1})
  }
  // Same synthetic visual load in each tier, with an actual threat ring plus spells, impacts, and labels.
  if(id==='classic'&&m.survival.enemies.length)m.survival.enemies[0].area={x:x+120,y:y-40,radius:50,remaining:.22,damage:5}
  for(let i=0;i<Math.min(48,Math.max(16,count/4));i++){
    const a=i*Math.PI/7
    m.combat.shots.push({x:x+Math.cos(a)*(55+i*5),y:y+Math.sin(a)*(32+i*1.9),vx:Math.cos(a)*300,vy:Math.sin(a)*300,life:.6,remaining:1,damage:8,flight:.15,...(i%4===0?{blast:1}:{})})
  }
  for(let i=0;i<Math.min(64,Math.max(14,count/2));i++){
    const kind=elements[i%elements.length],a=i*Math.PI/8,range=20+(i*37)%245
    m.combat.effects.push({x:x+Math.cos(a)*range,y:y+Math.sin(a)*range*.44,kind,life:.24+(i%4)*.04,duration:.45,
      ...(kind==='hit'?{damage:22+i,critical:i%3===0}:{radius:24+(i%5)*8}),major:i%7===0})
  }
  m.combat.lastCast={aim:0,at:m.survival.elapsed,weapon:m.combat.weapon.id}
  return m
}

async function main(){
  const [actors,heroes,drops]=await Promise.all([loadActors(),loadHeroes(),loadRareCrystalArt()])
  const renderer=createArenaRenderer(canvas,actors,drops,'classic',heroes)
  const old=hasBefore?createBefore(canvas,actors,drops,'classic',heroes):null
  const results:Record<string,unknown[]>={}
  const report={userAgent:navigator.userAgent,viewport:[W,H],frames,warm,atlasBytes:graphicsAtlasBytes,results}
  for(const population of [100,300,500]){
    const m=scene(population)
    const initial=JSON.stringify(m)
    const pose={previous:m.position,aim:0,facing:1,walking:true,animationTime:.3,specialAngle:0}
    for(const quality of graphicsLevels){
      renderer.render(m,pose,1,false,quality)
      if(JSON.stringify(m)!==initial)throw Error('Renderer mutated match')
      const stats=renderer.graphicsStats(),limit=graphicsBudget(quality,population)
      if(stats.staticLights>limit.staticLights||stats.spellLights>limit.spellLights||stats.particles>limit.particles||stats.fog>limit.fog||stats.flashes>limit.flashes)throw Error('Graphics budget exceeded')
      if(quality==='low'&&(stats.particles||stats.spellLights||stats.staticLights||stats.fog||stats.flashes))throw Error('Low mode must omit optional effects')
      if(quality!=='low'&&(!stats.particles||!stats.spellLights))throw Error('Missing magic effects')
    }
    const baseTime=m.survival.elapsed
    for(const mode of [...modes,...modes.slice().reverse()]){
      const quality=mode==='before'?'low':mode
      const key=population+'/'+mode
      const list=results[key]??(results[key]=[])
      const draw=(i:number)=>{
        m.survival.elapsed=baseTime+(i%90)/60
        m.combat.lastCast!.at=m.survival.elapsed-.035-(i%8)/200
        for(let j=0;j<m.combat.effects.length;j++)m.combat.effects[j].life=.45*(.12+((i+j*3)%26)/34)
        pose.animationTime=i/60
        if(mode==='before')old!.render(m,pose,1,false)
        else renderer.render(m,pose,1,false,quality)
      }
      gc()
      for(let i=0;i<warm;i++){await next();draw(i)}
      gc()
      const startHeap=heap(),samples:number[]=[],times:number[]=[]
      let start=await next(),previous=start,peak=startHeap??0
      for(let i=0;i<frames;i++){
        const t=await next();times.push(t-previous);previous=t
        const a=performance.now();draw(i);samples.push(performance.now()-a)
        if(i%6===0){const v=heap();if(v!==null){peak=Math.max(peak,v)}}
      }
      await next() // let the final submitted frame present, but measure only the sampled intervals
      const fps=frames*1000/(previous-start)
      gc()
      list.push({fps,frameP95Ms:percentile(times,.95),drawP50Ms:percentile(samples,.5),drawP95Ms:percentile(samples,.95),
        heapStartMiB:startHeap,heapPeakMiB:startHeap===null?null:peak,heapRetainedMiB:heap(),
        stats:mode==='before'?null:renderer.graphicsStats()})
      document.body.dataset.progress=key+' '+list.length
    }
  }
  // Additional controlled comparison shots, no benchmark timing contaminated by export.
  const sheet=document.createElement('canvas');sheet.width=W*2+12;sheet.height=H*3+78
  const sc=sheet.getContext('2d')!;sc.imageSmoothingEnabled=false;sc.fillStyle='#11121a';sc.fillRect(0,0,sheet.width,sheet.height)
  for(const [row,id] of (['classic','cursedForest','crimsonCatacombs'] as const).entries()){
    const m=scene(26,id),r=createArenaRenderer(canvas,actors,drops,id,heroes)
    const pose={previous:m.position,aim:0,facing:1,walking:false,animationTime:.2,specialAngle:0}
    for(const [col,quality] of (['low','high'] as const).entries()){
      r.render(m,pose,1,false,quality);sc.fillStyle='#dfd8c8';sc.font='15px system-ui';sc.fillText(id+' / '+quality,col*(W+12)+4,row*(H+26)+18)
      sc.drawImage(canvas,col*(W+12),row*(H+26)+24)
    }
  }
  const dense=document.createElement('canvas');dense.width=W*2+12;dense.height=H+26
  const dc=dense.getContext('2d')!;dc.imageSmoothingEnabled=false;dc.fillStyle='#11121a';dc.fillRect(0,0,dense.width,dense.height)
  for(const [col,n] of [100,500].entries()){
    const m=scene(n)
    renderer.render(m,{previous:m.position,aim:0,facing:1,walking:false,animationTime:.2,specialAngle:0},1,false,'medium')
    dc.fillStyle='#dfd8c8';dc.font='15px system-ui';dc.fillText(n+' actors / medium',col*(W+12)+4,18);dc.drawImage(canvas,col*(W+12),24)
  }
  return {report,png:sheet.toDataURL().split(',')[1],densePng:dense.toDataURL().split(',')[1]}
}
;(window as Window & {runGraphicsBenchmark?:()=>Promise<unknown>}).runGraphicsBenchmark=main
