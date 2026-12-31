/** Real Canvas 2D, no dev server or remote debugger. Run from frontend. */
import assert from 'node:assert/strict'
import { build } from 'vite'
import { spawnSync } from 'node:child_process'
import { existsSync,mkdtempSync,writeFileSync,mkdirSync,readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const browser=process.env.BROWSER_BIN||['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium'].find(existsSync)
assert(browser,'Browser unavailable')
const dir=mkdtempSync(join(tmpdir(),'scenery-art-'))
const result=await build({logLevel:'error',build:{write:false,assetsInlineLimit:10000000,rollupOptions:{input:resolve('test/scenery-art.ts'),output:{inlineDynamicImports:true,format:'iife'}}}})
const js=(result.output||result[0].output).find(o=>o.type==='chunk').code
const html=join(dir,'scene.html')
writeFileSync(html,'<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#101019}canvas{display:block;image-rendering:pixelated}</style><body><script>'+js.replaceAll('</script>','<\\/script>')+'</script>')
const base=['--headless','--disable-gpu','--no-first-run','--disable-background-networking','--window-size=1510,1060','--virtual-time-budget=15000']
let data=''
// A headless process can finish its virtual clock before asynchronous image decoding.
// Retry only this incomplete load, not a failed scene assertion.
for(let attempt=0;attempt<2;attempt++){
  const dump=spawnSync(browser,[...base,'--user-data-dir='+join(dir,'dom'+attempt),'--dump-dom',pathToFileURL(html).href],{encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024,timeout:60000})
  assert.equal(dump.status,0,dump.error?.message||dump.stderr);data=dump.stdout
  if(data.includes('data-scenes=')||data.match(/<body[^>]*data-error=/)||!data.includes('data-check='))break
}
assert(!data.match(/<body[^>]*data-error=/),'Canvas scene failed')
assert(data.includes('data-check="six deterministic backgrounds; six animated lights"'))
assert(data.includes('data-scenes="six rendered scenes; match immutable"'))
function extract(key){const m=data.match(new RegExp('data-'+key+'="([A-Za-z0-9+/=]+)"'));assert(m,key);return Buffer.from(m[1],'base64')}
writeFileSync(join(dir,'overview.png'),extract('overview'))
const shot=join(dir,'scenes.png')
const capture=spawnSync(browser,[...base,'--user-data-dir='+join(dir,'capture'),'--screenshot='+shot,pathToFileURL(html).href],{windowsHide:true,timeout:60000})
assert.equal(capture.status,0,capture.error?.message);assert(existsSync(shot))
if(process.argv.includes('--export')){
  for(const [key,p] of [['ground','art/cemetery/ground.png'],['forest','art/forest/props.png'],['mine','art/mines/props.png']])writeFileSync(p,extract(key))
  mkdirSync('../work/scenery193',{recursive:true})
  writeFileSync('../work/scenery193/overview.png',extract('overview'))
  writeFileSync('../work/scenery193/scenes.png',readFileSync(shot))
}
console.log('OK: 6 deterministic pixel terrains; 6 animated light sets; 6 real Canvas renders without match mutation. '+shot)
