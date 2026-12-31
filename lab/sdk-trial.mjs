import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {Server} from 'node:http'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {pack} from './pack.mjs'
import assert from 'node:assert/strict'
export async function trial(version,sharing,id){
  assert.ok(['default','off'].includes(sharing))
  const log=[],http=[],start=Date.now()
  const emit=Server.prototype.emit
  let server
  Server.prototype.emit=function(type,...args){
    if(type==='listening')server=this
    if(type==='request'){
      const [req,res]=args
      const parts=[],sse=[]
      const event={at:Date.now(),path:req.url}
      http.push(event)
      req.on('data',b=>parts.push(b))
      req.on('end',()=>event.body=pack(Buffer.concat(parts)))
      const write=res.write
      res.write=function(data,...rest){sse.push(data);return write.call(this,data,...rest)}
      res.once('finish',()=>event.sse=sse.join(''))
    }
    return emit.call(this,type,...args)
  }
  console.log=(...s)=>log.push(s.join(' '))
  process.argv[2]='9000000'
  await import('./sdk/model.mjs')
  await new Promise(resolve=>setTimeout(resolve,1000))
  assert.equal(server.address().address,'127.0.0.1')
  const config=`model = "scripted"
model_provider = "scripted"
approval_policy = "never"
sandbox_mode = "read-only"

[model_providers.scripted]
name = "scripted"
base_url = "http://127.0.0.1:4731/v1"
wire_api = "responses"

[mcp_servers.lab]
command = "node"
args = ["--import", "/lab/sdk-tap.mjs", "/lab/sdk/server.mjs"]
default_tools_approval_mode = "approve"
`
  fs.writeFileSync('/home/lab/.codex/config.toml',config)
  const options=sharing==='off'?['-c','features.mcp_connection_sharing=false']:[]
  const actual=execFileSync('/bin/codex',['--version'],{encoding:'utf8'}).trim()
  assert.equal(actual,'codex-cli '+version)
  const flag=execFileSync('/bin/codex',['features','list',...options],{encoding:'utf8'}).split('\n').find(x=>x.startsWith('mcp_connection_sharing '))
  if(sharing==='off')assert.ok(flag.endsWith('false'))
  const args=['exec','--skip-git-repo-check',...options,'go']
  const RUST_LOG='codex_rmcp_client=warn'
  const child=spawn('/bin/codex',args,{env:{...process.env,RUST_LOG},stdio:['ignore','pipe','pipe']})
  const spawned=Date.now()
  const stdout=[],stderr=[]
  child.stdout.on('data',b=>stdout.push(b))
  child.stderr.on('data',b=>stderr.push(b))
  let timeout=false
  const timer=setTimeout(()=>{timeout=true;child.kill('SIGKILL')},50000)
  const [code,signal]=await once(child,'close')
  const closed=Date.now()
  clearTimeout(timer)
  server.closeAllConnections()
  await new Promise(resolve=>server.close(resolve))
  Server.prototype.emit=emit
  await new Promise(resolve=>setTimeout(resolve,300))
  const files={}
  for(const f of fs.readdirSync('/tmp'))if(f.startsWith('sdk-'))files[f]=pack(fs.readFileSync('/tmp/'+f))
  const remaining=fs.readdirSync('/proc').filter(f=>/^\d+$/.test(f)&&+f!==process.pid)
  process.stdout.write(JSON.stringify({id,uuid:randomUUID(),source:'REAL_CLI_LOCAL_SDK',version,sharing,actual,flag,config,args,RUST_LOG,
    start,spawned,closed,end:Date.now(),pid:child.pid,code,signal,timeout,remaining,http,log,files,
    stdout:pack(Buffer.concat(stdout)),stderr:pack(Buffer.concat(stderr))})+'\n')
}
