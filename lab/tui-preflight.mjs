import {readFileSync,statSync,accessSync,constants} from 'node:fs'
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const base='case71611/tui/'
export const pins={
  archive:'5e71d014a798f154f0bf569f7b3b580b6506ddc3981fadbe8c7947c9bb8ea008',
  binary:'046cfe6da4cb02263537141873d63f8a7b457062aabc4a47d99a08c37ccec51b'
}
export function verifyProbe(asset,log,gate,extraction){
  assert.equal(asset.digest,'sha256:'+pins.archive)
  assert.equal(asset.browser_download_url,'https://github.com/openai/codex/releases/download/rust-v0.180.0/codex-x86_64-unknown-linux-musl.tar.gz')
  assert.equal(asset.size,127284127)
  assert.equal(extraction.trim(),'archive '+pins.archive+'\ncodex-x86_64-unknown-linux-musl 317412152 '+pins.binary)
  const info=JSON.parse(log.split('\n')[0])
  assert.equal(info.actual,'codex-cli 0.180.0')
  assert.deepEqual(info.flags,['--disable','daemon_auto_start','--no-alt-screen'])
  assert.match(info.default,/^daemon_auto_start\s+stable\s+true$/)
  assert.match(info.disabled,/^daemon_auto_start\s+stable\s+false$/)
  assert.match(log,/^\s+--no-alt-screen\s*$/m)
  const [b,p]=gate.trim().split('\n').map(JSON.parse)
  assert.equal(b.version,'0.180.0')
  assert.deepEqual(Object.keys(b.interfaces),['lo'])
  assert.equal(p.egress,'ENETUNREACH')
  assert.ok(p.loopback.responded&&p.loopback.released&&p.loopback.address==='127.0.0.1')
  return info
}
export function recorded(){
  const read=name=>readFileSync(base+name,'utf8')
  return verifyProbe(JSON.parse(read('asset.json')),read('probe.txt'),read('probe.gate'),read('extract.txt'))
}
async function inspect(file,pin){
  try{
    if(!statSync(file).isFile())return 'NOT_FILE'
    if(file.endsWith('/tmux')||file.endsWith('/codex')||file.endsWith('/npmwrap.sh'))accessSync(file,constants.X_OK)
    if(pin){
      const hash=createHash('sha256')
      for await(const b of createReadStream(file))hash.update(b)
      return hash.digest('hex')===pin?'VERIFIED':'MISMATCH'
    }
    if(file.endsWith('/tmux'))accessSync(file,constants.X_OK)
    return 'PRESENT_UNREVIEWED'
  }catch(e){return e.code}
}
export async function preflight(){
  const inputs={}
  const originals=readFileSync(base+'original.sha256','utf8').trim().split('\n').map(l=>l.split('  ').reverse())
  assert.equal(originals.length,4)
  for(const [path,pin] of [
    ['targets/0.180.0/cli.tgz',pins.archive],['targets/0.180.0/codex',pins.binary],
    ['targets/tmux/usr/bin/tmux','2967b531cb415b19afbc153bc19eff1c2e461726781a36c27c855a166bb36d4b'],
    ...originals
  ])inputs[path]=await inspect(path,pin)
  const required=Object.entries(inputs)
  const ready=required.every(([,s])=>s==='VERIFIED')
  return {probe:recorded(),inputs,status:ready?'READY':'BLOCKED',scope:'input inventory only; isolation launcher checks pinned hashes'}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const check=await preflight()
  console.log(JSON.stringify(check,null,2))
  process.exitCode=check.status==='READY'?0:2
}
