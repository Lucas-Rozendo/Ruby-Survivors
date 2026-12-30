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
const profile=mkdtempSync(join(tmpdir(),'mines-art-'))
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
    const {paintMine,paintMineProp,paintMineBridge}=await import('/src/game/mineArt.ts')
    const {mineBridges}=await import('/src/game/maps.ts')
    const {createMatch}=await import('/src/game/match.ts')
    const {createArenaRenderer}=await import('/src/game/arenaRenderer.ts')
    const map=getMap('abyssalMines')
    const canvas=document.createElement('canvas');canvas.width=map.width/2;canvas.height=map.height/2
    const ctx=canvas.getContext('2d');paintMine(ctx,map)
    const overview=canvas.toDataURL()
    const props=document.createElement('canvas');props.width=256;props.height=128
    const pc=props.getContext('2d');paintMineProp(pc,'oreWall',0,0,80,48,1);paintMineProp(pc,'boulder',80,0,64,48,2);paintMineBridge(pc,144,0,96,80,3)
    const propsData=props.toDataURL()
    const game=document.createElement('canvas');game.style.cssText='width: 1100px;height: 450px;display:block'
    document.body.replaceChildren(game)
    const img=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src})
    const actors=await img('/src/assets/crypt-actors.png'),drops=await img('/src/assets/crypt-upgrades.png')
    const m=createMatch(2,'mage',undefined,true,true,map.id);const b=mineBridges[0];m.position={x:b.x+b.width/2-40,y:b.y+b.height/2};m.survival.elapsed=1;m.survival.mine.crystals[0]={phase:'warning',until:120}
    const renderer=createArenaRenderer(game,actors,drops,map.id);renderer.resize()
    renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false)
    const warning=game.toDataURL()
    m.survival.elapsed=2;m.survival.mine.crystals[0]={phase:'burst',until:140};renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false)
    const strike=game.toDataURL()
    m.survival.mine.stabilized=true;m.survival.mine.cores=[true,true];renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false)
    const stable=game.toDataURL()
    m.position={x:1056,y:600};renderer.render(m,{previous:m.position,facing:1,aim:0,walking:false,animationTime:0,specialAngle:0},1,false)
    return {overview,props:propsData,warning,strike,stable,forge:game.toDataURL()}
  })()`})
  if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails))
  const data=result.result.value
  assert.notEqual(data.warning,data.strike);assert.notEqual(data.strike,data.stable)
  for(const key of ['overview','warning','strike','stable','forge','props']){
    assert(data[key].startsWith('data:image/png;base64,'))
    const file=join(profile,key+'.png');writeFileSync(file,Buffer.from(data[key].split(',')[1],'base64'));console.log(file)
  }
  if(process.argv.includes('--export')){
    mkdirSync('art/mines',{recursive:true})
    writeFileSync('art/mines/props.png',Buffer.from(data.props.split(',')[1],'base64'))
    mkdirSync('../work',{recursive:true})
    for(const key of ['overview','warning','strike','stable','forge'])writeFileSync('../work/mines-'+key+'.png',Buffer.from(data[key].split(',')[1],'base64'))
  }
  console.log('OK: real Canvas abyss, bridges, warning, blast, stabilized crystals, forge and reusable props')
}finally{ws?.close();child.kill();await vite.close()}
