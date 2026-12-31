import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {recorded,verifyProbe} from '../lab/tui-preflight.mjs'
const read=file=>readFileSync('case71611/tui/'+file,'utf8')
test('71611 target release and isolated CLI feature probe',()=>{
  assert.equal(recorded().actual,'codex-cli 0.180.0')
})
for(const [name,index,from,to] of [
  ['archive digest',0,'5e71d014','00000000'],
  ['binary digest',3,'046cfe6d','00000000'],
  ['version substitution',1,'0.180.0','0.174.0'],
  ['daemon still enabled',1,'false','true'],
  ['missing flag',1,'--no-alt-screen','--other'],
  ['network gate',2,'ENETUNREACH','CONNECTED']
])test('71611 probe rejects '+name,()=>{
  const args=['asset.json','probe.txt','probe.gate','extract.txt'].map(read)
  args[index]=args[index].replace(from,to)
  args[0]=JSON.parse(args[0])
  assert.throws(()=>verifyProbe(...args))
})
import {batchTui,reviewTui} from '../lab/review-tui71611.mjs'
import {sha256} from '../src/evidence.js'
test('exact upstream scripts, wrapper and config',{skip:existsSync('case71611/tui/original/issue.md')?false:'Unlicensed Issue fixtures excluded from public distribution'},()=>{
  const blocks=[...read('original/issue.md').matchAll(/\x60{3}\w+\n([\s\S]*?)\x60{3}/g)]
  assert.equal(blocks.length,3)
  for(const [i,n] of ['fake_mcp.py','npmwrap.sh','config.toml'].entries())
    assert.equal(read('original/'+n),blocks[i][1])
  for(const line of read('original.sha256').trim().split('\n')){
    const [hash,path]=line.split('  ')
    assert.equal(sha256(readFileSync(path)),hash)
  }
})
const rows=batchTui()
for(const r of rows)test('TUI isolated evidence '+r.id,()=>{
  assert.equal(r.status,r.id.startsWith('normal')?'NORMAL_CLEAN':'CHAIN_OBSERVED',r.reason)
  assert.ok(read('run.log').includes(r.id+' captured '+r.sha256))
  if(!r.id.startsWith('normal')){
    assert.equal(r.wrapperAfter,'absent')
    assert.deepEqual(r.pipesAfter,[])
  }
})
for(const [name,change] of Object.entries({
  version:r=>r.actual='codex-cli 0.174.0',
  exec:r=>r.args[1]='exec',
  wrongPipe:r=>r.samples.find(s=>s.label==='turn-2').cli.fd={},
  noZombie:r=>r.samples.find(s=>s.label==='after-wrapper').wrapper=null,
  reusedPid:r=>r.samples[1].child.start='1',
  wrongSignal:r=>r.signals[0].pid=r.pid,
  lostOutput:r=>r.http.pop(),
  hiddenRestart:r=>r.fake+=r.fake.split('\n')[0]+'\n',
  swapped:r=>r.http.filter(h=>h.kind==='output')[1].body=r.http.filter(h=>h.kind==='output')[0].body,
  stale:r=>r.samples.at(-1).child=r.samples[0].child
}))test('TUI rejects '+name,()=>{
  const r=JSON.parse(read('runs/SIGKILL-1.json'))
  change(r)
  assert.throws(()=>reviewTui(r,read('runs/SIGKILL-1.gate')))
})
