import test from 'node:test'
import assert from 'node:assert/strict'
import {BoundedStdioReader as Reader} from '../src/bounded-stdio-reader.js'
import {wouldExceedLineLimit} from '../src/evidence.js'
const MAX=8388608
const msg=id=>({jsonrpc:'2.0',id,result:'水'})
const frame=id=>Buffer.from(JSON.stringify(msg(id))+'\n')
function large(n,cr=false) {
  const pad=n-Buffer.byteLength(JSON.stringify(msg(1)))-Number(cr)
  return Buffer.from(JSON.stringify({...msg(1),result:'水'+'a'.repeat(pad)})+(cr?'\r\n':'\n'))
}
for (const n of [MAX-1,MAX,MAX+1]) for(const mode of ['whole','split','utf8']) {
  test('SYNTHETIC '+n+' '+mode,()=>{
    const b=large(n)
    assert.equal(b.indexOf(10),n)
    const p=b.indexOf('水')+1
    const chunks=mode==='whole'?[b]:mode==='split'?
      [b.subarray(0,100),b.subarray(100,n),b.subarray(n)]:
      [b.subarray(0,p),b.subarray(p,p+1),b.subarray(p+1)]
    const log=[]
    const r=new Reader([...chunks,frame(2)],x=>log.push(x))
    const m=r.receiveMessage()
    const last=log.at(-1)
    assert.equal(last.lineBytes,n)
    assert.equal(last.pendingLineBytes+last.contentLen,n)
    assert.equal(last.kind,n>MAX?'limit':'message')
    assert.equal(r.pendingLineBytes,0)
    console.log('SYNTHETIC',mode,n,last.kind,'frame',last.frameBytes)
    if(n>MAX){
      assert.equal(m,null)
      assert.equal(r.state,'limit')
    } else {
      assert.equal(last.frameBytes,n+1)
      assert.ok(Buffer.from(JSON.stringify(m)+'\n').equals(b))
      assert.deepEqual(r.receiveMessage(),msg(2))
    }
    assert.equal(r.receiveMessage(),null)
  })
}
test('CR counts, LF does not',()=>{
  for(const n of [MAX,MAX+1]){
    const b=large(n,true)
    assert.equal(b[n-1],13)
    const r=new Reader([b.subarray(0,n-1),b.subarray(n-1)])
    assert.equal(r.receiveMessage()?.id,n===MAX?1:undefined)
    assert.equal(r.state,n===MAX?'open':'limit')
  }
})
test('single frame, adjacent frames, incomplete tail and exact consumption',()=>{
  const a=frame(1), b=frame(2), c=frame(3)
  const first=Buffer.concat([a,b,c.subarray(0,5)])
  let pulls=0
  function* chunks(){pulls++;yield first;pulls++;yield c.subarray(5);yield frame(4)}
  const log=[]
  const r=new Reader(chunks(),x=>log.push(x))
  for(let i=1;i<=4;i++){
    assert.deepEqual(r.receiveMessage(),msg(i))
    if(i<=2) assert.equal(pulls,1)
  }
  assert.equal(log[0].consumed,a.length)
  assert.equal(log[0].chunkBytes,first.length)
  assert.equal(log[3].pendingLineBytes,5)
  assert.equal(r.receiveMessage(),null)
  assert.equal(r.state,'eof')
})
test('local policy skips empty, invalid UTF-8 and malformed JSON without losing next frame',()=>{
  const log=[]
  const r=new Reader([Buffer.concat([Buffer.from('\n\r\n{bad}\n'),
    Buffer.from([255,10]),frame(5)])],x=>log.push(x.kind))
  assert.deepEqual(r.receiveMessage(),msg(5))
  assert.deepEqual(log,['empty','empty','invalid','invalid','message'])
})
test('unterminated EOF decoded once, invalid EOF discarded',()=>{
  const log=[]
  const r=new Reader([frame(1).subarray(0,-1)],x=>log.push(x))
  assert.deepEqual(r.receiveMessage(),msg(1))
  assert.equal(log.at(-1).frameBytes,null)
  assert.equal(r.receiveMessage(),null)
  assert.equal(r.pendingLineBytes,0)
  assert.equal(new Reader([Buffer.from('{')]).receiveMessage(),null)
})
test('oversize clears pending, suppresses same-buffer tail and never pulls again',()=>{
  let pulls=0, released=false
  function* chunks(){
    try {
      pulls++; yield Buffer.concat([frame(1),Buffer.alloc(MAX,32)])
      pulls++; yield Buffer.concat([Buffer.from('x\n'),frame(2)])
      pulls++; yield frame(3)
    } finally { released=true }
  }
  const r=new Reader(chunks())
  assert.deepEqual(r.receiveMessage(),msg(1))
  assert.equal(r.receiveMessage(),null)
  assert.equal(r.pendingLineBytes,0)
  assert.equal(r.state,'limit')
  assert.equal(r.receiveMessage(),null)
  assert.equal(pulls,2)
  assert.ok(released)
})
test('unending non-LF stream has bounded pending and finite pull count',()=>{
  const b=Buffer.alloc(4096,32)
  let pulls=0,peak=0
  function* chunks(){while(++pulls<=2050) yield b}
  const r=new Reader(chunks(),()=>{peak=Math.max(peak,r.pendingLineBytes)})
  assert.equal(r.receiveMessage(),null)
  assert.equal(peak,MAX)
  assert.equal(pulls,2049)
  assert.equal(r.state,'limit')
})
test('invalid states and non-Buffer chunks explicitly rejected',()=>{
  assert.throws(()=>wouldExceedLineLimit(0,MAX+1,MAX),RangeError)
  assert.throws(()=>new Reader(['x']).receiveMessage(),TypeError)
})
test('empty fill is EOF and cannot pull a later frame',()=>{
  let pulls=0
  function* chunks(){pulls++;yield Buffer.alloc(0);pulls++;yield frame(1)}
  const r=new Reader(chunks())
  assert.equal(r.receiveMessage(),null)
  assert.equal(r.state,'eof')
  assert.equal(pulls,1)
})
test('empty fill decodes pending once and removes one CR even without LF',()=>{
  const log=[]
  const b=Buffer.from(JSON.stringify(msg(3))+'\r\r')
  const r=new Reader([b,Buffer.alloc(0),frame(9)],x=>log.push(x))
  assert.deepEqual(r.receiveMessage(),msg(3))
  assert.equal(log.at(-1).decodeBytes,b.length-1)
  assert.equal(r.receiveMessage(),null)
})
test('CR split from LF counts before stripping, preserving suffix',()=>{
  const log=[]
  const b=Buffer.from(JSON.stringify(msg(1))+'\r')
  const r=new Reader([b,Buffer.concat([Buffer.from('\n'),frame(2)])],x=>log.push(x))
  assert.deepEqual(r.receiveMessage(),msg(1))
  assert.equal(log[1].lineBytes,b.length)
  assert.equal(log[1].decodeBytes,b.length-1)
  assert.equal(log[1].consumed,1)
  assert.deepEqual(r.receiveMessage(),msg(2))
})
test('read failure returns null without decoding or clearing pending',()=>{
  const b=frame(1).subarray(0,-1)
  let i=0
  const input={ [Symbol.iterator](){return this}, next(){
    if (++i===2) throw Error('synthetic read failure')
    return {value:i===1?b:Buffer.from('\n'),done:false}
  }}
  const r=new Reader(input)
  assert.equal(r.receiveMessage(),null)
  assert.equal(r.pendingLineBytes,b.length)
  assert.deepEqual(r.receiveMessage(),msg(1))
})
test('invalid final fragment returns null and clears pending',()=>{
  const r=new Reader([Buffer.from('{'),Buffer.alloc(0),frame(1)])
  assert.equal(r.receiveMessage(),null)
  assert.equal(r.pendingLineBytes,0)
  assert.equal(r.state,'eof')
})
