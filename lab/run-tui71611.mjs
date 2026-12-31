import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import fs from 'node:fs'
import {sha256} from '../src/evidence.js'
import {preflight} from './tui-preflight.mjs'
const check=await preflight()
console.log(JSON.stringify(check))
if(check.status!=='READY')process.exit(2)
const dir=process.argv[4]??'case71611/tui/runs'
fs.mkdirSync(dir)
async function group(mode){
  for(let n=1;n<=3;n++){
    const id=mode+'-'+n,base=dir+'/'+id
    try{
      const {stdout,stderr}=await promisify(execFile)('/bin/bash',['lab/isolate.sh','0.180.0','tui71611',mode,id],{
        env:{PATH:process.env.PATH},maxBuffer:8388608,timeout:96000})
      fs.writeFileSync(base+'.gate',stderr)
      fs.writeFileSync(base+'.json',stdout)
      const r=JSON.parse(stdout)
      console.log(id,r.error??'captured',sha256(stdout))
      if(r.error)process.exitCode=1
    }catch(e){
      fs.writeFileSync(base+'.failed',String(e.stderr||e.message))
      process.exitCode=1
    }
  }
}
await Promise.all(['SIGKILL','normal','SIGTERM'].map(group))
