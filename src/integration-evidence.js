import {measureResponse} from './evidence.js'
import {MAX_MCP_STDIO_LINE_BYTES} from './evidence.js'

const states=new Map([
  ['PROTOCOL_INVALID','INVALID'],['CORRELATION_INVALID','INVALID'],
  ['WATCHDOG_TIMEOUT','TIMEOUT'],['SPAWN_ERROR','INCONCLUSIVE'],['LINE_LIMIT','INCONCLUSIVE'],
  ['IO_ERROR','INCONCLUSIVE'],['PROCESS_FAILURE','INCONCLUSIVE'],['UNSUPPORTED_MESSAGE','INCONCLUSIVE']
])
const reasons=new Set(['duplicate response','unmatched response','orphan response','wrong method'])

// Replay the order independently of runtime status and diagnostic traces.
export function inspectIntegration(events){
  const records=[], pending=new Set(), seen=new Set()
  let link, closeSeen=false, end, accepted=0, returned=0, bad=false, firstFault
  function fault(category,detail){
    const status=states.get(category)
    if(!status){bad=true;return}
    const reason=category==='CORRELATION_INVALID' && reasons.has(detail)?detail:category
    if(!firstFault || (status==='INVALID' && firstFault.status!=='INVALID') ||
      (status==='TIMEOUT' && firstFault.status==='INCONCLUSIVE')) firstFault={category,status,reason}
  }
  for(const e of events){
    if(e?.type==='call'){
      pending.add(e.id)
      if(!link || e.instance!==link.instance || e.connection!==link.connection || e.generation!==link.generation) bad=true
    }
    if(e?.type==='connection_close' && e.instance===link?.instance) closeSeen=true
    if(e?.type==='return'){
      returned++
      const frame=records.at(-1)
      if(frame?.kind!=='frame'||frame.id!==e.id||frame.isError!==(e.result==='tool_error')) bad=true
      else if(e.result==='ok' && typeof e.output==='string'){
        const expected=measureResponse(e.id,e.output)
        if(expected.responseFrameSha256!==frame.responseFrameSha256 || expected.responseFrameBytes!==frame.responseFrameBytes) bad=true
      }
    }
    if(e?.type!=='integration') continue
    records.push(e)
    if(end || e.seq!==records.length) bad=true
    if(link && (link.instance!==e.instance || link.connection!==e.connection || link.generation!==e.generation)){
      if(e.instance && e.connection && Number.isInteger(e.generation)) fault('CORRELATION_INVALID')
      else bad=true
    }
    switch(e.kind){
      case 'spawn':
        if(link || !Number.isInteger(e.pid)) bad=true
        link=e
        break
      case 'frame':
        if(!link || !Number.isSafeInteger(e.responseLineBytes) || e.responseLineBytes<0 ||
          e.responseLineBytes>MAX_MCP_STDIO_LINE_BYTES ||
          e.responseFrameBytes!==(e.includesLF?e.responseLineBytes+1:null) ||
          typeof e.responseFrameSha256!=='string'|| !/^[a-f0-9]{64}$/.test(e.responseFrameSha256)) bad=true
        if(e.response && e.expectedId!=null && e.id!==e.expectedId) fault('CORRELATION_INVALID','unmatched response')
        if(e.status==='INVALID') fault('PROTOCOL_INVALID')
        else if(e.response){
          if(!pending.delete(e.id)) fault('CORRELATION_INVALID',seen.has(e.id)?'duplicate response':pending.size?'unmatched response':'orphan response')
          else {
            seen.add(e.id)
            if(e.status==='OUT_OF_SCOPE') fault('UNSUPPORTED_MESSAGE')
            else if(e.status==='ACCEPTED_SUBSET') accepted++
            else bad=true
          }
        } else if(e.status!=='OUT_OF_SCOPE') bad=true
        break
      case 'limit':
        if(!(e.responseLineBytes>MAX_MCP_STDIO_LINE_BYTES)) bad=true
        fault('LINE_LIMIT')
        break
      case 'fault': fault(e.category,e.reason);break
      case 'end': end=e;break
      default: bad=true
    }
  }
  const incomplete=bad || !closeSeen || !link || !end || end.code!==0 || end.signal!==null || end.outstanding!==0 ||
    pending.size!==0 || accepted!==returned
  return {records,firstFault,incomplete}
}
