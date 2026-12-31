import fs from 'node:fs'
import assert from 'node:assert/strict'
import {review} from './review.mjs'
import matrix from '../matrix.json' with {type:'json'}
import {sha256} from '../src/evidence.js'
const root=process.argv[2]??'stage/runs'
const runs=[],groups=new Map(),seen=new Set()
for(const t of matrix.runs){
  const file=root+'/'+t.id
  const raw=fs.readFileSync(file+'.json')
  const gate=fs.readFileSync(file+'.gate','utf8')
  const [boundary,probe]=gate.trim().split('\n').map(line=>JSON.parse(line))
  assert.equal(boundary.version,t.version)
  assert.deepEqual(Object.keys(boundary.interfaces),['lo'])
  assert.equal(probe.egress,'ENETUNREACH')
  assert.ok(probe.loopback.released&&probe.loopback.responded)
  const row=review(t,JSON.parse(raw))
  assert.ok(!seen.has(row.uuid))
  seen.add(row.uuid)
  row.recordSha256=sha256(raw)
  row.gateSha256=sha256(gate)
  runs.push(row)
  const key=[row.version,row.setting,row.payload].join('/')
  if(!groups.has(key)) groups.set(key,[])
  groups.get(key).push(row)
}
assert.equal(runs.length,24)
assert.equal(groups.size,8)
const ok=r=>r.status==='THREE_OK_SAME_PROCESS'
const sum=(a,p)=>a.filter(p).length
const range=a=>Math.min(...a)+'–'+Math.max(...a)
const lines=['# AgentRepro · Linux Codex 实测对照','',
'真实 CLI，离线 Responses 模拟器和合成 MCP 服务。每次独立命名空间，顺序为小响应、目标响应、小响应。','',
'在 '+runs.length+' 次执行中，'+sum(runs,ok)+' 次满足三次调用完成且使用相同 MCP 进程的判据。目标调用的 CLI 截断标记出现 '+sum(runs,r=>r.steps[1].cliTruncated)+' 次。日志中观察到限长警告 '+sum(runs,r=>r.warning)+' 次。','',
'| CLI | 设置 | 实测共享开关 | 目标正文 B | 行 B | 帧 B | 三次成功且同进程 | 第三次成功 |',
'|---|---|---|---:|---:|---:|---:|---:|']
for(const group of groups.values()){
  const r=group[0]
  assert.equal(group.length,3)
  lines.push('| '+[r.version,r.setting,r.sharing,r.payload,r.steps[1].line,r.steps[1].frame,sum(group,ok)+'/3',sum(group,x=>x.steps[2].ok)+'/3'].join(' | ')+' |')
}
lines.push('','## 逐次结果','','| 计划 | 判定 | CLI 目标文本 B（含提示） | 模拟 API 目标文本块 B | 毫秒 |','|---|---|---:|---:|---:|')
for(const r of runs) lines.push('| '+[r.id,r.status,r.steps[1].displayBytes,r.steps[1].apiTextBytes,r.elapsed].join(' | ')+' |')
lines.push('','目标文本块指下一请求中对应 function_call_output 的第二个 input_text，不含耗时说明。范围 '+range(runs.map(x=>x.steps[1].apiTextBytes))+' B。计时覆盖隔离内版本检查与本地实验，不能用作性能基准。','',
'回调完成仅说明 Writable 接收了提交。帧文件是发送前副本。后续成功依据工具进程同一 UUID、请求关联、CLI 完成事件及下一次请求中对应的正文标记。不能证明客户端完整保留大文本或 Rust 内部连接对象从未更换。','')
fs.writeFileSync(root+'/results.json',JSON.stringify(runs,null,2)+'\n')
fs.writeFileSync(root+'/comparison.md',lines.join('\n'))
console.log(lines.slice(0,15).join('\n'))
