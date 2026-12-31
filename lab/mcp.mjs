import fs from 'node:fs'
import {createInterface} from 'node:readline'
import {randomUUID} from 'node:crypto'
import {sha256} from '/src/evidence.js'
const instance=randomUUID()
const log=(event,extra={})=>fs.appendFileSync('/tmp/trace',JSON.stringify({at:Date.now(),instance,pid:process.pid,event,...extra})+'\n')
log('open')
process.stdout.on('error',e=>log('error',{code:e.code}))
process.on('exit',code=>log('exit',{code}))
const size=Number(process.argv[2])
const tool={name:'sample',annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},description:'Return local test fixture',inputSchema:{type:'object',properties:{step:{type:'integer'}},required:['step']}}
for await(const line of createInterface({input:process.stdin})){
  const q=JSON.parse(line)
  const step=q.params?.arguments?.step
  log('request',{request:q,step})
  if(q.id===undefined) continue
  let result
  switch(q.method){
    case 'initialize': result={protocolVersion:q.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'probe',version:'1.0.0'}};break
    case 'tools/list': result={tools:[tool]};break
    case 'tools/call': {
      const marker='PROBE_STEP_'+step+'_'
      const text=step===2?marker+'x'.repeat(size-marker.length):marker+'ok'
      result={content:[{type:'text',text}]}
      break
    }
    default:result={}
  }
  const b=Buffer.from(JSON.stringify({jsonrpc:'2.0',id:q.id,result})+'\n')
  const fields={id:q.id,step}
  fs.appendFileSync('/tmp/frames-'+instance,b)
  log('plan',{...fields,lineBytes:b.length-1,frameBytes:b.length,sha256:sha256(b)})
  await new Promise(resolve=>{
    process.stdout.write(b,err=>{log('callback',{...fields,completed:err?0:b.length,error:err?.code});resolve()})
    log('submitted',{...fields,bytes:b.length})
  })
}
log('stdin-eof')
