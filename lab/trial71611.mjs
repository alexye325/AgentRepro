import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:http'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'
import {pack} from './pack.mjs'
function state(pid){
  try{
    const stat=fs.readFileSync('/proc/'+pid+'/stat','utf8')
    const a=stat.slice(stat.lastIndexOf(')')+2).split(' ')
    const fd=[0,1,2].map(i=>{
      try{return fs.readlinkSync('/proc/'+pid+'/fd/'+i)}catch(e){return e.code}
    })
    return {pid,state:a[0],ppid:+a[1],start:a[19],fd,stat}
  }catch(e){if(e.code==='ENOENT')return null;throw e}
}
export async function trial(version,mode,id){
  assert.ok(['normal','SIGTERM','SIGKILL'].includes(mode))
  const actual=execFileSync('/bin/codex',['--version'],{encoding:'utf8'}).trim()
  assert.equal(actual,'codex-cli '+version)
  const config=`
model = "scripted"
model_provider = "scripted"
approval_policy = "never"
sandbox_mode = "read-only"

[model_providers.scripted]
name = "scripted"
base_url = "http://127.0.0.1:4731/v1"
wire_api = "responses"

[mcp_servers.lab]
command = "node"
args = ["/lab/wrapper71611.mjs"]
default_tools_approval_mode = "approve"
`
  fs.writeFileSync('/home/lab/.codex/config.toml',config)
  const r={version,actual,id,mode,uuid:randomUUID(),config,start:Date.now(),http:[],samples:[],signals:[],files:{}}
  let cli,tree,initial
  function sample(label){
    const s={label,time:Date.now(),cli:state(cli.pid),wrapper:state(tree.wrapper),server:state(tree.server)}
    r.samples.push(s)
    return s
  }
  function send(target,signal){
    const p=sample('before-'+target)[target]
    assert.ok(p&&p.pid>1&&p.pid!==process.pid&&p.pid!==cli.pid&&p.start===initial[target].start)
    assert.equal(p.pid,tree[target])
    assert.ok(target==='wrapper'?p.ppid===cli.pid:p.ppid===1)
    process.kill(p.pid,signal)
    r.signals.push({target,pid:p.pid,signal,time:Date.now()})
  }
  const api=createServer(async(req,res)=>{
    try{
      const parts=[]
      for await(const b of req)parts.push(b)
      const raw=Buffer.concat(parts)
      const n=r.http.length
      const h={body:pack(raw),time:Date.now(),path:req.url}
      r.http.push(h)
      assert.ok(n<=3)
      if(n===1){
        tree=JSON.parse(fs.readFileSync('/tmp/tree','utf8').trim())
        initial=sample('initial')
        assert.equal(tree.cli,cli.pid)
        assert.equal(initial.wrapper.ppid,cli.pid)
        assert.equal(initial.server.ppid,tree.wrapper)
        if(mode!=='normal'){
          send('wrapper',mode)
          for(const ms of [20,180,800]){await sleep(ms);sample('after-wrapper')}
        }
      }
      if(n===2&&mode!=='normal'){
        sample('second-returned')
        send('server','SIGKILL')
        await sleep(300)
        sample('after-server')
      }
      const item=n<3?{type:'function_call',call_id:'call-'+n,namespace:'mcp__lab',name:'weather',
        arguments:JSON.stringify({city:['Oslo','Paris','Tokyo'][n]})}:
        {type:'message',role:'assistant',id:'msg',content:[{type:'output_text',text:'done'}]}
      const usage={input_tokens:0,input_tokens_details:null,output_tokens:0,output_tokens_details:null,total_tokens:0}
      h.sse=[{type:'response.created',response:{id:'r'}},{type:'response.output_item.done',item},
        {type:'response.completed',response:{id:'r',usage}}].map(e=>'event: '+e.type+'\ndata: '+JSON.stringify(e)+'\n\n').join('')
      h.sent=Date.now()
      res.writeHead(200,{'content-type':'text/event-stream'})
      res.end(h.sse)
    }catch(e){r.error=e.stack;res.writeHead(400);res.end()}
  })
  api.listen(4731,'127.0.0.1')
  await once(api,'listening')
  r.args=['exec','--skip-git-repo-check','go']
  cli=spawn('/bin/codex',r.args,{env:{...process.env,RUST_LOG:'codex_rmcp_client=warn'},stdio:['ignore','pipe','pipe']})
  r.pid=cli.pid
  const out=[],err=[]
  cli.stdout.on('data',b=>out.push(b))
  cli.stderr.on('data',b=>err.push(b))
  const timer=setTimeout(()=>{r.timeout=true;cli.kill('SIGKILL')},40000)
  ;[r.code,r.signal]=await once(cli,'exit')
  clearTimeout(timer)
  r.exit=Date.now()
  api.closeAllConnections()
  api.close()
  for(const ms of [0,100,900]){
    await sleep(ms)
    if(tree)sample('cleanup')
  }
  for(const f of fs.readdirSync('/tmp'))if(f.startsWith('sdk-')||['tree','end'].includes(f)) r.files[f]=pack(fs.readFileSync('/tmp/'+f))
  r.stdout=pack(Buffer.concat(out));r.stderr=pack(Buffer.concat(err))
  r.remaining=fs.readdirSync('/proc').filter(x=>/^\d+$/.test(x)&&+x!==process.pid)
  process.stdout.write(JSON.stringify(r)+'\n')
}
