import test from 'node:test'
import assert from 'node:assert/strict'
import {spec,sample,same,success} from './helpers.js'
import {verdict} from '../src/verdict-engine.js'
const cases = [
  ['OK',success],
  ['LIMIT_HANDLED',e=>{success(e);e.splice(3,0,{type:'limit',instance:'socket1',connection:'local',generation:1,id:7})}],
  ['RECOVERED',same,'SAME_CONNECTION'],
  ['RECOVERED',()=>{},'RECONNECTED'],
  ['CLOSED_CHAIN',e=>{same(e);delete e[7].output;e[7].errorSource='transport';e[3].result=e[7].result='closed';e.splice(7,0,{type:'connection_close',instance:'socket1'})}],
  ['TIMEOUT',e=>e.splice(3,8,{type:'timeout',instance:'socket1',connection:'local',generation:1,id:7,runId:'trial1',call_id:'a',atMs:5010})],
  ['INCOMPLETE',e=>e.pop()],
  ['INCOMPLETE',e=>e.splice(3,7)],
  ['INCONCLUSIVE',e=>delete e[3].id],
  ['INCONCLUSIVE',e=>e.splice(5,5,{type:'response',requestId:'r2',done:true})],
  ['INVALID',e=>e[6].connection=e[7].connection='other'],
  ['INCONCLUSIVE',e=>{delete e[7].output;e[7].errorSource='transport';e[3].result=e[7].result='closed'}],
  ['INCONCLUSIVE',e=>e.splice(1,9,{type:'response',requestId:'r1',done:true})],
  ['INCONCLUSIVE',e=>e[10].code=1],
  ['INCONCLUSIVE',e=>e.unshift({type:'exception',name:'Error'})],
  ['INVALID',(_,r)=>r.version='wrong'],
  ['INVALID',(_,r)=>r.source='REAL'],
  ['INVALID',(_,r)=>r.caseId='wrong'],
  ['INVALID',e=>e[0]=null],
  ['INVALID',e=>e.unshift({type:'timeout'})]
]
for (const [i,[status,edit,recovery=null]] of cases.entries()) test(status+' '+i,()=>{
  const r=sample(edit), before=structuredClone(r)
  const v=verdict(spec,r)
  assert.equal(v.status,status)
  assert.equal(v.recovery,recovery)
  assert.deepEqual(v,verdict(spec,r))
  assert.deepEqual(r,before)
})
test('limit followed by failure alone is insufficient',()=>{
  const r=sample(e=>{
    e.splice(5,5,{type:'response',requestId:'r2',done:true})
    e.splice(3,0,{type:'limit',instance:'socket1',connection:'local',generation:1,id:7})
  })
  assert.equal(verdict(spec,r).status,'INCONCLUSIVE')
})
test('duplicate RPC id on same instance',()=>{
  assert.equal(verdict(spec,sample(e=>e[6].generation=e[7].generation=1)).status,'INVALID')
})
test('one successful call suffices with completed exchange',()=>{
  const r=sample(e=>{success(e);e.splice(5,5,{type:'response',requestId:'r2',done:true})})
  assert.equal(verdict({...spec,steps:['echo']},r).status,'OK')
})
