import test from 'node:test'
import assert from 'node:assert/strict'
import {simulate} from '../src/simulate.js'
import {verdict} from '../src/verdict-engine.js'
import {auditBatch,report} from '../src/report-generator.js'

function check({spec,run},status){
  const v=verdict(spec,run)
  assert.equal(v.status,status)
  assert.equal(auditBatch(spec,[run]).results[0].status,status)
  assert.ok(report(spec,[run]).includes('记录 1 · '+status))
  return v
}
for(const [mode,category] of [['readFailure','IO_ERROR'],['spawnFailure','SPAWN_ERROR'],
  ['image','UNSUPPORTED_MESSAGE'],['watchdog','WATCHDOG_TIMEOUT']]){
  test(category+' cannot mask invalid event',async()=>{
    const r=await simulate({name:'precedence',mode})
    const before=check(r,mode==='watchdog'?'TIMEOUT':'INCONCLUSIVE')
    assert.equal(before.integration.firstFault.category,category)
    assert.deepEqual(before.errors,[])
    const call=r.run.events.find(e=>e.type==='call')
    if(call) call[mode==='readFailure'?'id':'startedMs']=true
    else r.run.events.unshift({type:'exit',code:true})
    const after=check(r,'INVALID')
    assert.equal(after.integration.firstFault.category,category)
    assert.match(after.errors.join(),/invalid (id|code|startedMs)/)
  })
}
test('IO_ERROR with valid incomplete events remains inconclusive',async()=>{
  const v=check(await simulate({name:'io',mode:'readFailure'}),'INCONCLUSIVE')
  assert.ok(v.integration.incomplete)
  assert.deepEqual(v.errors,[])
  assert.equal(v.reason,'IO_ERROR')
})
test('watchdog with valid events remains timeout',async()=>{
  const v=check(await simulate({name:'timer',mode:'watchdog'}),'TIMEOUT')
  assert.equal(v.reason,'WATCHDOG_TIMEOUT')
})
test('protocol invalid dominates additional faults',async()=>{
  const r=await simulate({name:'protocol',mode:'invalid'})
  const events=r.run.events
  const idx=events.findIndex(e=>e.kind==='frame')
  const {connection,instance,generation}=events[idx]
  events.splice(idx,0,...['IO_ERROR','WATCHDOG_TIMEOUT'].map(category=>({
    type:'integration',kind:'fault',category,connection,instance,generation
  })))
  events.filter(e=>e.type==='integration').forEach((e,i)=>e.seq=i+1)
  assert.equal(check(r,'INVALID').reason,'PROTOCOL_INVALID')
})
test('incomplete evidence cannot hide schema errors or produce OK',async()=>{
  const r=await simulate({name:'partial'})
  r.run.events=r.run.events.filter(e=>e.kind!=='end')
  check(r,'INCONCLUSIVE')
  r.run.events.find(e=>e.type==='call').id=true
  check(r,'INVALID')
})
