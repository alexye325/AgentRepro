import {sha256} from './evidence.js'
import {validateCases} from './case-validator.js'
import {verdict} from './verdict-engine.js'
// Canonicalize JSON keys so reordering fields cannot hide an event replay.
function canonical(value) {
  return JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v)
}

export function auditBatch(spec,runs) {
  validateCases([spec])
  if (!Array.isArray(runs)) throw new TypeError('Expected runs array')
  const seen = new Map()
  const results = runs.map((run,i)=>{
    const v = verdict(spec,run)
    if (v.status === 'INVALID') return v
    const trace = canonical(run.events.map(({atMs,startedMs,runId,...event})=>event))
    const keys = ['id:'+run.runId,'trace:'+sha256(trace)]
    if (run.identity) keys.push('nonce:'+run.identity.executionNonce)
    const prior = keys.map(k=>seen.get(k)).find(n=>n !== undefined)
    for (const k of keys) if (!seen.has(k)) seen.set(k,i+1)
    if (prior === undefined) return v
    return {...v,status:'INVALID',recovery:null,reason:'重复记录',errors:['duplicate of #'+prior]}
  })
  const sameCaseFile = new Set(runs.map(r=>r?.identity?.caseFileSha256)).size === 1
  const complete = sameCaseFile && runs.every(r=>r?.identity) && results.length === spec.repeat && results.every(v=>!['INVALID','INCOMPLETE','INCONCLUSIVE'].includes(v.status))
  return {results,complete,independenceVerified:false}
}

// Export only enumerated labels and derived metrics. Aliases preserve equality
// within a run without exposing the original identifiers.
function timeline(v) {
  const names=new Map()
  function alias(group,value) {
    const key=JSON.stringify([group,value])
    if (!names.has(key)) names.set(key,group+(names.size+1))
    return names.get(key)
  }
  if (v.errors.length || v.status==='INVALID') return ['无效记录，事件已隔离']
  return v.events.map((e,i)=>{
    const row=[i,e.type]
    for (const k of ['requestId','call_id','connection','instance'])
      if (Object.hasOwn(e,k)) row.push(alias(k,e[k]))
    if (Object.hasOwn(e,'id')) row.push(alias('rpc',[e.instance,e.id]))
    if (e.result) row.push(e.result,['tool','transport'].includes(e.errorSource)?e.errorSource:'')
    if (e.type==='exit') row.push(e.code)
    return row.join(' ').trimEnd()
  })
}

export function report(spec,runs,runtime={os:process.platform,arch:process.arch,node:process.version}) {
  if (![runtime.os,runtime.arch,runtime.node].every(v=>typeof v==='string' && /^[a-zA-Z0-9_.+-]{1,64}$/.test(v))) throw new TypeError('invalid report runtime')
  const {results,complete}=auditBatch(spec,runs)
  const lines=['# AgentRepro · 脱敏报告','',runtime.os+' '+runtime.arch+' '+runtime.node,
    '案例 C1 · '+spec.version+' · '+spec.fixture+' × '+spec.steps.length,
    '计划次数 '+spec.repeat+'，收到记录 '+runs.length,
    complete?'记录齐全，独立来源未验证':spec.integration?'批次未通过完整性检查（集成样例无独立身份凭据）':'批次未通过完整性检查']
  if (runs.length!==spec.repeat) lines.push('记录数与计划不符')
  const invalid=[]
  for (const [i,v] of results.entries()) {
    if (v.status==='INVALID') invalid.push(i+1)
    lines.push('', '## '+(v.source ?? 'UNKNOWN')+' · 记录 '+(i+1)+' · '+v.status,
      v.status==='TIMEOUT' && v.timeoutCall && !v.integration?.firstFault?'调用等待超时':v.reason,v.recovery ?? '',
      '缺失证据或异常：'+(v.missing.join('，') || '无已识别项'),
      '校验错误：'+(v.errors.join('，') || '无'),
      '事件（标识符为本记录内别名）','~~~',...timeline(v),'~~~')
    if(v.integration){
      const {firstFault,records}=v.integration
      const aliases=new Map()
      const alias=(group,id)=>{
        if(id==null) return '-'
        const key=JSON.stringify([group,id])
        if(!aliases.has(key)) aliases.set(key,group+(aliases.size+1))
        return aliases.get(key)
      }
      if(firstFault) lines.push('集成故障 '+firstFault.category)
      for(const e of records){
        if(!['frame','limit'].includes(e.kind)) continue
        const line=Number.isSafeInteger(e.responseLineBytes)?e.responseLineBytes:'未知'
        const frame=Number.isSafeInteger(e.responseFrameBytes)?e.responseFrameBytes:'不可用'
        const hash=typeof e.responseFrameSha256==='string' && /^[a-f0-9]{64}$/.test(e.responseFrameSha256)?e.responseFrameSha256:'不可用'
        const label=e.kind==='limit'?'LINE_LIMIT':['ACCEPTED_SUBSET','INVALID','OUT_OF_SCOPE'].includes(e.status)?e.status:'未知'
        const scope=[alias('conn',e.connection),alias('proc',e.instance),alias('rpc',e.id),'expected='+alias('rpc',e.expectedId??(e.kind==='limit'?e.id:null))].join(' ')
        lines.push(label+' · '+scope+' · responseLineBytes '+line+' · responseFrameBytes '+frame+' · SHA-256 '+hash)
      }
      continue
    }
    for(const [j,c] of v.calls.entries()) {
      lines.push('步骤 '+(j+1)+' · requestPayloadBytes '+(c.requestPayloadBytes??'未知'))
      if(c.responseFrameSha256) lines.push('responsePayloadBytes '+c.responsePayloadBytes+
        ' · responseLineBytes '+c.responseLineBytes+'（不含 LF）'+
        ' · responseFrameBytes '+c.responseFrameBytes+'（含 LF） · responseFrameSha256 '+c.responseFrameSha256)
    }
  }
  return [...lines,'','## 无效运行记录','',invalid.join(', ')||'无',''].join('\n')
}
