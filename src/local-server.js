import {createInterface} from 'node:readline'
import {setTimeout as wait} from 'node:timers/promises'
import {sha256} from './evidence.js'

import {writeSync} from 'node:fs'
// fd 3 carries only synthetic telemetry, never application stdout.
const meter=data=>{if(process.argv[3]==='meter') writeSync(3,JSON.stringify(data)+'\n')}
meter({envKeys:Object.keys(process.env),cwd:process.cwd()})
const write=b=>new Promise((resolve,reject)=>{
  process.stdout.write(b,e=>{
    if(e) return reject(e)
    meter({completed:b.length})
    resolve()
  })
  meter({submitted:b.length})
})
function send(b){
  meter({planned:b.length})
  return write(b)
}
const encode=o=>Buffer.from(JSON.stringify(o)+'\n')
const reply=(id,text,fail=false)=>encode({jsonrpc:'2.0',id,result:{
  content:[{type:'text',text}],...(fail?{isError:true}:{})}})
console.error('SYNTHETIC ready')
if(process.argv[2]==='orphan') await send(reply(999,'orphan'))
for await(const line of createInterface({input:process.stdin})){
  const q=JSON.parse(line)
  if(q.jsonrpc!=='2.0'||q.method!=='tools/call'||q.params.name!=='echo') throw Error('request')
  const {mode,size}=q.params.arguments
  if(!Number.isSafeInteger(size)||size<4||size>16777216) throw Error('size')
  if(mode==='notification') await send(encode({jsonrpc:'2.0',method:'notifications/initialized'}))
  if(['rpcError','image','imageWrong','imageDuplicate'].includes(mode)){
    const msg={jsonrpc:'2.0',id:mode==='imageWrong'?999:q.id}
    if(mode==='rpcError') msg.error={code:-32603,message:'synthetic'}
    else msg.result={content:[{type:'image',data:'AA==',mimeType:'image/png'}]}
    await send(encode(msg))
    if(mode==='imageDuplicate') await send(encode(msg))
    continue
  }
  if(mode==='exit') process.exit(17)
  if(mode==='timeout') await wait(60000)
  const text=mode==='unicode'?'🌊'+'x'.repeat(size-4):'x'.repeat(size)
  const b=reply(mode==='wrong'?String(q.id):q.id,text,mode==='business')
  console.error(JSON.stringify({id:q.id,plannedBytes:b.length,sha256:sha256(b)}))
  if(mode==='invalid') await send(encode({hello:'world'}))
  meter({planned:b.length})
  if(mode==='unicode'){
    const cut=b.indexOf('🌊')+1
    await write(b.subarray(0,cut))
    await wait(60)
    await write(b.subarray(cut))
  } else if(mode==='split'){
    for(let i=0;i<b.length;i+=8192) await write(b.subarray(i,i+8192))
  } else await write(b)
  if(mode==='duplicate') await send(b)
}
if(process.argv[2]==='watchdog') await wait(60000)
