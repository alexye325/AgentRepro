import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {responseFrame,measureResponse} from '../src/evidence.js'
import {spec,sample} from './helpers.js'
import {verdict} from '../src/verdict-engine.js'

// Independent envelope, including the final single LF.
const prefix='{"jsonrpc":"2.0","id":7,"result":{"content":[{"type":"text","text":'
const suffix='}]}}\n'
const overhead=Buffer.byteLength(prefix+'""'+suffix)
const MiB=2**20
for (const n of [MiB,8*MiB-1,8*MiB,8*MiB+1,9*MiB]) {
  for(const mode of ['body','frame']) test(mode+' boundary '+n,()=>{
    const size=mode==='body'?n:n-overhead
    const text='x'.repeat(size)
    const expected=Buffer.from(prefix+JSON.stringify(text)+suffix)
    const run=sample(e=>e[7].output=text)
    const v=verdict({...spec,responsePayloadBytes:size},run)
    assert.equal(v.status,'RECOVERED')
    const c=v.calls[1]
    assert.equal(c.requestPayloadBytes,6)
    assert.equal(c.responsePayloadBytes,size)
    assert.equal(c.responseFrameBytes,expected.length)
    assert.equal(c.responseFrameBytes,mode==='frame'?n:n+overhead)
    assert.equal(c.responseFrameSha256,createHash('sha256').update(expected).digest('hex'))
    assert.equal(c.includesLF,true)
    assert.ok(!Object.hasOwn(c,'bytesWritten'))
    assert.ok(responseFrame(7,text).equals(expected))
    console.log('body',size,'frame',expected.length,'sha256',c.responseFrameSha256)
  })
}
test('UTF-8, escapes, LF and string RPC id',()=>{
  const text='汉🌊"\\\n\r\t\0'
  const bytes=responseFrame(7,text)
  assert.equal(bytes.toString(),prefix+JSON.stringify(text)+suffix)
  assert.equal(bytes.at(-1),10)
  assert.equal(bytes.indexOf(10),bytes.length-1)
  assert.equal(measureResponse(7,text).responsePayloadBytes,Buffer.byteLength(text))
  assert.equal(responseFrame('7',text).length,bytes.length+2)
  assert.throws(()=>responseFrame(7,'\ud800'))
})
