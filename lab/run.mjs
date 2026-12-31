import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import matrix from '../matrix.json' with {type:'json'}
import {sha256} from '../src/evidence.js'
if(process.argv[2]==="--71611"){await import("./run71611.mjs");process.exit(process.exitCode??0)}
const sdk=process.argv[2]==='--sdk'
const root=sdk?(process.argv[3]??'sdk-case/runs'):(process.argv[2]??'stage/runs')
mkdirSync(root)
const queue=sdk?JSON.parse(readFileSync('sdk-case/matrix.json')).runs:matrix.runs.slice()
async function worker(){
  while(queue.length){
    const t=queue.shift()
    const f=root+'/'+t.id
    try{
      const {stdout,stderr}=await promisify(execFile)('/bin/bash',['lab/isolate.sh',t.version,...(sdk?['sdk',t.sharing]:[t.sharing,String(t.payloadBytes)]),t.id],
        {env:{PATH:process.env.PATH},timeout:100000,maxBuffer:32*1024*1024})
      writeFileSync(f+'.gate',stderr)
      const r=JSON.parse(stdout)
      if((r.trialId??r.id)!==t.id||(r.actualVersion??r.actual)!=='codex-cli '+t.version) throw Error('version')
      writeFileSync(f+'.json',stdout)
      console.log(t.id,r.version,r.flag,r.code,(r.api??r.http).length,r.stdout.size,sha256(stdout))
    }catch(e){
      writeFileSync(f+'.failure',e.stderr??e.message)
      console.log(t.id,'FAILED')
      process.exitCode=1
    }
  }
}
if(sdk) await worker()
else await Promise.all([worker(),worker(),worker()])
