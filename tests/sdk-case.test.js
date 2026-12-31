import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {inspectSdk} from '../lab/sdk-review.mjs'
import {sha256} from '../src/evidence.js'
import {verify} from '../src/verify.js'
import source from '../sdk-case/source.json' with {type:'json'}
import matrix from '../sdk-case/matrix.json' with {type:'json'}
import probes from '../preflight-output.json' with {type:'json'}
import lock from '../lab/sdk/package-lock.json' with {type:'json'}
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url))
test('upstream fixture and SDK archive pins',()=>{
  for(const [name,digest] of Object.entries(source.files)) assert.equal(sha256(read('lab/sdk/'+name)),digest)
  for(const name of ['@modelcontextprotocol/server','@modelcontextprotocol/core','zod']){
    const row=lock.packages['node_modules/'+name]
    assert.equal('sha512-'+createHash('sha512').update(read('sdk-case/packages/'+row.resolved.split('/').at(-1))).digest('base64'),row.integrity)
  }
})
test('offline replay uses recorded runtime even if verifier version differs',()=>{
  const v=Object.getOwnPropertyDescriptor(process,'version')
  try{
    Object.defineProperty(process,'version',{...v,value:'v24.0.0'})
    const x=probes.samples[0]
    assert.equal(verify(x.dir,x.digest).status,x.verdict)
  }finally{Object.defineProperty(process,'version',v)}
})
const logs=read('sdk-case/run-log.txt').toString().trim().split('\n')
for(const row of [...matrix.runs,...matrix.supplement]){
  const base='sdk-case/'+(row.series?'supplement':'runs')+'/'+row.id
  test('SDK captured evidence '+row.id,()=>{
    const raw=read(base+'.json')
    if(!row.series) assert.ok(logs.some(l=>l.startsWith(row.id+' ')&&l.endsWith(sha256(raw))))
    const result=inspectSdk(JSON.parse(raw),row,read(base+'.gate').toString())
    assert.equal(result.status,row.status)
    const big=result.calls.find(c=>c.tool==="big_output")
    assert.equal(big?.line??null,row.responseLineBytes)
    assert.equal(big?.frame??null,row.responseFrameBytes)
    assert.equal(result.status,['sdk-1','sdk-3'].includes(row.id)?'NOT_EXERCISED':
      result.flag==='true'?'CLOSED_CHAIN':'BOTH_OK')
    if(result.status==='CLOSED_CHAIN'){
      assert.equal(result.warnings.length,1)
      assert.ok(result.epipe)
      assert.ok(result.events.some(x=>x.event==='stdout-close'))
      assert.ok(result.events.some(x=>x.event==='exit'&&x.code===0))
      assert.equal(result.events.some(x=>x.event==='stdin-end'),!['sdk-5','sdk-6'].includes(row.id))
    }
  })
}
test('missing tool output or frame corruption cannot support the claim',()=>{
  const base='sdk-case/runs/sdk-4'
  const r=JSON.parse(read(base+'.json')),gate=read(base+'.gate').toString()
  r.http.pop()
  assert.equal(inspectSdk(r,matrix.runs[3],gate).status,'INCONCLUSIVE')
  r.files['sdk-events'].sha256='wrong'
  assert.throws(()=>inspectSdk(r,matrix.runs[3],gate))
})
test('startup without SDK output never yields a successful verdict',()=>{
  const base='acceptance/parallel/runs/sdk-2'
  const r=JSON.parse(read(base+'.json')),gate=read(base+'.gate').toString()
  assert.equal(inspectSdk(r,matrix.runs[1],gate).status,'NOT_EXERCISED')
  delete r.files['sdk-events']
  assert.equal(inspectSdk(r,matrix.runs[1],gate).status,'INCONCLUSIVE')
})
test('missing stdio in an otherwise successful run blocks BOTH_OK',()=>{
  const base='sdk-case/runs/sdk-10'
  const r=JSON.parse(read(base+'.json')),gate=read(base+'.gate').toString()
  delete r.files[Object.keys(r.files).find(k=>k.startsWith('sdk-out-'))]
  assert.equal(inspectSdk(r,matrix.runs[9],gate).status,'INCONCLUSIVE')
})
