import { mapIds,getMap,mineBridges } from '../src/game/maps'
import { freeAt } from '../src/game/mapCollision'
import { paintClassicArena,drawSceneryLights } from '../src/game/sceneryArt'
import { paintCemetery,createCemeteryGroundAtlas } from '../src/game/cemeteryArt'
import { paintForest,paintForestProp } from '../src/game/forestArt'
import { paintMine,paintMineProp,paintMineBridge } from '../src/game/mineArt'
import { paintCatacombs } from '../src/game/catacombArt'
import { paintTileMap } from '../src/game/mapArt'
import { loadHeroes } from '../src/game/heroArt'
import { loadActors } from '../src/game/actorArt'
import { loadRareCrystalArt } from '../src/game/dropArt'
import { createArenaRenderer } from '../src/game/arenaRenderer'
import { createMatch } from '../src/game/match'
function canvas(w:number,h:number){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const painters=[paintClassicArena,paintTileMap,paintCemetery,paintForest,paintMine,paintCatacombs]
const forest=canvas(256,128),fc=forest.getContext('2d')!
paintForestProp(fc,'canopy',0,0,80,64,1);paintForestProp(fc,'canopy',80,0,80,64,2);paintForestProp(fc,'canopy',160,0,80,64,0);paintForestProp(fc,'rootwood',0,64,96,32,1);paintForestProp(fc,'rootwood',96,64,32,64,2);paintForestProp(fc,'thicket',128,64,48,32,3)
const mine=canvas(256,128),mc=mine.getContext('2d')!
paintMineProp(mc,'oreWall',0,0,80,48,1);paintMineProp(mc,'boulder',80,0,64,48,2);paintMineBridge(mc,144,0,96,80,3)
document.body.setAttribute('data-ground',createCemeteryGroundAtlas().toDataURL().split(',')[1])
document.body.setAttribute('data-forest',forest.toDataURL().split(',')[1])
document.body.setAttribute('data-mine',mine.toDataURL().split(',')[1])
const overview=canvas(1120,1000),oc=overview.getContext('2d')!;oc.imageSmoothingEnabled=false
oc.fillStyle='#11121a';oc.fillRect(0,0,1120,1000)
const names=['Cripta Rubra','Claustro das Cinzas','Cemitério dos Condenados','Floresta das Raízes Malditas','Minas do Rubi Abissal','Catacumbas do Culto Rubro']
for(let i=0;i<mapIds.length;i++){
  const map=getMap(mapIds[i]),a=canvas(map.width/2,map.height/2),b=canvas(a.width,a.height),ac=a.getContext('2d')!
  painters[i](ac,map);painters[i](b.getContext('2d')!,map)
  if(a.toDataURL()!==b.toDataURL())throw Error('nondeterministic '+map.id)
  const temp=canvas(a.width*2,a.height*2),tc=temp.getContext('2d')!
  let frames=new Set<string>()
  for(let t=0;t<4;t++){tc.clearRect(0,0,temp.width,temp.height);drawSceneryLights(tc,a,t/7,0,0);frames.add(temp.toDataURL())}
  if(frames.size<2)throw Error('no animated lights '+map.id)
  const x=(i%2)*560,y=Math.floor(i/2)*330
  oc.fillStyle='#dfd8c8';oc.font='16px sans-serif';oc.fillText(names[i],x+8,y+20)
  const scale=Math.min(544/a.width,304/a.height)
  oc.drawImage(a,x+8,y+26,Math.floor(a.width*scale),Math.floor(a.height*scale))
}
document.body.append(overview)
document.body.setAttribute('data-check','six deterministic backgrounds; six animated lights')
async function main(){
  const [heroes,actors,drops]=await Promise.all([loadHeroes(),loadActors(),loadRareCrystalArt()])
  const sheet=canvas(1500,990),ctx=sheet.getContext('2d')!;ctx.imageSmoothingEnabled=false;ctx.fillStyle='#11121a';ctx.fillRect(0,0,1500,990)
  for(let i=0;i<mapIds.length;i++){
    const id=mapIds[i],map=getMap(id)
    const m=createMatch(42,'mage',undefined,true,true,id,true,true)
    if(id==='condemnedCemetery')m.position={x:1040,y:364}
    if(id==='cursedForest'){m.position={x:1040,y:320};m.survival.elapsed=5.2}
    if(id==='abyssalMines'){const b=mineBridges[0];m.position={x:b.x+b.width/2-40,y:b.y+b.height/2};m.survival.elapsed=1;m.survival.mine!.crystals[0]={phase:'warning',until:120}}
    if(id==='crimsonCatacombs'){m.position={x:464,y:600};m.survival.elapsed=4.8}
    for(let j=0;j<16;j++){
      const x=m.position.x-220+(j%8)*55,y=m.position.y-95+Math.floor(j/8)*170
      if(!freeAt(map,{x,y},15))continue
      m.survival.enemies.push({x,y,kind:j%3===0?'guardian':j%3===1?'slime':'bat',health:10,maxHealth:10,speed:0,damage:0,power:1,phase:.5,facing:1})
    }
    const game=canvas(738,303);game.getContext("2d")!.imageSmoothingEnabled=false
    const renderer=createArenaRenderer(game,actors,drops,id,heroes)
    const snapshot=JSON.stringify(m)
    renderer.render(m,{previous:m.position,aim:0,facing:1,walking:true,movementAngle:0,animationTime:.2,specialAngle:0},1,false)
    if(JSON.stringify(m)!==snapshot)throw Error('render mutated match '+id)
    const x=(i%2)*750,y=Math.floor(i/2)*330
    ctx.fillStyle='#dfd8c8';ctx.font='16px sans-serif';ctx.fillText(names[i],x+6,y+18);ctx.drawImage(game,x+6,y+23)
  }
  document.body.replaceChildren(sheet);document.body.setAttribute('data-scenes','six rendered scenes; match immutable')
  document.body.setAttribute('data-overview',overview.toDataURL().split(',')[1])
}
main().catch(e=>{document.body.setAttribute('data-error',String(e));document.body.textContent=String(e)})


