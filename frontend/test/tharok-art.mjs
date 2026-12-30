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
const profile=mkdtempSync(join(tmpdir(),'tharok-art-'))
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
    const {tharokAtlas}=await import('/src/game/tharokArt.ts')
    const {createTharok}=await import('/src/game/tharok.ts')
    const atlas=tharokAtlas();const sheet=atlas.toDataURL();if(atlas.width!==576||atlas.height!==288)throw Error('Invalid atlas')
    const game=document.createElement('canvas');game.style.cssText='width:1100px;height:450px;display:block';document.body.replaceChildren(game)
    const img=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src})
    const actors=await img('/src/assets/crypt-actors.png'),drops=await img('/src/assets/crypt-upgrades.png')
    const m=createMatch(2,'mage',undefined,true,true,'cursedForest',true,true,true);m.position={x:1040,y:944};m.survival.elapsed=100
    const e={x:1120,y:940,kind:'golem',health:390,maxHealth:740,speed:68,damage:24,power:1,phase:.25,facing:-1,tharok:createTharok()};m.survival.enemies.push(e)
    const renderer=createArenaRenderer(game,actors,drops,'cursedForest');renderer.resize()
    const render=()=>{renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false);return game.toDataURL()}
    const cast={origin:{x:e.x,y:e.y},angle:3.09,started:99.4,strike:100.45,end:100.59,spots:[],hit:false,phase:2}
    e.tharok.cast={...cast,kind:'branch'};const branch=render()
    const spots=[{x:1070,y:942,at:100.45,until:100.67},{x:1014,y:945,at:100.69,until:100.91},{x:958,y:948,at:100.93,until:101.15}]
    e.tharok.cast={...cast,kind:'roots',spots,end:101.15};const roots=render()
    const thornsSpots=[{x:1040,y:944,at:100.45,until:102},{x:1040,y:1018,at:100.45,until:102}]
    e.tharok.cast={...cast,kind:'thorns',spots:thornsSpots,end:102};const thorns=render()
    m.survival.elapsed=100.6;const impact=render()
    m.survival.elapsed=102.1;e.tharok.openUntil=103.4;const open=render()
    m.survival.enemies=[];m.combat.effects.push({x:e.x,y:e.y,kind:'kill',life:.4,duration:.8,defeated:'golem',tharok:true,facing:-1});const death=render()
    return {sheet,branch,roots,thorns,impact,open,death}
  })()`})
  if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails))
  const data=result.result.value
  const keys=['sheet','branch','roots','thorns','impact','open','death'];assert.equal(new Set(keys.map(key=>data[key])).size,keys.length)
  for(const key of keys){assert(data[key].startsWith('data:image/png;base64,'));const file=join(profile,key+'.png');writeFileSync(file,Buffer.from(data[key].split(',')[1],'base64'));console.log(file)}
  if(process.argv.includes('--export')){
    mkdirSync('art/tharok',{recursive:true});writeFileSync('art/tharok/actors.png',Buffer.from(data.sheet.split(',')[1],'base64'))
    mkdirSync('../work',{recursive:true});for(const key of keys.slice(1))writeFileSync('../work/tharok-'+key+'.png',Buffer.from(data[key].split(',')[1],'base64'))
  }
  console.log('OK: real Canvas Tharok atlas, branch, roots, thorns, impact, vulnerability and death')
}finally{ws?.close();child.kill();await vite.close()}


