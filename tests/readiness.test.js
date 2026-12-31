import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {collect} from '../src/collector.js'
import {verify} from '../src/verify.js'
import {simulate} from '../src/simulate.js'
import {Registry} from '../src/registry.js'
import {sha256} from '../src/evidence.js'
import {probeResponses} from '../src/loopback.js'

test('SYNTHETIC capture and offline tamper verification',async t=>{
  const root=mkdtempSync('/tmp/ar-check-')
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const {dir,digest,manifest:m}=await collect({name:'proof',mode:'split',size:25000,count:2},root)
  const read=k=>readFileSync(join(dir,k))
  const write=(k,b)=>writeFileSync(join(dir,k),b)
  const out=read('raw-stdout.bin'),err=read('raw-stderr.bin')
  assert.equal(verify(dir,digest).status,'OK')
  for(const k of ['plannedBytes','submittedBytes','callbackBytes','observedStdoutBytes']) assert.equal(m.transport[k],out.length)
  assert.equal(m.transport.observedStderrBytes,err.length)
  assert.ok(err.length>0)
  let offset=0
  for(const frame of m.transport.frames){
    const b=out.subarray(offset,out.indexOf(10,offset)+1)
    assert.equal(frame.responseLineBytes,b.length-1)
    assert.equal(frame.responseFrameBytes,b.length)
    assert.equal(frame.responseFrameSha256,sha256(b))
    offset+=b.length
  }
  assert.equal(offset,out.length)
  for(const file of ['raw-stdout.bin','raw-stderr.bin','report.md','manifest.json','manifest.sha256']){
    await t.test('tampered '+file,()=>{
      const b=read(file)
      write(file,Buffer.concat([b,Buffer.from('x')]))
      assert.throws(()=>verify(dir,digest))
      write(file,b)
    })
  }
  await t.test('missing raw file',()=>{
    rmSync(join(dir,'raw-stdout.bin'))
    assert.throws(()=>verify(dir))
    write('raw-stdout.bin',out)
  })
  const events='normalized-events.jsonl', raw=read(events)
  for(const change of ['edit','remove','reorder']){
    await t.test('chain rejects '+change+' even with refreshed file and manifest digests',()=>{
      const lines=raw.toString().trimEnd().split('\n')
      if(change==='remove') lines.splice(1,1)
      if(change==='reorder') [lines[1],lines[2]]=[lines[2],lines[1]]
      if(change==='edit'){
        const row=JSON.parse(lines[1])
        row.event.instance='forged'
        lines[1]=JSON.stringify(row)
      }
      const b=Buffer.from(lines.join('\n')+'\n')
      write(events,b)
      const changed=structuredClone(m)
      changed.files[events]={size:b.length,sha256:sha256(b)}
      const json=JSON.stringify(changed)
      write('manifest.json',json)
      write('manifest.sha256',sha256(json)+'\n')
      assert.throws(()=>verify(dir))
    })
  }
})
for(const mode of ['normal','spawnFailure','readFailure','stdinFailure','stderrFailure','timeout','watchdog']){
  test('isolated cleanup '+mode,async()=>{
    const {proc,status,reason,exit}=await simulate({name:'life',mode,timeoutMs:mode==='timeout'?500:5000})
    assert.ok(proc.cleaned&&!existsSync(proc.cwd))
    if(mode==='spawnFailure'){assert.equal(reason,'SPAWN_ERROR');return}
    assert.throws(()=>process.kill(proc.pid,0),{code:'ESRCH'})
    if(['timeout','watchdog'].includes(mode)){
      assert.equal(status,'TIMEOUT')
      assert.equal(exit.signal,'SIGKILL')
      assert.ok(proc.kills.some(k=>k.sent))
    } else if(mode==='normal'){
      assert.equal(status,'OK')
      assert.deepEqual(proc.meter[0],{envKeys:[],cwd:proc.cwd})
    } else assert.equal(reason,'IO_ERROR')
  })
}
test('reconnect and instance namespaces isolate identical ids',()=>{
  const reg=new Registry()
  const a={connection:'c',instance:'p',generation:1}
  const b={...a,generation:2},c={...b,instance:'new'}
  for(const [i,s] of [a,b,c].entries()) reg.issue(s,{method:'tools/call',id:1},'call'+i)
  assert.throws(()=>reg.take({...a,generation:3},1))
  assert.equal(reg.take(c,1),'call2')
  assert.equal(reg.take(a,1),'call0')
  assert.equal(reg.take(b,1),'call1')
  assert.throws(()=>reg.take(a,1))
})
test('loopback response and port release',async()=>{
  const r=await probeResponses()
  assert.equal(r.address,'127.0.0.1')
  assert.ok(r.responded&&r.released)
})

import {verdict} from '../src/verdict-engine.js'
import {auditBatch,report} from '../src/report-generator.js'
test('confirmed cross-generation and cross-process evidence overrides IO failure',async()=>{
  const {spec,run}=await simulate({name:'scope'})
  for(const [key,value] of [['generation',2],['instance','other'],['connection','other']]){
    const copy=structuredClone(run)
    const frame=copy.events.find(e=>e.kind==='frame')
    frame[key]=value
    const end=copy.events.findIndex(e=>e.kind==='end')
    copy.events.splice(end,0,{...copy.events[end],kind:'fault',category:'IO_ERROR'})
    copy.events[end+1].seq++
    assert.equal(verdict(spec,copy).status,'INVALID')
    assert.equal(auditBatch(spec,[copy]).results[0].status,'INVALID')
    assert.match(report(spec,[copy]),/记录 1 · INVALID/)
  }
})
test('missing integrated process exit never reports success',async()=>{
  const {spec,run}=await simulate({name:'missing'})
  run.events=run.events.filter(e=>e.type!=='exit')
  assert.equal(verdict(spec,run).status,'INCONCLUSIVE')
})
test('concurrent runs use independent session directories and config',async()=>{
  const [a,b]=await Promise.all([32,64].map(size=>simulate({name:'session',size})))
  for(const k of ['instance','connection','cwd','pid']) assert.notEqual(a.proc[k],b.proc[k])
  assert.notEqual(a.run.runId,b.run.runId)
  assert.equal(a.status,'OK')
  assert.equal(b.status,'OK')
})
