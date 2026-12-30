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
const profile=mkdtempSync(join(tmpdir(),'golem-enhanced-art-'))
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
    const {obsidianAtlas}=await import('/src/game/obsidianGolemArt.ts')
    const {default:rules}=await import('/src/game/rules.json')
    const atlas=obsidianAtlas();const sheet=atlas.toDataURL();if(atlas.width!==576||atlas.height!==384)throw Error('Invalid atlas')
    const game=document.createElement('canvas');game.style.cssText='width:1100px;height:450px;display:block';document.body.replaceChildren(game)
    const img=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src})
    const actors=await img('/src/assets/crypt-actors.png'),drops=await img('/src/assets/crypt-upgrades.png')
    const m=createMatch(2,'mage',undefined,true,true,'crimsonCatacombs',true,true);m.position={x:1040,y:768};m.survival.elapsed=100
    const e={x:1165,y:755,kind:'golem',...rules.enemies.golem,maxHealth:rules.enemies.golem.health,power:1,phase:.25,facing:-1,golemEncounter:{phase:3,attackPhase:3,openFrom:Infinity,openUntil:-Infinity,hurtAt:-Infinity}};m.survival.enemies.push(e)
    const renderer=createArenaRenderer(game,actors,drops,'crimsonCatacombs');renderer.resize()
    const render=()=>renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false)
    e.golemCast={kind:'seismic',startedAt:99.4,strikeAt:100.45,center:{x:e.x,y:e.y},waveRadius:118,pulses:2,released:false};render();const warning=game.toDataURL()
    e.golemCast.released=true;m.survival.golemWaves=[{x:e.x,y:e.y,starts:99.65,ends:100.37,radius:118,damage:24,hit:false},{x:e.x,y:e.y,starts:100.29,ends:101.01,radius:118,damage:24,hit:false}];render();const wave=game.toDataURL()
    m.survival.golemWaves=[];e.golemCast={kind:'eruption',startedAt:99.2,strikeAt:100.2,center:{x:1040,y:768},extra:{x:1040,y:690},extra2:{x:1040,y:845},released:false};render();const eruption=game.toDataURL()
    e.golemCast={kind:'rock',startedAt:99.4,strikeAt:100.25,center:{x:1040,y:768},released:false};render();const rock=game.toDataURL()
    e.golemCast.released=true;e.golemEncounter.openFrom=99.8;e.golemEncounter.openUntil=101.2;render();const core=game.toDataURL()
    m.survival.enemies=[];m.combat.effects.push({x:e.x,y:e.y,kind:'kill',life:.4,duration:.8,defeated:'golem',golemEnhanced:true,facing:-1});render();const death=game.toDataURL()
    return {sheet,warning,wave,eruption,rock,core,death}
  })()`})
  if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails))
  const data=result.result.value
  const keys=['sheet','warning','wave','eruption','rock','core','death'];assert.equal(new Set(keys.map(key=>data[key])).size,keys.length)
  for(const key of keys){assert(data[key].startsWith('data:image/png;base64,'));const file=join(profile,key+'.png');writeFileSync(file,Buffer.from(data[key].split(',')[1],'base64'));console.log(file)}
  if(process.argv.includes('--export')){
    mkdirSync('art/golem',{recursive:true});writeFileSync('art/golem/obsidian.png',Buffer.from(data.sheet.split(',')[1],'base64'))
    mkdirSync('../work',{recursive:true});for(const key of keys.slice(1))writeFileSync('../work/golem-enhanced-'+key+'.png',Buffer.from(data[key].split(',')[1],'base64'))
  }
  console.log('OK: real Canvas Golem atlas, waves, eruption, rock, exposed core and death')
}finally{ws?.close();child.kill();await vite.close()}
