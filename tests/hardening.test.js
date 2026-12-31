import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sample,spec} from './helpers.js'
import {replay,sha256} from '../src/evidence.js'
import {verdict} from '../src/verdict-engine.js'
import {auditBatch,report} from '../src/report-generator.js'
const bytes=readFileSync(new URL('../cases/synthetic/cases.json',import.meta.url))
const batch={...spec,repeat:2}
test('replay identity generated locally and duplicate nonce rejected despite different trace',()=>{
  const a=replay(bytes,sample()).run
  const b=structuredClone(a)
  b.runId='other'
  b.events[0].requestId=b.events[1].requestId='new'
  const v=auditBatch(batch,[a,b])
  assert.equal(v.results[1].status,'INVALID')
  assert.equal(v.complete,false)
  assert.equal(a.identity.caseFileSha256,sha256(bytes))
  assert.match(a.identity.binarySha256,/^[a-f0-9]{64}$/)
  assert.match(a.identity.environmentFingerprint,/^[a-f0-9]{64}$/)
  assert.equal(auditBatch(spec,[a]).independenceVerified,false)
  assert.equal(auditBatch(spec,[sample()]).complete,false)
})
test('changing nonce, runId and timestamps does not establish independence',()=>{
  const a=replay(bytes,sample()).run
  const b=replay(bytes,a).run
  assert.notEqual(a.identity.executionNonce,b.identity.executionNonce)
  b.runId='other'
  for(const e of b.events) if(e.type==='call') e.startedMs+=100
  assert.equal(auditBatch(batch,[a,b]).results[1].status,'INVALID')
})
test('generation without open or close cannot establish recovery',()=>{
  for(const index of [2,7,8]){
    const r=sample()
    r.events.splice(index,1)
    assert.equal(verdict(spec,r).status,'INCONCLUSIVE')
  }
  const r=sample()
  r.events=r.events.filter(e=>!e.type.startsWith('connection_'))
  assert.equal(verdict(spec,r).status,'INCONCLUSIVE')
})
test('unknown, absent and business error sources',()=>{
  for(const source of ['unknown','tool',undefined]){
    const r=sample()
    const ret=r.events[4]
    if(source) ret.errorSource=source
    else delete ret.errorSource
    if(source==='tool') ret.result='tool_error'
    const v=verdict(spec,r)
    assert.equal(v.status,'INCONCLUSIVE')
    assert.equal(v.calls[0].errorSource,source??'unknown')
  }
})
test('collector claims unsupported and mixed sources rejected',()=>{
  const r=sample()
  r.source='COLLECTOR'
  assert.equal(verdict(spec,r).status,'INCONCLUSIVE')
  r.events[2].source='SYNTHETIC'
  assert.equal(verdict(spec,r).status,'INVALID')
  r.source='SYNTHETIC'
  r.events[2].source='COLLECTOR'
  assert.equal(verdict(spec,r).status,'INVALID')
})
test('report suppresses payloads, identifiers, paths and invalid raw fields while preserving links',()=>{
  const secret='sk-FAKE_TEST_TOKEN'
  const payload=secret+' /home/private/key'
  const r=sample()
  r.caseId=r.runId=secret
  for(const e of r.events){
    if(e.payload) e.payload=payload
    if(e.output) e.output=payload
    if(e.requestId==='r1') e.requestId=secret
  }
  const n=Buffer.byteLength(payload)
  const md=report({...spec,id:secret,requestPayloadBytes:n,responsePayloadBytes:n},
    [r,{...r,password:secret,token:payload}])
  assert.ok(!md.includes(secret) && !md.includes('/home/private'))
  assert.match(md,/request (requestId\d+)\n1 response \1 /)
  assert.match(md,/call .* (instance\d+) (rpc\d+)\n4 return connection\d+ \1 \2 /)
  assert.match(md,/RECONNECTED/)
  assert.equal(r.events[3].payload,payload)
})
test('batch checks hashes and distinguishes completeness from trusted provenance',()=>{
  const a=replay(bytes,sample()).run
  const b=structuredClone(a)
  b.runId='fresh'
  b.identity.executionNonce='different'
  b.events[0].requestId=b.events[1].requestId='other'
  const result=auditBatch(batch,[a,b])
  assert.equal(result.complete,true)
  assert.equal(result.independenceVerified,false)
  b.identity.caseFileSha256='0'.repeat(64)
  assert.equal(auditBatch(batch,[a,b]).complete,false)
  b.identity.caseFileSha256='malformed'
  assert.equal(verdict(spec,b).status,'INVALID')
})
test('process exit cannot replace a connection close',()=>{
  const r=sample()
  r.events[7]={type:'exit',code:0}
  assert.equal(verdict(spec,r).status,'INVALID')
})
