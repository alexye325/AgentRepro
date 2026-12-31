import test from 'node:test'
import assert from 'node:assert/strict'
import {verdict} from '../src/verdict-engine.js'
import {auditBatch,report} from '../src/report-generator.js'

// Independent fixture. No shared sample, builders or production constants.
const spec = {schema:2,id:'probe',version:'synthetic-v1',fixture:'echo',steps:['echo','echo'],
  repeat:2,timeoutMs:100,payloadBytes:4}
const link = {instance:'s',connection:'c',generation:1}
function trial(runId='one') {
  const events = [{type:'connection_open',instance:'s'},{type:'request',requestId:'q0'}]
  for (const i of [0,1]) {
    const call_id = 'tool'+i
    events.push({type:'response',requestId:'q'+i,call_id,tool:'echo'},
      {type:'call',...link,id:i,call_id,tool:'echo',payload:'🌊',startedMs:10+i},
      {type:'return',...link,id:i,result:'ok',output:'🌊'},
      {type:'request',requestId:'q'+(i+1),call_id})
  }
  events.push({type:'response',requestId:'q2',done:true},{type:'exit',code:0})
  return {source:'SYNTHETIC',version:'synthetic-v1',caseId:'probe',runId,
    instances:[{...link,openedFor:'tool0'}],events}
}
const status = r=>verdict(spec,r).status
test('tool failure cannot establish transport recovery',()=>{
  const r=trial(), ret=r.events[4]
  delete ret.output
  ret.result='tool_error'
  assert.equal(status(r),'INCONCLUSIVE')
  ret.errorSource='transport';ret.result='transport_error'
  assert.equal(verdict(spec,r).recovery,'SAME_CONNECTION')
  ret.result='failed'
  assert.equal(status(r),'INVALID')
})
test('UTF-8 bytes and returned content must match',()=>{
  assert.equal(status(trial()),'OK')
  for(const text of ['x','🌊!','xxxx',undefined]) {
    const r=trial()
    r.events[3].payload=text
    assert.equal(status(r),'INVALID')
  }
  const r=trial()
  delete r.events[8].output
  assert.equal(status(r),'INVALID')
})
test('generation claims cannot substitute for registered instance',()=>{
  for(const edit of [r=>r.instances=[],r=>r.instances[0].openedFor='tool1',
    r=>r.events[8].instance='foreign',r=>r.events[7].generation=r.events[8].generation=2,
    r=>r.instances.push({...link,instance:'alternate',openedFor:'tool1'})]){
    const r=trial()
    edit(r)
    assert.equal(status(r),'INVALID')
  }
})
test('early final, tool substitution and unplanned calls',()=>{
  const r=trial()
  assert.equal(verdict({...spec,steps:['echo']},r).status,'INVALID')
  r.events.splice(6,4,{type:'response',requestId:'q1',done:true})
  r.events.splice(7,1)
  assert.equal(status(r),'INCONCLUSIVE')
  r.events[3].tool='other'
  assert.equal(status(r),'INVALID')
})
test('duplicate IDs and renamed replays fail batch completeness',()=>{
  for(const b of [trial(),trial('two')]) {
    if(b.runId==='one') b.events[3].startedMs=1
    else b.events[3]=Object.fromEntries(Object.entries(b.events[3]).reverse())
    const runs=[trial(),b]
    assert.equal(auditBatch(spec,runs).complete,false)
    assert.match(report(spec,runs),/duplicate of #1/)
  }
  const b=trial('two')
  b.events[3].startedMs=1
  assert.equal(auditBatch(spec,[trial(),b]).complete,false)
})
const timeout={type:'timeout',...link,id:0,call_id:'tool0',runId:'one',atMs:110}
test('only pending matching call at deadline can time out',()=>{
  for(const patch of [{},{atMs:109},{runId:'other'},{instance:'x'},{generation:2},{id:'0'},{call_id:'tool1'}]){
    const r=trial()
    r.events.splice(4,8,{...timeout,...patch})
    assert.equal(status(r),Object.keys(patch).length?'INVALID':'TIMEOUT')
  }
})
test('orphan, duplicate and post-completion timeout rejected',()=>{
  for(const i of [0,5,11]){
    const r=trial()
    r.events.splice(i,11,timeout)
    assert.equal(status(r),'INVALID')
  }
  const r=trial()
  r.events.splice(4,8,timeout,timeout)
  assert.equal(status(r),'INVALID')
})
test('unused registry entry contradicts completed trace',()=>{
  const r=trial()
  r.instances.push({...link,generation:2,instance:'new',openedFor:'never'})
  assert.equal(status(r),'INVALID')
})
