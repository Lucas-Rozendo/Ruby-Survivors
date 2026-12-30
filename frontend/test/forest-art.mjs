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
const profile=mkdtempSync(join(tmpdir(),'forest-art-'))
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
    const {getMap}=await import('/src/game/maps.ts')
    const {paintForest,paintForestProp}=await import('/src/game/forestArt.ts')
    const {createMatch}=await import('/src/game/match.ts')
    const {createArenaRenderer}=await import('/src/game/arenaRenderer.ts')
    const map=getMap('cursedForest')
    const canvas=document.createElement('canvas');canvas.width=map.width/2;canvas.height=map.height/2
    const ctx=canvas.getContext('2d');paintForest(ctx,map)
    const overview=canvas.toDataURL()
    const props=document.createElement('canvas');props.width=256;props.height=128
    const pc=props.getContext('2d');paintForestProp(pc,'canopy',0,0,80,64,1);paintForestProp(pc,'canopy',80,0,80,64,2);paintForestProp(pc,'canopy',160,0,80,64,0);paintForestProp(pc,'rootwood',0,64,96,32,1);paintForestProp(pc,'rootwood',96,64,32,64,2);paintForestProp(pc,'thicket',128,64,48,32,3)
    const propsData=props.toDataURL()
    const game=document.createElement('canvas');game.style.cssText='width: 1100px;height: 450px;display:block'
    document.body.replaceChildren(game)
    const img=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src})
    const actors=await img('/src/assets/crypt-actors.png'),drops=await img('/src/assets/crypt-upgrades.png')
    const m=createMatch(2,'mage',undefined,true,true,map.id);m.position={x:1040,y:320};m.survival.elapsed=5.2
    const renderer=createArenaRenderer(game,actors,drops,map.id);renderer.resize()
    renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false)
    const warning=game.toDataURL()
    m.survival.elapsed=6.4;renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false)
    const strike=game.toDataURL()
    m.survival.forest.purified[0]=true;renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false)
    const purified=game.toDataURL()
    return {overview,props:propsData,warning,strike,purified}
  })()`})
  if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails))
  const data=result.result.value
  assert.notEqual(data.warning,data.strike);assert.notEqual(data.strike,data.purified)
  for(const key of ['overview','warning','strike','purified','props']){
    assert(data[key].startsWith('data:image/png;base64,'))
    const file=join(profile,key+'.png');writeFileSync(file,Buffer.from(data[key].split(',')[1],'base64'));console.log(file)
  }
  if(process.argv.includes('--export')){
    mkdirSync('art/forest',{recursive:true})
    writeFileSync('art/forest/props.png',Buffer.from(data.props.split(',')[1],'base64'))
    mkdirSync('../work',{recursive:true})
    for(const key of ['overview','warning','strike','purified'])writeFileSync('../work/forest-'+key+'.png',Buffer.from(data[key].split(',')[1],'base64'))
  }
  console.log('OK: real Canvas terrain, player, warning, active thorns, purified totem and reusable props')
}finally{ws?.close();child.kill();await vite.close()}
