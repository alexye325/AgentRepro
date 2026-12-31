import test from 'node:test'
import assert from 'node:assert/strict'
import {measureResponse, responseFrame, wouldExceedLineLimit, MAX_MCP_STDIO_LINE_BYTES} from '../src/evidence.js'
import {verdict} from '../src/verdict-engine.js'

for (const [n,expected] of [[8388607,false],[8388608,false],[8388609,true]]) {
  test('serialized LF-free line '+n,()=>{
    assert.equal(MAX_MCP_STDIO_LINE_BYTES,8388608)
    const envelope=Buffer.byteLength('{"jsonrpc":"2.0","id":7,"result":{"content":[{"type":"text","text":""}]}}')
    const text='x'.repeat(n-envelope)
    const frame=responseFrame(7,text)
    const m=measureResponse(7,text)
    assert.equal(frame.indexOf(10),n)
    assert.equal(m.responsePayloadBytes,n-envelope)
    assert.equal(m.responseLineBytes,n)
    assert.equal(m.responseFrameBytes,n+1)
    assert.equal(wouldExceedLineLimit(n,0,8388608),expected)
    assert.equal(wouldExceedLineLimit(n-123,123),expected)
    console.log('payload',m.responsePayloadBytes,'line',n,'frame',m.responseFrameBytes,'exceeds',expected)
  })
}
test('escaped LF in Unicode body is not a delimiter',()=>{
  const body='水\n'
  const m=measureResponse(7,body)
  assert.equal(m.responsePayloadBytes,4)
  assert.equal(m.responseLineBytes,73+5)
  assert.equal(m.responseFrameBytes,79)
  assert.equal(responseFrame(7,body).indexOf(10),78)
})
test('custom limits and invalid counts',()=>{
  assert.equal(wouldExceedLineLimit(0,10,10),false)
  assert.throws(()=>wouldExceedLineLimit(0,11,10),RangeError)
  for(const n of [-1,1.5,Infinity,'1',2**53]) assert.throws(()=>wouldExceedLineLimit(n,0,1),RangeError)
})

// Independent of sample(), same() and the shipped JSON.
const spec={schema:3,id:'audit',version:'synthetic-v1',fixture:'echo',steps:['echo','echo'],
  requestPayloadBytes:1,responsePayloadBytes:1,repeat:1,timeoutMs:100}
function trace(success) {
  const link={connection:'a',instance:'s',generation:1}
  const events=[{type:'connection_open',instance:'s'},{type:'request',requestId:'r0'}]
  for(const id of [1,2]){
    const call_id='c'+id
    const result=id===2 && success ? {result:'ok',output:'x'} : {result:'closed',errorSource:'transport'}
    events.push({type:'response',requestId:'r'+(id-1),call_id,tool:'echo'},
      {type:'call',...link,id,call_id,tool:'echo',payload:'x',startedMs:id},
      {type:'return',...link,id,...result},
      {type:'request',requestId:'r'+id,call_id})
  }
  events.push({type:'response',requestId:'r2',done:true},{type:'exit',code:0})
  return {source:'SYNTHETIC',caseId:spec.id,version:spec.version,runId:'audit1',
    instances:[{...link,openedFor:'c1'}],events}
}
test('two closed labels without lifecycle close cannot prove CLOSED_CHAIN',()=>{
  const v=verdict(spec,trace(false))
  assert.equal(v.status,'INCONCLUSIVE')
  assert.ok(v.missing.length)
})
test('closed label then success cannot prove same-instance recovery',()=>{
  const v=verdict(spec,trace(true))
  assert.equal(v.status,'INCONCLUSIVE')
  assert.equal(v.recovery,null)
})
test('explicitly closed instance cannot return success',()=>{
  const r=trace(true)
  r.events.splice(5,0,{type:'connection_close',instance:'s'})
  const v=verdict(spec,r)
  assert.equal(v.status,'INVALID')
  assert.equal(v.recovery,null)
})
test('later teardown cannot retroactively prove CLOSED_CHAIN',()=>{
  const r=trace(false)
  r.events.splice(-1,0,{type:'connection_close',instance:'s'})
  assert.equal(verdict(spec,r).status,'INCONCLUSIVE')
})
