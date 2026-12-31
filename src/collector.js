import {mkdirSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {sha256} from './evidence.js'
import {simulate} from './simulate.js'
import {report} from './report-generator.js'

const binarySha256=sha256(readFileSync(process.execPath))
export async function collect(plan,root){
  const nonce=randomUUID()
  const dir=join(root,nonce)
  mkdirSync(dir,{recursive:true,mode:0o700})
  const path=file=>join(dir,file)
  for(const channel of ['stdout','stderr']) writeFileSync(path('raw-'+channel+'.bin'),'',{flag:'wx'})
  let captureError
  function capture(channel,chunk){
    try { appendFileSync(path('raw-'+channel+'.bin'),chunk) }
    catch(e){captureError=e}
  }
  const {spec,run,proc,exit,status,reason}=await simulate(plan,capture)
  if(captureError) throw captureError
  const {events,...header}=run
  const stream=path('normalized-events.jsonl')
  let previous='0'.repeat(64)
  for(const [index,event] of events.entries()){
    const eventSha256=sha256(JSON.stringify(event))
    const chainSha256=sha256(JSON.stringify([index,previous,eventSha256]))
    appendFileSync(stream,JSON.stringify({index,previous,eventSha256,chainSha256,event})+'\n')
    previous=chainSha256
  }
  writeFileSync(path('report.md'),report(spec,[run]))
  const files={}
  for(const file of ['raw-stdout.bin','raw-stderr.bin','normalized-events.jsonl','report.md']){
    const bytes=readFileSync(path(file))
    files[file]={size:bytes.length,sha256:sha256(bytes)}
  }
  const total=k=>proc.meter.some(x=>k in x)?proc.meter.reduce((n,x)=>n+(x[k]??0),0):null
  const transport={plannedBytes:total('planned'),submittedBytes:total('submitted'),
    callbackBytes:total('completed'),observedStdoutBytes:files['raw-stdout.bin'].size,
    observedStderrBytes:files['raw-stderr.bin'].size,
    frames:events.filter(e=>e.kind==='frame'||e.kind==='limit')}
  const manifest={source:'SYNTHETIC',executionNonce:nonce,spec,header,
    process:{...proc,pid:proc.pid??null,executable:proc.pid?process.execPath:null,
      executableSha256:proc.pid?binarySha256:null,node:process.version,os:process.platform,arch:process.arch,
      exit,deadlines:events.filter(e=>e.type==='timeout'||e.category==='WATCHDOG_TIMEOUT')},
    transport,files,eventCount:events.length,chainHead:previous,status,reason}
  const json=JSON.stringify(manifest,null,2)+'\n'
  writeFileSync(path('manifest.json'),json)
  const digest=sha256(json)
  writeFileSync(path('manifest.sha256'),digest+'\n')
  return {dir,digest,manifest}
}
