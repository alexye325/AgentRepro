import assert from 'node:assert/strict'
import {unpack} from './review.mjs'
import {sha256} from '../src/evidence.js'

function frames(b){
  const messages=[]
  let pos=0
  while(pos<b.length){
    const end=b.indexOf(10,pos)
    assert.ok(end>=pos,'partial frame')
    const wire=b.subarray(pos,end+1)
    messages.push({msg:JSON.parse(wire),frame:wire.length,line:end-pos,sha256:sha256(wire)})
    pos=end+1
  }
  return messages
}
export function inspectSdk(r,t,gate){
  assert.equal(r.id,t.id)
  assert.equal(r.source,'REAL_CLI_LOCAL_SDK')
  assert.equal(r.version,t.version)
  assert.equal(r.actual,'codex-cli '+t.version)
  assert.equal(r.sharing,t.sharing)
  assert.equal(r.RUST_LOG,'codex_rmcp_client=warn')
  assert.equal(r.args.includes('features.mcp_connection_sharing=false'),t.sharing==='off')
  const [boundary,probe]=gate.trim().split('\n').map(x=>JSON.parse(x))
  assert.equal(boundary.version,t.version)
  assert.deepEqual(Object.keys(boundary.interfaces),['lo'])
  assert.equal(probe.egress,'ENETUNREACH')
  assert.ok(probe.loopback.released&&probe.loopback.responded)
  const flag=r.flag.trim().split(/\s+/).at(-1)
  if(t.sharing==='off')assert.equal(flag,'false')
  const stderr=unpack(r.stderr).toString(),stdout=unpack(r.stdout).toString()
  const warnings=stderr.split('\n').filter(x=>x.includes('codex_rmcp_client::bounded_stdio_transport')&&x.includes('MCP stdio line exceeds 8388608 bytes')&&x.includes('closing transport'))
  const http=r.http.map(x=>JSON.parse(unpack(x.body)))
  const sent=r.http.map(h=>h.sse.split('\n').filter(x=>x.startsWith('data: ')).map(x=>JSON.parse(x.slice(6))).find(x=>x.type==='response.output_item.done')?.item)
  const events=r.files['sdk-events']?frames(unpack(r.files['sdk-events'])).map(x=>x.msg):[]
  const starts=events.filter(x=>x.event==='start')
  let missing=starts.length===0
  const calls=[]
  const methods=[]
  for(const {key} of starts){
    const input=r.files['sdk-in-'+key],output=r.files['sdk-out-'+key]
    if(!input||!output)missing=true
    const ins=input?frames(unpack(input)):[]
    const outs=output?frames(unpack(output)):[]
    const seen=new Set()
    for(const {msg} of ins){
      methods.push(msg.method)
      if(msg.id===undefined)continue
      assert.ok(!seen.has(msg.id))
      seen.add(msg.id)
      if(msg.method!=='tools/call') continue
      const responses=outs.filter(f=>f.msg.id===msg.id)
      if(!output)continue
      assert.equal(responses.length,1)
      const {msg:reply,...wire}=responses[0]
      const text=reply.result.content[0].text
      const big=msg.params.name==='big_output'
      assert.equal(msg.params.name,big?'big_output':'weather')
      assert.deepEqual(msg.params.arguments,big?{bytes:9000000}:{city:'Oslo'})
      assert.ok(text===(big?'x'.repeat(9000000):'Oslo: 21C'),'wrong tool text')
      const callId=msg.params._meta.callId
      assert.equal(callId,big?'call-0':'call-1')
      calls.push({key,tool:msg.params.name,callId,id:msg.id,payload:Buffer.byteLength(text),...wire})
    }
  }
  const results=[0,1].map(i=>{
    const outputs=http[i+1]?.input.filter(x=>x.type==='function_call_output'&&x.call_id==='call-'+i)??[]
    if(outputs.length!==1)return ''
    const out=outputs[0].output
    return (typeof out==='string'?out:out.map(x=>x.text).join('\n')).replace(/^Wall time.*\nOutput:\n?/,'').trim()
  })
  const script=http.length===3&&sent[0]?.name==='big_output'&&sent[1]?.name==='weather'&&
    sent[0].call_id==='call-0'&&sent[1].call_id==='call-1'&&sent.slice(0,2).every(s=>s.namespace==='mcp__lab')&&
    JSON.parse(sent[0].arguments).bytes===9000000&&JSON.parse(sent[1].arguments).city==='Oslo'&&
    sent[2]?.content?.[0]?.text==='done'
  const big=calls.find(c=>c.tool==='big_output'),weather=calls.find(c=>c.tool==='weather')
  const closed=results.map((x,i)=>x.includes('Transport closed')&&x.includes(i?'lab/weather':'lab/big_output'))
  const available=http[0].tools.some(x=>x.name==='mcp__lab')
  let status='INCONCLUSIVE'
  if(r.timeout)status='TIMEOUT'
  else if(r.code===0&&script&&stdout.trim()==='done'){
    // A cold SDK can stop before either pipe receives bytes.
    const startupOnly=starts.length===1&&events.length===1&&
      results[1].includes('unsupported call')&&!methods.includes('tools/call')
    if(!available&&!big&&results[0].includes('unsupported call')&&(!missing||startupOnly))
      status='NOT_EXERCISED'
    else if(missing)status='INCONCLUSIVE'
    else if(big&&!weather&&calls.length===1&&warnings.length&&closed.every(Boolean))status='CLOSED_CHAIN'
    else if(!warnings.length&&big&&weather&&calls.length===2&&calls[0]===big&&
      results[0].startsWith('x'.repeat(20))&&results[1]==='Oslo: 21C'&&weather.key===big.key)status='BOTH_OK'
  }
  return {id:t.id,version:t.version,sharing:t.sharing,flag,uuid:r.uuid,status,methods,calls,available,closed,
    weather:results[1],warnings,epipe:events.some(e=>e.error==='EPIPE'),events,code:r.code,
    session:stderr.match(/session id: ([a-f0-9-]+)/)?.[1],remaining:r.remaining}
}
