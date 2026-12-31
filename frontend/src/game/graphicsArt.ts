import type { MapId } from './maps'
import type { Effect } from './effects'

export const graphicsLevels = ['low', 'medium', 'high'] as const
export type GraphicsLevel = typeof graphicsLevels[number]
export const graphicsNames: Record<GraphicsLevel,string> = { low: 'Baixo', medium: 'Médio', high: 'Alto' }
export const isGraphicsLevel = (v:unknown):v is GraphicsLevel => typeof v==='string' && graphicsLevels.includes(v as GraphicsLevel)
export const defaultGraphics: GraphicsLevel = 'medium'

type Ink = 'amber'|'ruby'|'fire'|'ice'|'arcane'|'shadow'|'steel'
const inks: Record<Ink,readonly [string,string]> = {
  amber:['#f6bb76','#c98b57'], ruby:['#ff94ae','#d44b79'], fire:['#ffd49a','#ef864d'],
  ice:['#b8f1ff','#69b4d6'], arcane:['#e2b8ff','#9a77d4'], shadow:['#bbefb9','#6b9e91'], steel:['#f1e9d7','#a2a9c3'],
}
const palette = Object.keys(inks) as Ink[]
const atmospheres:Record<MapId,Ink>={
  classic:'arcane', ruinedCloister:'steel', condemnedCemetery:'steel', cursedForest:'shadow', abyssalMines:'ice', crimsonCatacombs:'arcane',
}
const fogInks=['steel','shadow','arcane','ice'] as const
const CELL=64
// Single fixed-size atlas, generated once on first enhanced frame. No full-screen buffers.
let atlas:HTMLCanvasElement|undefined
export const graphicsAtlasBytes=CELL*CELL*(palette.length+1+fogInks.length)*4
function texture(){
  if(atlas)return atlas
  atlas=document.createElement('canvas');atlas.width=CELL*(palette.length+1+fogInks.length);atlas.height=CELL
  const c=atlas.getContext('2d')!
  for(let i=0;i<palette.length;i++){
    const x=i*CELL+CELL/2, color=inks[palette[i]][1]
    const g=c.createRadialGradient(x,32,0,x,32,31)
    g.addColorStop(0,inks[palette[i]][0]+'e0');g.addColorStop(.22,color+'a8')
    g.addColorStop(.52,color+'55');g.addColorStop(.78,color+'23');g.addColorStop(1,color+'00')
    c.fillStyle=g;c.fillRect(i*CELL,0,CELL,CELL)
  }
  // Directional cast shadow plus a crisper contact center. Stays under warnings.
  const sx=palette.length*CELL
  c.fillStyle='#0e101b32';c.beginPath();c.ellipse(sx+37,35,25,13,0,0,Math.PI*2);c.fill()
  c.fillStyle='#090b15a0';c.beginPath();c.ellipse(sx+29,29,19,9,0,0,Math.PI*2);c.fill()
  // Separate low-contrast mist, with overlapping wisps instead of a circular light spot.
  for(let i=0;i<fogInks.length;i++){
    const left=(palette.length+1+i)*CELL,color=inks[fogInks[i]][1]
    c.save();c.beginPath();c.rect(left,0,CELL,CELL);c.clip()
    for(const [x,y,r] of [[20,35,18],[31,29,23],[45,35,18]]){
      const g=c.createRadialGradient(left+x,y,0,left+x,y,r)
      g.addColorStop(0,color+'86');g.addColorStop(.55,color+'44');g.addColorStop(1,color+'00')
      c.fillStyle=g;c.fillRect(left,0,CELL,CELL)
    }
    c.restore()
  }
  return atlas
}
const directions=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)] as const)
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
const hash=(x:number,y:number)=>(Math.imul(x+97,374761393)^Math.imul(y+43,668265263))>>>0

export function effectInk(fx:Readonly<Effect>):Ink{
  if(fx.activeElement==='fire'||fx.kind==='fire'||fx.kind==='ashSeal'||fx.kind==='explosion')return 'fire'
  if(fx.activeElement==='ice'||fx.kind==='ice')return 'ice'
  if(fx.activeElement==='physical'||fx.kind==='physical'||fx.kind==='slash'||fx.kind==='thrust'||fx.kind==='whirlwind')return 'steel'
  if(fx.kind==='shadowCommand')return 'shadow'
  if(fx.kind==='storm'||fx.kind==='runicShard')return 'arcane'
  if(fx.kind==='combo'||fx.critical||fx.kind==='collect'||fx.kind==='level'||fx.kind==='volley')return 'amber'
  return 'ruby'
}

type Budget={staticLights:number;spellLights:number;particles:number;perEffect:number;fog:number;flashes:number;fill:number;labels:number;criticalLabels:number}
const budgets:Record<GraphicsLevel,readonly [Budget,Budget]>={
  low:[{staticLights:0,spellLights:0,particles:0,perEffect:0,fog:0,flashes:0,fill:.56,labels:18,criticalLabels:12},{staticLights:0,spellLights:0,particles:0,perEffect:0,fog:0,flashes:0,fill:.37,labels:9,criticalLabels:7}],
  medium:[{staticLights:7,spellLights:9,particles:96,perEffect:6,fog:3,flashes:8,fill:.65,labels:20,criticalLabels:12},{staticLights:4,spellLights:6,particles:48,perEffect:4,fog:2,flashes:4,fill:.40,labels:9,criticalLabels:7}],
  high:[{staticLights:12,spellLights:15,particles:168,perEffect:10,fog:5,flashes:12,fill:.82,labels:22,criticalLabels:12},{staticLights:6,spellLights:8,particles:72,perEffect:5,fog:2,flashes:6,fill:.45,labels:10,criticalLabels:8}],
}
export const graphicsBudget=(level:GraphicsLevel,density:number)=>budgets[level][density>=96?1:0]

export type GraphicsStats={staticLights:number;spellLights:number;particles:number;fog:number;flashes:number}
// Only presentation state: no clocks, RNG, state writes, or persistent particles.
export function createGraphicsPass(ctx:CanvasRenderingContext2D){
  let level:GraphicsLevel='low', budget=graphicsBudget(level,0), density=0
  let cameraX=0,cameraY=0,w=0,h=0,time=0,mapId:MapId='classic'
  let staticCount=0,spellCount=0,particleCount=0,fogCount=0,flashCount=0
  const visible=(x:number,y:number,r:number)=>x>=-r&&x<=w+r&&y>=-r&&y<=h+r
  const rectVisible=(x:number,y:number,width:number,height:number)=>x+width/2>=0&&y+height/2>=0&&x-width/2<=w&&y-height/2<=h
  function start(q:GraphicsLevel,n:number,x:number,y:number,width:number,height:number,elapsed:number,id:MapId){
    level=q;density=n;budget=graphicsBudget(q,n);cameraX=x;cameraY=y;w=width;h=height;time=elapsed;mapId=id
    staticCount=spellCount=particleCount=fogCount=flashCount=0
  }
  // Draw cached texture in screen coordinates; alpha is restored for the following gameplay pass.
  function stamp(ink:Ink,x:number,y:number,width:number,height:number,alpha:number){
    if(alpha<=0||!rectVisible(x,y,width,height))return false
    const i=palette.indexOf(ink)
    ctx.globalAlpha=clamp(alpha,0,1)
    ctx.drawImage(texture(),i*CELL,0,CELL,CELL,Math.round(x-width/2),Math.round(y-height/2),Math.round(width),Math.round(height))
    ctx.globalAlpha=1
    return true
  }
  function fog(){
    if(!budget.fog)return
    // World-anchored wisps; the region's hue is muted by a low alpha, never a screen-wide veil.
    const stride=148,baseX=Math.floor(cameraX/stride),baseY=Math.floor(cameraY/82)
    for(let row=baseY-1;row<=baseY+Math.ceil(h/82)+1&&fogCount<budget.fog;row++)
      for(let col=baseX-1;col<=baseX+Math.ceil(w/stride)+1&&fogCount<budget.fog;col++){
        const n=hash(col,row)
        if(n%3===0)continue
        const x=col*stride+(n%53)+Math.sin(time*.16+row)*18-cameraX
        const y=row*82+((n>>>9)%55)+Math.cos(time*.11+col)*6-cameraY
        const width=152+n%36,height=28+(n>>>7)%18
        if(!rectVisible(x,y,width,height))continue
        const cell=palette.length+1+fogInks.indexOf(atmospheres[mapId] as typeof fogInks[number])
        ctx.globalAlpha=(density>=96?.10:.17)*(level==='high'?1.3:1)
        ctx.drawImage(texture(),cell*CELL,0,CELL,CELL,Math.round(x-width/2),Math.round(y-height/2),width,height)
        ctx.globalAlpha=1;fogCount++
      }
  }
  function light(ink:Ink,worldX:number,worldY:number,r:number,power:number,ambient=false){
    const count=ambient?staticCount:spellCount, limit=ambient?budget.staticLights:budget.spellLights
    if(count>=limit)return
    const size=clamp(r,20,110)
    // Low, wide halo on the floor: no screen-space bloom over sprites.
    const alpha=power*(density>=96?.76:1)*(level==='high'?1:.77)
    if(stamp(ink,worldX-cameraX,worldY-cameraY,size*2,size*1.25,Math.min(ambient?.68:.52,alpha))){
      if(ambient)staticCount++;else spellCount++
    }
  }
  function shadow(x:number,y:number,size:number){
    if(level==='low'){
      ctx.fillStyle='#090b11ab';ctx.beginPath();ctx.ellipse(x+2,y+1,size*.28,size*.10,0,0,Math.PI*2);ctx.fill()
    }else{
      ctx.drawImage(texture(),palette.length*CELL,0,CELL,CELL,Math.round(x-size*.44),Math.round(y-size*.24),Math.round(size*.95),Math.round(size*.53))
    }
  }
  function particles(fx:Readonly<Effect>){
    if(particleCount>=budget.particles||!budget.perEffect||fx.duration<=0)return
    const age=clamp(1-fx.life/fx.duration,0,1),x=fx.x-cameraX,y=fx.y-cameraY
    if(age>=.95||!visible(x,y,Math.min(110,fx.radius??36)))return
    if(fx.kind==='collect'&&!fx.major)return
    const ink=effectInk(fx),colors=inks[ink]
    const n=Math.min(budget.particles-particleCount,budget.perEffect+(fx.critical&&density<96?2:0))
    const seed=hash(Math.round(fx.x),Math.round(fx.y)),radius=clamp(fx.radius??(fx.critical?44:28),12,100)
    const fire=ink==='fire',ice=ink==='ice',steel=ink==='steel'
    for(let i=0;i<n;i++){
      const [dx,dy]=directions[(seed+i*5)&15],travel=radius*(.12+age*.82)*(.65+((seed>>>(i%12))&3)*.12)
      const px=Math.round(x+dx*travel),py=Math.round(y+dy*travel*.7-(fire?age*24:ice?age*7:age*6))
      if(!visible(px,py,3))continue
      ctx.globalAlpha=(1-age)*(.5+(i%3)*.13)
      ctx.fillStyle=colors[1];ctx.fillRect(px-1,py,fire?2:steel?4:3,fire?5:2)
      ctx.fillStyle=colors[0];ctx.fillRect(px,py-1,ice?1:2,ice?4:2)
      if(fx.critical&&i<3){ctx.fillRect(px-2,py,5,1)}
      particleCount++
    }
    ctx.globalAlpha=1
  }
  // A tiny foreground contact flash conveys a confirmed hit, never a large screen flash.
  function flash(fx:Readonly<Effect>){
    if(flashCount>=budget.flashes||(fx.kind!=='hit'&&fx.kind!=='kill')||fx.duration<=0)return
    if(density>=96&&!fx.critical&&!fx.major)return
    const elapsed=fx.duration-fx.life
    if(elapsed<0||elapsed>.11)return
    const x=Math.round(fx.x-cameraX),y=Math.round(fx.y-cameraY-10)
    if(!visible(x,y,6))return
    const alpha=ctx.globalAlpha,ink=effectInk(fx),size=fx.critical?5:3
    ctx.globalAlpha=.86*(1-elapsed/.11);ctx.fillStyle=inks[ink][1]
    ctx.fillRect(x-size,y-1,size*2+1,3);ctx.fillRect(x-1,y-size,3,size*2+1)
    ctx.fillStyle=inks[ink][0];ctx.fillRect(x-1,y-1,3,3)
    ctx.globalAlpha=alpha;flashCount++
  }
  function stats():GraphicsStats{return {staticLights:staticCount,spellLights:spellCount,particles:particleCount,fog:fogCount,flashes:flashCount}}
  return {start,fog,light,shadow,particles,flash,stats}
}
