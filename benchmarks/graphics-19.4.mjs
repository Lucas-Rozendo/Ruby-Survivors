/** Actual rAF and Canvas 2D; local Edge/Chromium. Run from repo root. */
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'

const {build}=createRequire(new URL('../frontend/package.json',import.meta.url))('vite')
const browser=process.env.BROWSER_BIN||['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium'].find(existsSync)
assert(browser,'Browser unavailable')
const beforeArg=process.argv.indexOf('--before')
const before=beforeArg>=0?readFileSync(resolve(process.argv[beforeArg+1]),'utf8'):null
const virtual=resolve('frontend/src/game/.graphics-before.ts')
const result=await build({configFile:false,logLevel:'error',plugins:[{name:'comparison-renderer',resolveId(id){if(id==='virtual:graphics-before')return virtual},load(id){if(id===virtual)return before?before+'\nexport const hasBefore=true':'export {createArenaRenderer} from "./arenaRenderer";export const hasBefore=false'}}],
  build:{write:false,assetsInlineLimit:10000000,rollupOptions:{input:resolve('benchmarks/graphics-19.4.ts'),output:{inlineDynamicImports:true,format:'iife'}}}})
const app=(result.output||result[0].output).find(o=>o.type==='chunk').code
const dir=mkdtempSync(join(tmpdir(),'ruby-graphics-')),html=join(dir,'graphics.html'),profile=join(dir,'profile')
writeFileSync(html,'<!doctype html><meta charset="utf-8"><title>Ruby 19.4 benchmark</title><body style="margin:0;background:#11121a"><script>'+app.replaceAll('</script>','<\\/script>')+'</script>')
const proc=spawn(browser,['--headless=new','--no-first-run','--disable-background-networking','--window-size=1366,820','--enable-precise-memory-info','--js-flags=--expose-gc','--remote-debugging-port=0','--user-data-dir='+profile,pathToFileURL(html).href],{windowsHide:true,stdio:['ignore','ignore','pipe']})
let diagnostics='';proc.stderr.on('data',b=>{diagnostics=(diagnostics+b.toString()).slice(-1000)})
let ws
try{
  const portFile=join(profile,'DevToolsActivePort')
  for(let i=0;i<100&&!existsSync(portFile);i++)await sleep(100)
  assert(existsSync(portFile),diagnostics)
  const port=Number(readFileSync(portFile,'utf8').split(/\r?\n/)[0])
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(8000)})).json()
  const target=targets.find(t=>t.type==='page'&&t.url.includes('graphics.html'))??targets.find(t=>t.type==='page')
  assert(target)
  ws=new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((done,fail)=>{ws.addEventListener('open',done,{once:true});ws.addEventListener('error',fail,{once:true})})
  let seq=0
  const pending=new Map()
  ws.addEventListener('message',event=>{const d=JSON.parse(event.data),p=pending.get(d.id);if(p){pending.delete(d.id);clearTimeout(p.timer);d.error?p.reject(Error(JSON.stringify(d.error))):p.resolve(d.result)}})
  const send=(method,params={},timeout=120000)=>new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'))},timeout);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})
  await send('Runtime.enable')
  for(let i=0;i<100;i++){const r=await send('Runtime.evaluate',{expression:'typeof window.runGraphicsBenchmark',returnByValue:true});if(r.result.value==='function')break;await sleep(100)}
  const progress=setInterval(async()=>{try{const r=await send('Runtime.evaluate',{expression:'document.body.dataset.progress',returnByValue:true},5000);if(r.result.value)console.log(r.result.value)}catch{}},7000)
  let r
  try{r=await send('Runtime.evaluate',{expression:'window.runGraphicsBenchmark()',awaitPromise:true,returnByValue:true},150000)}finally{clearInterval(progress)}
  if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails))
  const {report,png,densePng}=r.result.value
  assert(report.results['500/high']?.length===2)
  const out='benchmarks/graphics-19.4.json'
  writeFileSync(out,JSON.stringify(report,null,2)+'\n')
  mkdirSync('work/graphics194',{recursive:true});writeFileSync('work/graphics194/scenes.png',Buffer.from(png,'base64'));writeFileSync('work/graphics194/dense.png',Buffer.from(densePng,'base64'))
  for(const [key,runs] of Object.entries(report.results)){
    const average=name=>runs.reduce((s,r)=>s+(r[name]??0),0)/runs.length
    console.log(key, 'FPS',average('fps').toFixed(2),'draw p95',average('drawP95Ms').toFixed(2),'peak heap MiB',average('heapPeakMiB').toFixed(2))
  }
  console.log('OK: budgets, all levels, immutable scene; '+out)
}finally{ws?.close();proc.kill()}
