import test from 'node:test'
import assert from 'node:assert/strict'
import {spec,sample,same} from './helpers.js'
import {analyze} from '../src/event-analyzer.js'
test('RPC id reuse across generations is scoped',()=>{
  const a = analyze(spec,sample())
  assert.deepEqual(a.errors,[])
  assert.deepEqual(a.calls.map(c=>[c.call_id,c.id,c.generation,c.result]),[['a',7,1,'transport_error'],['b',7,2,'ok']])
})
test('missing correlation fields prevent attribution',()=>{
  for (const [i,k] of [[0,'requestId'],[1,'call_id'],[2,'call_id'],[3,'id'],[3,'connection'],[3,'generation'],[4,'call_id']])
    assert.ok(analyze(spec,sample(e=>delete e[i][k])).unlinked)
})
test('reject late, misattributed, duplicate and malformed events',()=>{
  for (const edit of [
    e=>e[7].generation=1,e=>e[3].id='7',e=>e[2].call_id='7',e=>e[4].call_id='b',
    e=>e[1].requestId='r2',e=>e[4].requestId='r1',e=>e[5].call_id='a',
    e=>{same(e);e[6].id=7},e=>{e[2].generation=e[3].generation=3},
    e=>e.splice(3,0,{...e[3],type:'limit',id:8}),e=>e.push(e[10]),
    e=>e[2].extra=true,e=>e[3].result='success',e=>e[3]=null,e=>e[0].type='unknown',
    e=>e[2].generation=0,e=>e[3].connection='other',e=>e.reverse(),
    e=>e.splice(3,0,{type:'limit',instance:'socket1',connection:'local',generation:1,id:8})
  ]) assert.ok(analyze(spec,sample(edit)).errors.length,String(edit))
})
