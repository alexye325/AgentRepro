// Preload only inside the disposable namespace. Copy bytes without proxying pipes.
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
const key=randomUUID()
function log(event,data={}){
  fs.appendFileSync('/tmp/sdk-events',JSON.stringify({event,key,pid:process.pid,time:Date.now(),...data})+'\n')
}
log('start')
process.on('exit',code=>log('exit',{code}))
process.stdin.on('end',()=>log('stdin-end'))
process.stdout.on('close',()=>log('stdout-close'))
const push=process.stdin.push
process.stdin.push=function(b,...args){
  if(b) fs.appendFileSync('/tmp/sdk-in-'+key,b)
  return push.call(this,b,...args)
}
const write=process.stdout.write
process.stdout.write=function(b,enc,cb){
  const raw=Buffer.from(b,typeof enc==='string'?enc:undefined)
  fs.appendFileSync('/tmp/sdk-out-'+key,raw)
  const callback=typeof enc==='function'?enc:cb
  const ret=write.call(this,b,typeof enc==='string'?enc:undefined,function(err){
    log('callback',{bytes:raw.length,error:err?.code})
    if(callback)callback.call(this,err)
  })
  log('write',{bytes:raw.length})
  return ret
}
