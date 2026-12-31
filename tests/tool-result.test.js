import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {validateToolResult as validate} from '../src/mcp-tool-result-validator.js'
import {BoundedStdioReader} from '../src/bounded-stdio-reader.js'
const rpc={jsonrpc:'2.0',id:7}
const text=text=>({type:'text',text})
const tool=(...content)=>({...rpc,result:{content}})
const good=tool(text('水🌊'))
const accepted='ACCEPTED_SUBSET'
for(const [name,m] of Object.entries({
  arbitrary:{hello:'world'},missingVersion:{id:1,result:good.result},version:{...good,jsonrpc:'1.0'},
  missingId:{jsonrpc:'2.0',result:good.result},booleanId:{...good,id:true},nullId:{...good,id:null},
  fractional:{...good,id:1.5},conflict:{...good,error:{}},missingContent:{...rpc,result:{isError:false}},
  badContent:{...rpc,result:{content:'text'}},badText:tool(text(3)),missingText:tool({type:'text'}),
  badFlag:{...rpc,result:{content:[],isError:1}},badMeta:{...rpc,result:{content:[],_meta:[]}},
  badError:{...rpc,error:{code:'1'}},methodConflict:{...good,method:'x'}
})) test('invalid '+name,()=>assert.equal(validate(m).status,'INVALID'))

for(const [name,m] of Object.entries({
  request:{...rpc,method:'ping'},notification:{jsonrpc:'2.0',method:'notifications/initialized'},
  list:{...rpc,result:{tools:[]}},error:{...rpc,error:{code:-32601,message:'missing'}},
  image:tool({type:'image',data:'AA==',mimeType:'image/png'})
})) test('outside '+name,()=>assert.equal(validate(m).status,'OUT_OF_SCOPE'))

test('known tools/call requires content, uncorrelated empty result ambiguous',()=>{
  const m={...rpc,result:{}}
  assert.equal(validate(m).status,'OUT_OF_SCOPE')
  assert.equal(validate(m,{expectedToolResult:true}).status,'INVALID')
})
test('empty content permitted by subset',()=>assert.deepEqual(validate(tool()),{status:accepted,id:7,texts:[],isError:false}))
test('multiple Unicode texts, optional fields and business error',()=>{
  const m=tool({...text('水'),annotations:{},_meta:{}},text('🌊'))
  m.id='7'
  Object.assign(m.result,{isError:true,structuredContent:{},_meta:{}})
  assert.deepEqual(validate(m),{status:accepted,id:'7',texts:['水','🌊'],isError:true})
})
function check(v,b,status,lf=true){
  assert.equal(v.status,status)
  assert.equal(v.responseLineBytes,b.length-Number(lf))
  assert.equal(v.responseFrameBytes,lf?b.length:null)
  assert.equal(v.responseFrameSha256,createHash('sha256').update(b).digest('hex'))
  assert.equal(v.includesLF,lf)
}
test('malformed, arbitrary, notification, CRLF and EOF preserve original bytes',()=>{
  const frames=['{\n','{"hello":"world"}\n','{"jsonrpc":"2.0","method":"ping"}\n',
    ' '+JSON.stringify(good)+' \r\n',JSON.stringify(good)].map(s=>Buffer.from(s))
  const r=new BoundedStdioReader([Buffer.concat(frames)])
  const expected=['INVALID','INVALID','OUT_OF_SCOPE',accepted,accepted]
  frames.forEach((b,i)=>{
    const v=r.receiveToolResult()
    check(v,b,expected[i],i!==4)
    if(i>=3) assert.deepEqual(v.texts,['水🌊'])
  })
  assert.equal(r.receiveToolResult(),null)
})
for(const n of [8388607,8388608,8388609]) test('SYNTHETIC tool line '+n,()=>{
  const pad=n-Buffer.byteLength(JSON.stringify(good))
  const b=Buffer.from(JSON.stringify(tool(text('水🌊'+'x'.repeat(pad))))+'\n')
  const p=b.indexOf('🌊')+1
  const r=new BoundedStdioReader([b.subarray(0,p),b.subarray(p,n),b.subarray(n)])
  const v=r.receiveToolResult()
  if(n>8388608){assert.equal(v,null);assert.equal(r.state,'limit');return}
  check(v,b,accepted)
  assert.equal(Buffer.byteLength(v.texts[0]),pad+7)
})
