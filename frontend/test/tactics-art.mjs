import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const browser = process.env.BROWSER_BIN || ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium'].find(existsSync)
assert(browser)
const vite=await createServer({configFile:false,server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const profile=mkdtempSync(join(tmpdir(),'tactics-art-'))
const child=spawn(browser,['--headless=new','--no-first-run','--disable-background-networking','--window-size=1200,800','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'})
let ws
try {
  const portFile=join(profile,'DevToolsActivePort')
  for(let i=0;i<100&&!existsSync(portFile);i++)await sleep(100)
  assert(existsSync(portFile),'Browser debugging unavailable')
  const port=Number(readFileSync(portFile,'utf8').split(/\r?\n/)[0])
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl)
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})})
  let id=0
  const pending=new Map()
  ws.addEventListener('message',e=>{const r=JSON.parse(e.data),p=pending.get(r.id);if(p){pending.delete(r.id);r.error?p.reject(Error(JSON.stringify(r.error))):p.resolve(r.result)}})
  const send=(method,params={})=>new Promise((resolve,reject)=>{const i=++id;pending.set(i,{resolve,reject});ws.send(JSON.stringify({id:i,method,params}))})
  await send('Page.enable')
  await send('Page.navigate',{url:origin+'/'})
  await sleep(1500)
  const result=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
    const {createMatch}=await import('/src/game/match.ts')
    const {createArenaRenderer}=await import('/src/game/arenaRenderer.ts')
    const {tacticalAtlas,tacticalRoles}=await import('/src/game/tacticalArt.ts')
    const {default:rules}=await import('/src/game/rules.json')
    const atlas=tacticalAtlas();const sheet=atlas.toDataURL();if(atlas.width!==384||atlas.height!==384)throw Error('Invalid atlas')
    const game=document.createElement('canvas');game.style.cssText='width:1100px;height:450px;display:block';document.body.replaceChildren(game)
    const img=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src})
    const actors=await img('/src/assets/crypt-actors.png'),drops=await img('/src/assets/crypt-upgrades.png')
    const m=createMatch(2,'mage',undefined,true,true,'crimsonCatacombs',true);m.position={x:1040,y:768};m.survival.elapsed=100
    const kinds=['slime','bat','guardian','cultist','elite','elite','elite','slime']
    const positions=[[-245,-60],[-170,-30],[-90,-60],[-20,-95],[125,-58],[230,85],[80,98],[-180,85]]
    tacticalRoles.forEach((role,i)=>{const [dx,dy]=positions[i],kind=kinds[i],c=rules.enemies[kind],e={x:m.position.x+dx,y:m.position.y+dy,kind,health:c.health,maxHealth:c.health,speed:c.speed,damage:c.damage,power:1,phase:.25,facing:dx>0?-1:1,tactics:{role,nextAt:101}};m.survival.enemies.push(e)})
    const [,,,,ram,bell,hex]=m.survival.enemies
    ram.tactics.cast={phase:'warning',until:101,target:{x:1040,y:710}}
    bell.tactics.cast={phase:'warning',until:101,target:{x:bell.x,y:bell.y}}
    hex.tactics.cast={phase:'warning',until:101,target:{x:1095,y:815}}
    const renderer=createArenaRenderer(game,actors,drops,'crimsonCatacombs');renderer.resize()
    const render=()=>renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false)
    render();const warning=game.toDataURL()
    ram.tactics.cast.phase='dash';bell.tactics.cast.phase='recovery';hex.tactics.cast.phase='zone';render();const active=game.toDataURL()
    return {sheet,warning,active}
  })()`})
  if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails))
  const data=result.result.value
  assert.notEqual(data.warning,data.active)
  for(const key of ['sheet','warning','active']){assert(data[key].startsWith('data:image/png;base64,'));const file=join(profile,key+'.png');writeFileSync(file,Buffer.from(data[key].split(',')[1],'base64'));console.log(file)}
  if(process.argv.includes('--export')){
    mkdirSync('art/enemies',{recursive:true});writeFileSync('art/enemies/tactics.png',Buffer.from(data.sheet.split(',')[1],'base64'))
    mkdirSync('../work',{recursive:true});for(const key of ['warning','active'])writeFileSync('../work/tactics-'+key+'.png',Buffer.from(data[key].split(',')[1],'base64'))
  }
  console.log('OK: real Canvas eight silhouettes, animated atlas, warning and active effects')
}finally{ws?.close();child.kill();await vite.close()}
