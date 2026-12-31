import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {sha256} from '../src/evidence.js'
const version=process.argv[3]??'0.180.0'
assert.ok(['0.174.0','0.180.0'].includes(version))
if(version==='0.180.0'){
  await import('./run-tui71611.mjs')
  process.exit(process.exitCode??0)
}
const dir=process.argv[4]??'case71611/'+version
fs.mkdirSync(dir)
const save=(name,s)=>fs.writeFileSync(dir+'/'+name,s)
const exe='targets/'+version+'/codex'
if(!fs.existsSync(exe)){
  save('blocked.txt','BLOCKED missing '+exe+'\n')
  process.exitCode=2
}else{
  save('binary.sha256',sha256(fs.readFileSync(exe))+'  '+exe+'\n')
  for(const mode of ['SIGTERM','SIGKILL','normal']) for(let i=1;i<=3;i++){
    const id=mode+'-'+i
    const p=spawnSync('/bin/bash',['lab/isolate.sh',version,'71611',mode,id],{
      env:{PATH:'/usr/bin:/bin:'+process.execPath.slice(0,-5)},timeout:96000,maxBuffer:8*1024*1024})
    save(id+'.gate',p.stderr)
    save(id+(p.status===0?'.json':'.failed'),p.stdout)
    console.log(id,p.status,sha256(p.stdout))
    if(p.status!==0){process.exitCode=1;break}
  }
}
