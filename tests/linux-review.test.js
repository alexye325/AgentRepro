import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import matrix from '../matrix.json' with {type:'json'}
import {review,unpack} from '../lab/review.mjs'
import {sha256} from '../src/evidence.js'
const load=id=>JSON.parse(fs.readFileSync(new URL('../stage/runs/'+id+'.json',import.meta.url)))
const t=matrix.runs[9]
test('24 distinct CLI trials match sealed logs, matrix, versions and observed feature flags',()=>{
  const ids=new Set(), sessions=new Set()
  const log=fs.readFileSync(new URL('../stage/run-log.txt',import.meta.url),'utf8')
  for(const row of matrix.runs){
    const file=fs.readFileSync(new URL('../stage/runs/'+row.id+'.json',import.meta.url))
    const r=JSON.parse(file)
    assert.ok(log.split('\n').some(l=>l.startsWith(row.id+' ')&&l.endsWith(sha256(file))))
    ids.add(r.uuid)
    const first=JSON.parse(unpack(r.stdout).toString().split('\n')[0])
    assert.ok(first.thread_id)
    sessions.add(first.thread_id)
    const result=review(row,r)
    assert.equal(result.sharing,String(row.version!=='0.172.0'&&row.sharing==='default'))
    assert.equal(result.steps[1].line,row.payloadBytes+73)
    assert.equal(result.steps[1].frame,row.payloadBytes+74)
    assert.equal(result.steps[1].cliTruncated,true)
    assert.ok(result.steps[1].apiTextBytes<row.payloadBytes)
    assert.equal(result.status,'THREE_OK_SAME_PROCESS')
  }
  assert.equal(ids.size,24)
  assert.equal(sessions.size,24)
})
test('tampered raw capture is rejected',()=>{
  const r=load(t.id)
  r.files.trace.sha256='0'.repeat(64)
  assert.throws(()=>review(t,r))
})
test('successful exit alone cannot prove a follow-up',()=>{
  const r=load(t.id)
  r.api.pop()
  assert.equal(review(t,r).status,'INCONCLUSIVE')
})
test('altered call ID breaks the association',()=>{
  const r=load(t.id)
  r.api[1].sent.call_id='call_3'
  assert.equal(review(t,r).status,'INCONCLUSIVE')
})
test('timeouts are separate from tool completion',()=>{
  const r=load(t.id)
  r.timeout=true
  assert.equal(review(t,r).status,'TIMEOUT')
})
