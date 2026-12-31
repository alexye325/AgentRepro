import test from 'node:test'
import assert from 'node:assert/strict'
import {sample,spec} from './helpers.js'
import {report} from '../src/report-generator.js'
test('synthetic evidence and invalid run index',()=>{
  const runs=[sample(),sample((e,r)=>{delete e[3].id;r.runId='trial2'}),sample((_,r)=>{r.runId='trial3';r.version='bad'})]
  const md=report(spec,runs)
  for (const item of ['SYNTHETIC',spec.version,process.version,process.platform,'RECONNECTED',
    'missing id','INVALID','事件','校验错误','无效运行记录\n\n3']) assert.ok(md.includes(item),item)
  assert.equal(md,report(spec,runs))
  assert.throws(()=>report(spec,null))
  assert.throws(()=>report({},[]))
})
test('missing runs are not silently accepted',()=>{
  assert.match(report(spec,[]),/记录数与计划不符/)
})
