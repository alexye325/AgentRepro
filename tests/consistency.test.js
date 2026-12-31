import test from 'node:test'
import assert from 'node:assert/strict'
import {simulate} from '../src/simulate.js'
import {verdict} from '../src/verdict-engine.js'
import {report,auditBatch} from '../src/report-generator.js'
import {gzipSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'

const cases=[
  ['invalid','INVALID','PROTOCOL_INVALID'],
  ['normal','INCONCLUSIVE','LINE_LIMIT',8388608],
  ['wrong','INVALID','CORRELATION_INVALID'],
  ['duplicate','INVALID','CORRELATION_INVALID'],
  ['orphan','INVALID','CORRELATION_INVALID'],
  ['rpcError','INCONCLUSIVE','UNSUPPORTED_MESSAGE'],
  ['image','INCONCLUSIVE','UNSUPPORTED_MESSAGE'],
  ['readFailure','INCONCLUSIVE','IO_ERROR'],
  ['spawnFailure','INCONCLUSIVE','SPAWN_ERROR'],
  ['watchdog','TIMEOUT','WATCHDOG_TIMEOUT'],
  ['imageWrong','INVALID','CORRELATION_INVALID'],
  ['imageDuplicate','INVALID','CORRELATION_INVALID'],
  ['notification','OK'],
  ['exit','INCONCLUSIVE','PROCESS_FAILURE']
]
for(const [i,[mode,status,category,size]] of cases.entries()){
  const name='audit'+String.fromCharCode(65+i)
  test(name+' '+mode,async()=>{
    const r=await simulate({name,mode,size})
    writeFileSync(new URL('../cases/synthetic/phase3/'+name+'.json.gz',import.meta.url),gzipSync(JSON.stringify(r)))
    const {spec,run}=JSON.parse(JSON.stringify(r))
    assert.equal(r.status,status)
    r.status='OK'
    const v=verdict(spec,run)
    assert.equal(v.status,status)
    assert.equal(auditBatch(spec,[run]).results[0].status,status)
    const md=report(spec,[run])
    assert.ok(md.includes('记录 1 · '+status))
    if(category){
      assert.ok(md.includes(category))
      assert.ok(!md.includes(' · OK'))
    }
    if(mode==='spawnFailure') assert.ok(!run.events.some(e=>e.type==='connection_open'))
    if(mode==='invalid') assert.deepEqual(v.integration.records.filter(e=>e.kind==='frame').map(e=>e.status),['INVALID','ACCEPTED_SUBSET'])
    if(['rpcError','image','imageDuplicate','notification'].includes(mode)) {
      assert.equal(r.outstanding,0)
      assert.ok(!run.events.some(e=>e.type==='timeout'))
    }
    if(category==='LINE_LIMIT'){
      const limit=run.events.find(e=>e.kind==='limit')
      assert.equal(limit.id,1)
      assert.ok(limit.responseLineBytes>8388608)
      assert.ok(md.includes('responseLineBytes '+limit.responseLineBytes))
      assert.equal(limit.completeFrame,limit.responseFrameBytes!==null)
    }
  })
}
test('missing integration observations cannot restore OK',async()=>{
  const {spec,run}=await simulate({name:'stripped',mode:'invalid'})
  for(const remove of [e=>e.type==='integration',e=>e.kind==='fault'||e.status==='INVALID',e=>e.kind==='fault']){
    const records={...run,events:run.events.filter(e=>!remove(e))}
    assert.notEqual(verdict(spec,records).status,'OK')
    assert.ok(!report(spec,[records]).includes(' · OK'))
  }
})
test('invalid plans rejected before spawning',async()=>{
  for(const patch of [{name:'../bad'},{count:0},{count:11},{mode:'bogus'},{size:3},{size:1e8},{timeoutMs:99}]){
    await assert.rejects(simulate({name:'t',...patch}),/invalid simulation plan/)
  }
})
test('success requires matching observed frame and process close',async()=>{
  const {spec,run}=await simulate({name:'clean'})
  assert.equal(verdict(spec,run).status,'OK')
  for(const kind of ['spawn','frame','end']){
    assert.notEqual(verdict(spec,{...run,events:run.events.filter(e=>e.kind!==kind)}).status,'OK')
  }
  run.events.find(e=>e.kind==='frame').responseFrameSha256='0'.repeat(64)
  assert.notEqual(verdict(spec,run).status,'OK')
})
