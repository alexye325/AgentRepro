import test from 'node:test'
import assert from 'node:assert/strict'
import {BoundedStdioReader} from '../src/bounded-stdio-reader.js'

const message = id => ({jsonrpc:'2.0',id,result:{}})
const line = id => JSON.stringify(message(id))

for (const [name,tail,expected] of [
  ['empty','',null], ['valid pending',line(1),message(1)], ['malformed pending','{',null]
]) test('SYNTHETIC empty Buffer releases generator once: '+name,()=>{
  let releases=0
  function* source(){
    try {
      if(tail) yield Buffer.from(tail)
      yield Buffer.alloc(0)
      assert.fail('read beyond EOF')
    } finally { releases++ }
  }
  const reader=new BoundedStdioReader(source())
  assert.deepEqual(reader.receiveMessage(),expected)
  assert.equal(releases,1)
  assert.equal(reader.pendingLineBytes,0)
  assert.equal(reader.state,'eof')
  assert.equal(reader.receiveMessage(),null)
  assert.equal(releases,1)
})

test('SYNTHETIC natural completion never calls return again',()=>{
  let returns=0
  const iterator=[Buffer.from(line(2))].values()
  iterator.return=()=>{returns++;return {done:true}}
  const reader=new BoundedStdioReader(iterator)
  assert.deepEqual(reader.receiveMessage(),message(2))
  assert.equal(reader.receiveMessage(),null)
  assert.equal(returns,0)
})

test('SYNTHETIC multi-frame stream releases only after final pending decode',()=>{
  const order=[]
  function* source(){
    try {
      yield Buffer.from([1,2,3].map(line).join('\n'))
      yield Buffer.alloc(0)
    } finally {order.push('release')}
  }
  const reader=new BoundedStdioReader(source(),e=>order.push(e.kind))
  for(const id of [1,2,3]) assert.deepEqual(reader.receiveMessage(),message(id))
  assert.deepEqual(order,['message','message','pending','message','release'])
})
