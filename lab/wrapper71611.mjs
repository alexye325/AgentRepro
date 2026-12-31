import fs from 'node:fs'
import {spawn} from 'node:child_process'
// Deliberately let the grandchild inherit all three descriptors directly.
const server=spawn('/bin/node',['--import','/lab/sdk-tap.mjs','/lab/sdk/server.mjs'],{stdio:'inherit'})
fs.appendFileSync('/tmp/tree',JSON.stringify({cli:process.ppid,wrapper:process.pid,server:server.pid,time:Date.now()})+'\n')
server.on('exit',(code,signal)=>{
  fs.appendFileSync('/tmp/end',JSON.stringify({code,signal,time:Date.now()})+'\n')
  process.exitCode=code??1
})
