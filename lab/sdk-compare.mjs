import fs from 'node:fs'
import assert from 'node:assert/strict'
import matrix from '../sdk-case/matrix.json' with {type:'json'}
import {inspectSdk} from './sdk-review.mjs'
import {sha256} from '../src/evidence.js'
const root=process.argv[2]??'sdk-case'
const records=[],seen=new Set(),sessions=new Set()
for(const t of [...matrix.runs,...(root==='sdk-case'||fs.existsSync(root+'/supplement')?matrix.supplement:[])]){
  const base=root+'/'+(t.id.startsWith('extra')?'supplement':'runs')+'/'+t.id
  const bytes=fs.readFileSync(base+'.json')
  const gate=fs.readFileSync(base+'.gate','utf8')
  const v=inspectSdk(JSON.parse(bytes),t,gate)
  assert.ok(v.session&&!sessions.has(v.session)&&!seen.has(v.uuid))
  seen.add(v.uuid);sessions.add(v.session)
  records.push({...v,sha256:sha256(bytes),gateSha256:sha256(gate)})
}
fs.writeFileSync(root+'/results.json',JSON.stringify(records,null,2)+'\n')
const table=['| 编号 | 版本 | 配置 | 共享 | 工具行 B | 关闭警告 | weather 到达服务 | 判定 |','|---|---|---|---|---:|---:|---|---|']
for(const r of records)table.push('| '+[r.id,r.version,r.sharing,r.flag,r.calls.find(c=>c.tool==='big_output')?.line??'未发送',r.warnings.length,r.calls.some(c=>c.tool==='weather')?'是':'否',r.status].join(' | ')+' |')
fs.writeFileSync(root+'/comparison.md',table.join('\n')+'\n')
console.log(table.join('\n'))
