import {mkdtempSync,rmSync,existsSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {Registry} from './registry.js'
import {readTools} from './async-stdio.js'
import {verdict} from './verdict-engine.js'
import {sha256} from './evidence.js'

import {integer,token} from './case-validator.js'
const modes=new Set(['normal','unicode','split','exit','timeout','business','wrong','orphan','duplicate','invalid',
  'image','imageWrong','imageDuplicate','notification','rpcError','watchdog','readFailure','spawnFailure','stdinFailure','stderrFailure'])
const uid=prefix=>prefix+'-'+randomUUID()
export async function simulate(plan,capture=()=>{}){
  const cwd=mkdtempSync('/tmp/agentrepro-')
  const proc={cwd,started:new Date().toISOString(),kills:[],meter:[],argv:['<local-server>',plan.mode??'normal','meter']}
  try {
    const result=await execute(plan,cwd,proc,capture)
    return {...result,proc}
  } finally {
    proc.ended=new Date().toISOString()
    rmSync(cwd,{recursive:true,force:true})
    proc.cleaned=!existsSync(cwd)
  }
}
async function execute({name,mode='normal',size=32,count=1,timeoutMs=10000},cwd,proc,capture){
  if(!token(name)||!modes.has(mode)||!integer(size,4,16777216)||!integer(count,1,10)||!integer(timeoutMs,100,60000))
    throw new TypeError('invalid simulation plan')
  const spec={integration:true,schema:3,id:name,version:'synthetic-v1',fixture:'echo',steps:Array(count).fill('echo'),
    requestPayloadBytes:1,responsePayloadBytes:size,repeat:1,timeoutMs}
  writeFileSync(cwd+'/config.json',JSON.stringify({spec,mode}),{flag:'wx'})
  const scope={generation:1,connection:uid('conn'),instance:uid('proc')}
  const link={...scope}
  Object.assign(proc,link)
  const events=[], traces=[], registry=new Registry()
  const run={source:'SYNTHETIC',caseId:name,version:spec.version,runId:uid('run'),events,instances:[]}
  const now=()=>Math.floor(performance.now())
  const trace=(type,data={})=>traces.push({type,ms:now(),...data})
  let seq=0
  function observe(kind,data={}){
    events.push({type:'integration',seq:++seq,...link,kind,...data})
  }
  let child
  try { child=spawn(mode==='spawnFailure'?process.execPath+'/missing':process.execPath,[fileURLToPath(new URL('./local-server.js',import.meta.url)),mode,'meter'],
    {cwd,shell:false,env:{},stdio:['pipe','pipe','pipe','pipe']})
  } catch(err){
    observe('fault',{category:'SPAWN_ERROR',reason:err.code??'spawn'})
    observe('end',{code:null,signal:null,outstanding:0})
    const {status,reason}=verdict(spec,run)
    return {spec,run,traces,diagnostics:'',exit:null,outstanding:0,status,reason}
  }
  const closed=new Promise(resolve=>child.once('close',(code,signal)=>resolve({code,signal})))
  let diagnostics='',timer,current,failed,expired=false,submitted=0
  const fault=(category,reason,extra={})=>{
    failed=true
    const data={category,reason,expectedId:current?.id??null,...extra}
    observe('fault',data)
    trace('fault',data)
  }
  const started=new Promise(resolve=>{
    child.once('spawn',()=>resolve(true))
    child.once('error',e=>{fault(child.pid?'IO_ERROR':'SPAWN_ERROR',e.code??'child');resolve(false)})
  })
  child.stdin.on('error',e=>fault('IO_ERROR',e.code??'stdin'))
  let meter=''
  child.stdio[3].on('data',b=>{meter+=b})
  child.stdio[3].on('error',()=>fault('IO_ERROR','meter'))
  child.stderr.on('error',()=>fault('IO_ERROR','stderr'))
  child.stderr.on('data',b=>{capture('stderr',b);diagnostics+=b})
  function kill(reason){
    proc.kills.push({reason,time:new Date().toISOString(),signal:'SIGKILL',sent:child.kill('SIGKILL')})
  }
  const opened=await started

  function next(output){
    const requestId=uid('resp')
    events.push({type:'request',requestId,...(output?{call_id:output.call_id}:{})})
    if(output){
      trace('function_call_output',{requestId,call_id:output.call_id,isError:output.isError,
        bytes:Buffer.byteLength(output.text),sha256:sha256(output.text)})
      submitted++
    }
    if(submitted===count){
      events.push({type:'response',requestId,done:true})
      trace('final',{requestId,outputs:submitted})
      child.stdin.end()
      return
    }
    const call_id=uid('call'),id=submitted+1
    const request={jsonrpc:'2.0',id,method:'tools/call',params:{name:'echo',arguments:{mode,size,payload:'x'}}}
    events.push({type:'response',requestId,tool:'echo',call_id})
    if(!submitted) run.instances.push({...link,openedFor:call_id})
    current={type:'call',...link,tool:'echo',payload:'x',startedMs:now(),call_id,id}
    registry.issue(scope,request,call_id)
    events.push(current)
    trace('send',{...scope,request,call_id,requestId})
    const data=Buffer.from(JSON.stringify(request)+'\n')
    if(mode==='stdinFailure') child.stdin.destroy()
    child.stdin.write(data,err=>{
      if(err){fault('IO_ERROR','stdin');kill('stdin')}
    })
    function deadline(){
      const atMs=now()
      if(atMs-current.startedMs<timeoutMs){
        timer=setTimeout(deadline,timeoutMs-(atMs-current.startedMs))
        return
      }
      expired=true
      events.push({type:'timeout',...link,id,call_id,runId:run.runId,atMs})
      trace('deadline',{id,call_id})
      kill('deadline')
    }
    timer=setTimeout(deadline,timeoutMs)
  }

  const watchdog=setTimeout(()=>{fault('WATCHDOG_TIMEOUT','watchdog');kill('watchdog')},mode==='watchdog'?1000:timeoutMs*count+5000)
  let exit
  try {
    if(opened){
    proc.pid=child.pid
    if(mode==='stderrFailure') child.stderr.destroy(new Error('synthetic stderr failure'))
    trace('spawn',{pid:child.pid,mode,...scope})
    observe('spawn',{pid:child.pid})
    events.push({type:'connection_open',instance:scope.instance})
    if(mode==='orphan') child.stdin.end()
    else next()
    if(mode==='readFailure') child.stdout.destroy(new Error('synthetic stdout failure'))
    for await(const item of readTools(child.stdout,m=>{
      trace('read',m)
      if(m.kind==='limit') observe('limit',{id:current?.id??null,responseLineBytes:m.lineBytes,
        responseFrameBytes:m.frameBytes,completeFrame:m.frameBytes!==null,consumed:m.consumed})
    },b=>capture('stdout',b))){
      const {texts,...meta}=item
      trace('frame',{...scope,...meta,texts})
      observe('frame',{...meta,expectedId:current?.id??null})
      if(expired) break
      if(item.status==='INVALID'){
        fault('PROTOCOL_INVALID',item.reason)
        continue
      }
      if(!item.response) continue
      let call_id
      try {call_id=registry.take(scope,item.id)}
      catch(err){fault('CORRELATION_INVALID',err.message,{id:item.id});break}
      clearTimeout(timer)
      current=null
      if(item.status==='OUT_OF_SCOPE'){
        fault('UNSUPPORTED_MESSAGE',item.reason,{id:item.id,call_id})
        child.stdin.end()
        continue
      }
      const text=texts.join('')
      events.push({type:'return',...link,id:item.id,...(item.isError?
        {result:'tool_error',errorSource:'tool'}:{result:'ok',output:text})})
      next({call_id,text,isError:item.isError})
    }
    }
  } catch(err){
    fault(err.code==='LINE_LIMIT'?'LINE_LIMIT':'IO_ERROR',err.code??'stdout')
  } finally {
    clearTimeout(timer)
    if(!child.stdin.writableEnded) child.stdin.destroy()
    if((failed||registry.size) && child.exitCode===null && !child.signalCode) kill('cleanup')
    exit=await closed
    clearTimeout(watchdog)
    for(const line of meter.trim().split('\n').filter(Boolean)){
      try {proc.meter.push(JSON.parse(line))} catch {fault('IO_ERROR','partial meter')}
    }
    trace('close',exit)
    if(opened && !expired && !failed && (exit.code!==0 || registry.size)) fault('PROCESS_FAILURE','unclean exit')
    observe('end',{...exit,outstanding:registry.size})
    if(opened && !expired) events.push({type:'connection_close',instance:scope.instance})
    if(opened && exit.code!==null) events.push({type:'exit',code:exit.code})
  }
  const {status,reason}=verdict(spec,run)
  return {spec,run,traces,diagnostics,exit,outstanding:registry.size,status,reason}
}
