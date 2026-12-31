import {inspectIntegration} from './integration-evidence.js'
import { validateCases, exact, token, integer } from './case-validator.js'

import {measureResponse} from './evidence.js'

const rpc = {instance:token, connection: token, generation: n => integer(n, 1), id: x => token(x) || integer(x, 0)}
const forms = new Map(Object.entries({
  connection_open: {instance:token},
  connection_close: {instance:token},
  request: {requestId: token},
  response: {requestId: token},
  call: {...rpc, tool:token, payload:x=>typeof x==="string" && x.isWellFormed(), startedMs:n=>integer(n,0), call_id: token},
  return: {...rpc, result: x => ['ok','tool_error','transport_error','closed'].includes(x)},
  limit: rpc,
  exit: {code: n => integer(n, 0, 255)},
  timeout: {...rpc, runId:token, call_id:token, atMs:n=>integer(n,0)},
  exception: {name: token}
}))

function check(e) {
  if (!e || !forms.has(e.type)) throw Error('unknown event')
  const fields = {...forms.get(e.type)}
  if (e.type === 'response' && Object.hasOwn(e,'done')) fields.done = x => x === true
  else if (e.type === 'response' || (e.type === 'request' && Object.hasOwn(e,'call_id')))
    fields.call_id = token
  if (e.type === 'response' && !e.done) fields.tool = token
  if (e.type === 'return' && e.result === 'ok') fields.output = x => typeof x === 'string'
  if (Object.hasOwn(e,'source')) fields.source = x=>['SYNTHETIC','COLLECTOR'].includes(x)
  if (e.type==='return' && e.result!=='ok' && Object.hasOwn(e,'errorSource'))
    fields.errorSource = token
  const missing = []
  for (const [key, test] of Object.entries(fields)) {
    if (!Object.hasOwn(e,key) && ['id','call_id','requestId','connection','generation'].includes(key))
      missing.push(key)
    else if (!test(e[key])) throw Error('invalid ' + key)
  }
  if (!exact(e, ['type', ...Object.keys(fields).filter(k => !missing.includes(k))]))
    throw Error('unexpected fields')
  return missing
}

export function analyze(spec, run) {
  if(Array.isArray(run?.events) && (spec?.integration || /^run-[0-9a-f-]{36}$/.test(run.runId) || run.events.some(e=>e?.type==="integration"))){
    const a=analyzeProtocol(spec,{...run,events:run.events.filter(e=>e?.type!=="integration")})
    a.integration=inspectIntegration(run.events)
    return a
  }
  return analyzeProtocol(spec,run)
}

function analyzeProtocol(spec,run){
  validateCases([spec])
  const a = {events:[], calls:[], missing:[], errors:[], exit:null, timeout:false, done:false}
  if (!exact(run,[...(Object.hasOwn(run ?? {},'identity') ? ['identity'] : []),'instances','runId','source','caseId','version','events']) || !['SYNTHETIC','COLLECTOR'].includes(run.source)
    || !token(run.runId) || !Array.isArray(run.instances) || run.caseId !== spec.id || run.version !== spec.version || !Array.isArray(run.events)) {
    a.errors.push('invalid run header, source, case or version')
    return a
  }
  a.source = run.source
  a.events = run.events
  if (Object.hasOwn(run,'identity')) {
    const v=run.identity
    const hashes=['caseFileSha256','binarySha256','environmentFingerprint']
    if (!exact(v,['executionNonce',...hashes]) || !token(v.executionNonce)
      || !hashes.every(k=>typeof v[k]==='string' && /^[a-f0-9]{64}$/.test(v[k]))) {
      a.errors.push('invalid identity')
      return a
    }
  }
  if (run.source==='COLLECTOR') a.missing.push('collector provenance unavailable')
  const live = new Map(), opened = new Set(), closed = new Set()
  const instances = new Map(), active = new Map(), slots = new Set(), openings = new Set()
  for (const x of run.instances) {
    if (!exact(x,['connection','generation','instance','openedFor']) || !token(x.instance)
        || !token(x.connection) || !token(x.openedFor) || !integer(x.generation,1)
        || instances.has(x.instance) || slots.has(x.connection+':'+x.generation) || openings.has(x.openedFor)) {
      a.errors.push('invalid instance registry')
      return a
    }
    instances.set(x.instance,x)
    slots.add(x.connection+':'+x.generation)
    openings.add(x.openedFor)
  }
  const requests = new Set(), ids = new Set(), keys = new Set(), generations = new Map()
  let next = 'request', requestId, current, broken = false
  const requireMatch = condition => { if (!condition) throw Error('conflicting order or identifier') }
  for (const [i,e] of run.events.entries()) {
    try {
      const absent = check(e)
      requireMatch(a.exit === null && (e.source ?? run.source) === run.source)
      if (e.type==='connection_open' || e.type==='connection_close') {
        const x=instances.get(e.instance)
        requireMatch(x && !a.timeout && (!a.done || e.type==='connection_close'))
        if (e.type==='connection_open') {
          requireMatch(!opened.has(x.instance) && !closed.has(x.instance))
          if (live.has(x.connection)) a.missing.push('missing connection close')
          live.set(x.connection,x.instance)
          opened.add(x.instance)
        } else {
          if (!opened.has(x.instance)) a.missing.push('missing connection open')
          else requireMatch(live.get(x.connection)===x.instance)
          live.delete(x.connection)
          closed.add(x.instance)
        }
        continue
      }
      if (e.type === 'exit') { a.exit = e.code; continue }
      if (e.type === 'timeout') {
        requireMatch(!absent.length && !broken && !a.timeout && next === 'return'
          && e.runId === run.runId && e.call_id === current.call_id
          && e.instance === current.instance && e.id === current.id
          && e.connection === current.connection && e.generation === current.generation
          && e.atMs - current.startedMs >= spec.timeoutMs)
        a.timeout = true
        a.timeoutUncertain = a.missing.length > 0
        a.timeoutCall = current.call_id
        continue
      }
      if (e.type === 'exception') { a.missing.push('exception'); continue }
      requireMatch(!a.timeout)
      if (absent.length) {
        a.missing.push('#' + i + ' missing ' + absent.join(','))
        broken = true
      }
      // Never guess the mapping after losing an identifier.
      if (broken) continue
      if (e.type === 'limit') requireMatch(next === 'return')
      else requireMatch(e.type === next)
      const key = JSON.stringify([e.instance,e.connection,e.generation,e.id])
      switch (e.type) {
        case 'request':
          requireMatch(!requests.has(e.requestId))
          if (current && !Object.hasOwn(e,'call_id')) {
            a.missing.push('missing output call_id')
            broken = true
            break
          }
          requireMatch(e.call_id === current?.call_id)
          requests.add(e.requestId)
          requestId = e.requestId
          next = 'response'
          break
        case 'response':
          requireMatch(e.requestId === requestId)
          if (e.done) { a.done = true; next = 'exit'; break }
          requireMatch(!ids.has(e.call_id))
          ids.add(e.call_id)
          requireMatch(e.tool === spec.steps[a.calls.length])
          current = {tool:e.tool,call_id:e.call_id, limit:false}
          a.calls.push(current)
          next = 'call'
          break
        case 'call': {
          const x = instances.get(e.instance)
          requireMatch(x && x.connection === e.connection && x.generation === e.generation)
          if (live.get(e.connection)!==e.instance || closed.has(e.instance))
            a.missing.push('missing live connection')
          const previous=active.get(e.connection)
          if (previous && previous!==e.instance && !closed.has(previous))
            a.missing.push('missing previous close')
          if (active.get(e.connection) !== e.instance) {
            requireMatch(x.openedFor === e.call_id && e.generation === (generations.get(e.connection) ?? 0)+1)
            active.set(e.connection,e.instance)
          }
          const bytes = Buffer.byteLength(e.payload)
          requireMatch(bytes === (spec.requestPayloadBytes ?? spec.payloadBytes) && e.tool === current.tool
            && e.startedMs >= (a.calls.at(-2)?.startedMs ?? 0))
          Object.assign(current,{requestPayloadBytes:bytes,instance:e.instance,startedMs:e.startedMs,payload:e.payload})
          requireMatch(e.call_id === current.call_id && !keys.has(key)
            && e.generation >= (generations.get(e.connection) ?? 1))
          keys.add(key)
          generations.set(e.connection,e.generation)
          Object.assign(current,{key,connection:e.connection,generation:e.generation,id:e.id})
          next = 'return'
          break
        }
        case 'limit':
          requireMatch(key === current.key && !current.limit)
          current.limit = true
          break
        case 'return':
          requireMatch(key === current.key)
          if (e.result === 'ok') {
            requireMatch(e.output.isWellFormed() && !closed.has(e.instance))
            const metrics=measureResponse(e.id,e.output)
            requireMatch(metrics.responsePayloadBytes === (spec.responsePayloadBytes ?? spec.payloadBytes))
            if (metrics.responsePayloadBytes===current.requestPayloadBytes) requireMatch(e.output===current.payload)
            Object.assign(current,metrics)
          } else {
            current.errorSource=e.errorSource ?? 'unknown'
            const expected=e.result==='tool_error' ? 'tool' : 'transport'
            if (current.errorSource!==expected) a.missing.push('unconfirmed error source')
          }
          current.closeObservedAtReturn = closed.has(e.instance)
          current.result = e.result
          next = 'request'
      }
    } catch (err) {
      a.errors.push('#' + i + ' ' + err.message)
      break
    }
  }
  if (a.done && !broken && instances.size !== [...generations.values()].reduce((n,g)=>n+g,0)) a.errors.push('unused instance')
  if (a.exit === null) a.missing.push('exit')
  if (!a.done) a.missing.push('final response')
  if (!a.calls.length) a.missing.push('tool call')
  if (!broken && !a.done) a.missing.push('expected ' + next)
  if (a.calls.length !== spec.steps.length) a.missing.push('expected steps: '+spec.steps.length)
  a.unlinked = broken
  return a
}
