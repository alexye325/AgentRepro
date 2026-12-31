import fs from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {sha256} from '../src/evidence.js'
export function unpack(p){
  const b=gunzipSync(Buffer.from(p.gz,'base64'),{maxOutputLength:32000000})
  assert.equal(b.length,p.size)
  assert.equal(sha256(b),p.sha256)
  return b
}
const rows=b=>b.toString().trim().split('\n').filter(Boolean).map(x=>JSON.parse(x))
export function review(t,r){
  assert.equal(r.source,'REAL_CLI_LOCAL_FIXTURES')
  assert.equal(t.id,r.trialId)
  assert.equal(t.version,r.version)
  assert.equal(t.sharing,r.sharing)
  assert.equal(t.payloadBytes,r.payload)
  assert.equal(r.actualVersion,'codex-cli '+r.version)
  const sharing=r.flag.trim().split(/\s+/).at(-1)
  assert.ok(['true','false'].includes(sharing))
  if(t.sharing==='off') assert.equal(sharing,'false')
  const stdout=rows(unpack(r.stdout)),stderr=unpack(r.stderr).toString()
  const trace=r.files.trace?rows(unpack(r.files.trace)):[]
  const requests=trace.filter(x=>x.request?.method==='tools/call')
  const plans=trace.filter(x=>x.event==='plan')
  for(const [k,p] of Object.entries(r.files)){
    if(!k.startsWith('frames-'))continue
    const data=unpack(p)
    let offset=0
    for(const e of plans.filter(x=>k==='frames-'+x.instance)){
      const end=data.indexOf(10,offset)+1
      assert.ok(end>offset)
      const bytes=data.subarray(offset,end)
      assert.equal(sha256(bytes),e.sha256)
      assert.equal(bytes.length,e.frameBytes)
      assert.equal(bytes.length-1,e.lineBytes)
      const msg=JSON.parse(bytes)
      assert.equal(msg.id,e.id)
      if(e.step===2) assert.equal(Buffer.byteLength(msg.result.content[0].text),r.payload)
      offset=end
    }
    assert.equal(offset,data.length)
  }
  const bodies=r.api.map(x=>JSON.parse(unpack(x.body)))
  const cli=stdout.filter(x=>x.type==='item.completed'&&x.item.type==='mcp_tool_call').map(x=>x.item)
  const steps=[1,2,3].map(i=>{
    const sent=r.api[i-1]?.sent
    const outputs=bodies[i]?.input.filter(x=>x.type==='function_call_output'&&x.call_id===sent?.call_id)??[]
    const observed=cli.filter(x=>x.arguments?.step===i)
    const q=requests.filter(x=>x.step===i)
    const p=plans.find(e=>e.step===i)
    const cb=trace.find(e=>e.event==='callback'&&e.step===i)
    const submit=trace.find(e=>e.event==='submitted'&&e.step===i)
    const marker='PROBE_STEP_'+i+'_'
    const display=observed[0]?.result?.content?.[0]?.text??''
    const prefix='Truncated tool output:\n'
    const apiText=outputs[0]?.output?.[1]?.text??''
    const ok=sent?.name==='sample'&&sent.call_id==='call_'+i&&JSON.parse(sent.arguments).step===i &&
      outputs.length===1&&apiText.startsWith(marker)&&observed.length===1&&
      observed[0].status==='completed'&&(display.startsWith(marker)||display.startsWith(prefix+marker))&&
      q.length===1&&q[0].request.params._meta?.callId===sent.call_id&&p&&r.files['frames-'+p.instance]&&
      [p,cb,submit].every(x=>x?.instance===q[0].instance&&x.id===q[0].request.id)&&cb.completed===p.frameBytes&&submit.bytes===p.frameBytes
    return {step:i,ok:Boolean(ok),cliTruncated:display.startsWith(prefix),displayBytes:Buffer.byteLength(display),apiTextBytes:Buffer.byteLength(apiText),rpc:q[0]?.request.id,instance:q[0]?.instance,received:q.length,
      error:observed[0]?.error?.message,cliStatus:observed[0]?.status,outputCount:outputs.length,line:p?.lineBytes,frame:p?.frameBytes,callback:cb?.completed}
  })
  const complete=r.code===0&&!r.signal&&!r.timeout&&r.api.length===4&&stdout.some(x=>x.type==='turn.completed')&&
    stdout.some(x=>x.type==='item.completed'&&x.item.text==='LOCAL_DONE')
  const same=steps.every(s=>s.instance&&s.instance===steps[0].instance)
  const warning=/MCP stdio line exceeds/i.test(stderr)
  const status=r.timeout?'TIMEOUT':complete&&steps.every(s=>s.ok)&&!warning?
    (same?'THREE_OK_SAME_PROCESS':'THREE_OK_NEW_PROCESS'):
    complete&&steps[0].ok&&steps[1].error&&steps[2].error?'TWO_ERRORS':'INCONCLUSIVE'
  return {id:t.id,version:r.version,setting:r.sharing,sharing,payload:r.payload,uuid:r.uuid,
    status,steps,warning,cliBytes:r.stdout.size,elapsed:r.end-r.start}
}
