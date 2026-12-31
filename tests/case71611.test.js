import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {review,batch} from '../lab/review71611.mjs'
const dir='case71611/0.174.0'
const rows=batch(dir,'0.174.0')
for(const r of rows)test('71611 control '+r.id,()=>{
  assert.equal(r.status,r.id.startsWith('normal')?'NORMAL_CLEAN':'CHAIN_OBSERVED',r.reason)
  assert.ok(r.clean)
})
test('71611 controls never stand in for the target',()=>{
  assert.ok(batch(dir,'0.180.0').every(r=>r.status==='UNVERIFIED'))
})
const base=dir+'/SIGTERM-1'
const gate=fs.readFileSync(base+'.gate','utf8')
for(const [name,change] of Object.entries({
  pipe:r=>r.samples.find(s=>s.label==='second-returned').server.fd[0]='pipe:[0]',
  lostZombie:r=>r.samples.find(s=>s.label==='after-wrapper').wrapper=null,
  residual:r=>r.remaining.push('99'),
  missingClosure:r=>r.samples.find(s=>s.label==='after-server').server=r.samples[0].server
}))test('71611 incomplete '+name,()=>{
  const r=JSON.parse(fs.readFileSync(base+'.json'))
  change(r)
  assert.equal(review(r,gate).status,'INCONCLUSIVE')
})
for(const [name,change] of Object.entries({
  rpc:r=>r.http[2].body=r.http[1].body,
  wrongPid:r=>r.signals[1].pid=r.pid,
  signal:r=>r.signals[0].signal='SIGKILL',
  digest:r=>r.files.tree.sha256='invalid',
  version:r=>r.actual='codex-cli 0.180.0'
}))test('71611 rejects '+name,()=>{
  const r=JSON.parse(fs.readFileSync(base+'.json'))
  change(r)
  assert.throws(()=>review(r,gate))
})
