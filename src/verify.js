import {readFileSync,lstatSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {verdict} from './verdict-engine.js'
import {auditBatch,report} from './report-generator.js'
const hash=b=>createHash('sha256').update(b).digest('hex')

export function verify(dir,pinned){
  const bytes=name=>{
    const file=join(dir,name)
    assert.ok(lstatSync(file).isFile(),name)
    return readFileSync(file)
  }
  const json=bytes('manifest.json'),digest=hash(json)
  assert.equal(bytes('manifest.sha256').toString(),digest+'\n')
  if(pinned!==undefined) assert.equal(digest,pinned)
  const m=JSON.parse(json)
  assert.equal(m.source,'SYNTHETIC')
  assert.equal(m.header.source,m.source)
  const read=name=>{
    const b=bytes(name)
    assert.deepEqual(m.files[name],{size:b.length,sha256:hash(b)})
    return b
  }
  const out=read('raw-stdout.bin'),err=read('raw-stderr.bin')
  assert.equal(out.length,m.transport.observedStdoutBytes)
  assert.equal(err.length,m.transport.observedStderrBytes)
  let previous='0'.repeat(64)
  const events=read('normalized-events.jsonl').toString().trimEnd().split('\n').map((line,i)=>{
    const row=JSON.parse(line)
    assert.equal(row.index,i)
    assert.equal(row.previous,previous)
    assert.equal(row.eventSha256,hash(JSON.stringify(row.event)))
    previous=hash(JSON.stringify([i,previous,row.eventSha256]))
    assert.equal(row.chainSha256,previous)
    return row.event
  })
  assert.equal(previous,m.chainHead)
  assert.equal(events.length,m.eventCount)
  const frames=events.filter(e=>e.kind==='frame'||e.kind==='limit')
  assert.deepEqual(frames,m.transport.frames)
  let offset=0
  for(const f of frames){
    const lf=out.indexOf(10,offset)
    const end=lf<0?out.length:lf+1
    assert.equal(f.responseLineBytes,(lf<0?end:lf)-offset)
    assert.equal(f.responseFrameBytes,lf<0?null:end-offset)
    if(f.kind==='frame') assert.equal(f.responseFrameSha256,hash(out.subarray(offset,end)))
    offset=end
  }
  const run={...m.header,events}
  const v=verdict(m.spec,run)
  assert.equal(v.status,m.status)
  assert.equal(v.reason,m.reason)
  assert.equal(auditBatch(m.spec,[run]).results[0].status,m.status)
  assert.equal(hash(read('report.md')),hash(report(m.spec,[run],m.process)))
  if(m.status==='OK'){
    assert.equal(out.length,offset)
    for(const field of ['plannedBytes','submittedBytes','callbackBytes']) assert.equal(m.transport[field],offset)
    assert.ok(err.length>0)
  }
  return {digest,status:v.status,events:events.length,files:m.files}
}
