import test from 'node:test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {simulate} from '../src/simulate.js'
import {Registry} from '../src/registry.js'
import {readTools} from '../src/async-stdio.js'
import {validateToolResult} from '../src/mcp-tool-result-validator.js'
import {responseFrame} from '../src/evidence.js'

const max=8388608
const size=max-(responseFrame(1,'').length-1)
const plans=[
 ['A',{},'OK'],['B',{size:size-1},'OK'],['C',{size},'OK'],
 ['D',{size:size+1},'INCONCLUSIVE'],['E',{mode:'split',size:512000},'OK'],
 ['F',{mode:'unicode'},'OK'],['G',{mode:'business'},'INCONCLUSIVE'],
 ['H',{mode:'exit'},'INCONCLUSIVE'],['I',{mode:'timeout',timeoutMs:500},'TIMEOUT'],
 ['J',{mode:'wrong'},'INVALID'],['K',{mode:'duplicate'},'INVALID'],
 ['L',{mode:'orphan'},'INVALID'],['M',{count:3},'OK'],['N',{mode:'invalid'},'INVALID']
]
for(const [name,plan,status] of plans) test('SYNTHETIC child '+name,async()=>{
  const r=await simulate({name,...plan})
  writeFileSync(new URL('../cases/synthetic/phase3/'+name+'.json.gz',import.meta.url),gzipSync(JSON.stringify(r)))
  const rows=t=>r.traces.filter(x=>x.type===t)
  const frames=rows('frame'), sends=rows('send'),outputs=rows('function_call_output')
  console.log(name,r.status,r.reason,frames.map(x=>x.responseLineBytes))
  assert.equal(r.status,status)
  assert.equal(rows('close').length,1)
  assert.equal(r.run.source,'SYNTHETIC')
  if(status==='OK'||name==='G'||name==='N'){
    assert.equal(r.exit.code,0)
    assert.equal(r.outstanding,0)
    assert.equal(outputs.length,plan.count??1)
    assert.equal(rows('final').length,1)
    const sent=r.diagnostics.trim().split('\n').slice(1).map(s=>JSON.parse(s))
    const accepted=frames.filter(f=>f.status==='ACCEPTED_SUBSET')
    for(const [i,o] of outputs.entries()){
      assert.equal(o.call_id,sends[i].call_id)
      assert.equal(o.bytes,r.spec.responsePayloadBytes)
      assert.equal(accepted[i].id,sends[i].request.id)
      assert.equal(accepted[i].responseFrameSha256,sent[i].sha256)
      assert.equal(accepted[i].responseFrameBytes,sent[i].plannedBytes)
    }
  }
  switch(name){
    case 'B': assert.equal(frames[0].responseLineBytes,max-1);break
    case 'C': assert.equal(frames[0].responseLineBytes,max);break
    case 'D': assert.equal(r.reason,'LINE_LIMIT');assert.ok(rows('read').at(-1).lineBytes>max);break
    case 'E': assert.ok(rows('read').length>1);break
    case 'F': {
      const first=rows('read')[0]
      assert.equal(first.contentLen,responseFrame(1,'🌊').indexOf('🌊')+1)
      assert.equal(r.run.events.find(e=>e.type==='return').output[0]+r.run.events.find(e=>e.type==='return').output[1],'🌊')
      break
    }
    case 'G': assert.ok(outputs[0].isError);assert.match(r.reason,/工具错误/);break
    case 'H': assert.equal(r.exit.code,17);break
    case 'I': assert.equal(r.exit.signal,'SIGKILL');assert.equal(rows('deadline').length,1);break
    case 'J': assert.equal(r.reason,'unmatched response');break
    case 'K': assert.equal(r.reason,'duplicate response');assert.equal(outputs.length,1);break
    case 'L': assert.equal(r.reason,'orphan response');assert.equal(sends.length,0);break
    case 'M': assert.equal(new Set(sends.flatMap(s=>[s.call_id,s.request.id,s.requestId])).size,9);break
    case 'N': assert.deepEqual(frames.map(x=>x.status),['INVALID','ACCEPTED_SUBSET']);break
  }
})
test('registry isolates process, connection, id type and method',()=>{
  const reg=new Registry(),scope={connection:'c',instance:'p'}
  const q={id:7,method:'tools/call'}
  reg.issue(scope,q,'call')
  assert.throws(()=>reg.take({...scope,instance:'q'},7))
  assert.throws(()=>reg.take({...scope,connection:'d'},7))
  assert.throws(()=>reg.take(scope,'7'))
  assert.equal(reg.take(scope,7),'call')
  assert.throws(()=>reg.issue(scope,q,'again'))
  assert.throws(()=>reg.take(scope,7))
  reg.issue(scope,{id:8,method:'tools/list'},'other')
  assert.throws(()=>reg.take(scope,8),/method/)
})
test('async EOF, escaped duplicate key and continued reading',async()=>{
  const b=Buffer.from('{"jsonrpc":"2.0","id":4,"\\u0069d":5,"result":{"content":[]}}\n')
  const records=await Array.fromAsync(readTools([b,responseFrame(2,'x').subarray(0,-1)]))
  assert.deepEqual(records.map(r=>r.status),['INVALID','ACCEPTED_SUBSET'])
  assert.equal(records[1].includesLF,false)
  assert.equal(records[0].reason,'duplicate-key')
})
test('async read error propagates',async()=>{
  async function* fail(){yield Buffer.from('{');throw Error('read fault')}
  await assert.rejects(Array.fromAsync(readTools(fail())),/read fault/)
})
test('annotations, known non-text shapes and unknown extensions',()=>{
  const check=b=>validateToolResult({jsonrpc:'2.0',id:1,result:{content:[b]}}).status
  for(const annotations of [{priority:2},{priority:'1'},{audience:['other']},{lastModified:1}])
    assert.equal(check({type:'text',text:'x',annotations}),'INVALID')
  for(const b of [{type:'audio'},{type:'image',data:1},{type:'resource_link'},{type:'resource',resource:{uri:'u'}}])
    assert.equal(check(b),'INVALID')
  for(const b of [{type:'audio',mimeType:'audio/wav',data:'AA=='},{type:'resource_link',uri:'u',name:'a'},
    {type:'resource',resource:{uri:'u',text:'x'}},{type:'future'}]) assert.equal(check(b),'OUT_OF_SCOPE')
})
