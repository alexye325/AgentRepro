import {readFileSync,existsSync,lstatSync,realpathSync} from 'node:fs'
import {collect} from './src/collector.js'
import {verify} from './src/verify.js'
import {probeResponses} from './src/loopback.js'
import {basename} from 'node:path'

const matrix=JSON.parse(readFileSync('matrix.json'))
const checks={}
const check=(name,ok,detail,negative='BLOCKED')=>checks[name]={status:ok?'PASS':negative,detail}
const versions=['0.172.0','0.173.0','0.174.0']
const {targets,runs}=matrix
const labels=new Set(runs.map(r=>[r.version,r.sharing,r.payloadBytes,r.repetition].join('/')))
const expected=versions.flatMap(v=>(v==='0.174.0'?['default','off']:['default']).flatMap(s=>
  [8000000,9000000].flatMap(n=>[1,2,3].map(i=>[v,s,n,i].join('/')))))
check('matrix',targets.length===3 && versions.every(v=>targets.some(t=>t.version===v)) &&
  runs.length===24 && new Set(runs.map(r=>r.id)).size===24 && expected.every(k=>labels.has(k)),{versions,planned:runs.length})
const dirs=versions.map(v=>'targets/'+v)
check('isolatedVersionDirectories',dirs.every(d=>existsSync(d)&&lstatSync(d).isDirectory()) &&
  new Set(dirs.map(d=>realpathSync(d))).size===3 && targets.every(t=>t.directory==='targets/'+t.version),dirs)
check('targetDigestFormat',targets.length===3&&targets.every(t=>typeof t.sha256==='string'&&/^[0-9a-f]{64}$/.test(t.sha256)),targets)
check('runtime',process.version==='v24.22.3'&&process.platform==='linux',process.version)
const samples=[]
try{
  const probe=await probeResponses()
  check('loopbackResponses',probe.address==='127.0.0.1'&&probe.responded&&probe.released,probe)
}catch(e){check('loopbackResponses',false,e.message)}
check('networkIsolation',false,'Only loopback bound locally. No enforced outbound isolation verified.', 'NOT VERIFIED')
for(const mode of ['normal','invalid','timeout']){
  try{
    const {manifest:m,dir,digest}=await collect({name:'probe-'+mode,mode,timeoutMs:mode==='timeout'?500:5000},'synthetic-evidence')
    const result=verify(dir,digest)
    samples.push({mode,dir,digest,files:result.files,verdict:result.status})
    const p=m.process,t=m.transport
    check('integrity-'+mode,true,{digest,chainHead:m.chainHead})
    check('workspace-'+mode,p.cleaned&&!existsSync(p.cwd)&&p.meter[0]?.cwd===p.cwd,basename(p.cwd))
    check('environment-'+mode,p.meter[0]?.envKeys?.length===0,p.meter[0]?.envKeys)
    let reaped=false
    if(p.pid) try{process.kill(p.pid,0)}catch(e){reaped=e.code==='ESRCH'}
    check('reaped-'+mode,reaped && (mode!=='timeout'||(p.exit.signal==='SIGKILL'&&p.kills.some(k=>k.sent))),p.exit)
    if(mode==='normal'){
      check('mcp',m.status==='OK'&&p.exit.code===0,{pid:p.pid,instance:p.instance})
      const diagnostic=JSON.parse(readFileSync(dir+'/raw-stderr.bin','utf8').trim().split('\n')[1])
      check('rawCapture',t.observedStdoutBytes>0&&t.observedStderrBytes>0&&
        diagnostic.sha256===m.files['raw-stdout.bin'].sha256&&
        t.plannedBytes===t.submittedBytes&&t.callbackBytes===t.observedStdoutBytes&&t.callbackBytes===t.plannedBytes,t)
      check('syntheticReport',readFileSync(dir+'/report.md','utf8').includes('SYNTHETIC'),m.source)
    }
    check('expected-'+mode,m.status===({normal:'OK',invalid:'INVALID',timeout:'TIMEOUT'})[mode],m.status)
  }catch(e){check('capture-'+mode,false,e.message.slice(0,180))}
}
check('separateRuns',new Set(samples.map(s=>s.dir)).size===3,samples.length)
check('realReporting',false,'REAL pipeline not implemented; no REAL execution permitted')
check('targetBinaryAndSharing',false,'Exact binaries, hashes and sharing switch behavior unverified')
const status=Object.values(checks).every(c=>c.status==='PASS')?'READY_FOR_REVIEW':'BLOCKED'
console.log(JSON.stringify({source:'SYNTHETIC',status,checks,samples},null,2))
if(status==='BLOCKED') process.exitCode=2
