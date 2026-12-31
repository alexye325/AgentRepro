import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import http from 'node:http'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {pack} from './pack.mjs'

export async function trial(version,sharing,payload,trialId){
  const uuid=randomUUID(),api=[],start=Date.now()
  const server=http.createServer(async(req,res)=>{
    const chunks=[]
    for await(const c of req) chunks.push(c)
    const raw=Buffer.concat(chunks)
    const event={at:Date.now(),path:req.url,body:pack(raw)}
    if(!req.url.endsWith('/responses')) return res.writeHead(404).end()
    api.push(event)
    if(api.length>4) return res.writeHead(400).end()
    const q=JSON.parse(raw)
    event.tools=q.tools.map(x=>x.name??x.type)
    event.outputs=q.input.filter(x=>x.type==='function_call_output')
    const i=api.length
    const target=q.tools.find(t=>t.name==='mcp__probe'&&t.type==='namespace')
    const name=target?'sample':'mcp__probe__sample'
    const item=i<=3?{type:'function_call',name,...(target?{namespace:target.name}:{}),arguments:JSON.stringify({step:i}),call_id:'call_'+i,id:'fc_'+i,status:'completed'}:
      {type:'message',id:'msg_4',role:'assistant',status:'completed',content:[{type:'output_text',text:'LOCAL_DONE',annotations:[]}]}
    event.sent=item
    const base={id:'resp_'+i,object:'response',model:q.model,created_at:Math.floor(Date.now()/1000)}
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'})
    let seq=0
    function send(type,extra){
      res.write('event: '+type+'\ndata: '+JSON.stringify({type,sequence_number:seq++,...extra})+'\n\n')
    }
    send('response.created',{response:{...base,status:'in_progress',output:[]}})
    send('response.output_item.added',{output_index:0,item:{...item,status:'in_progress',...(i<=3?{arguments:''}:{content:[]})}})
    send('response.output_item.done',{output_index:0,item})
    send('response.completed',{response:{...base,status:'completed',output:[item],usage:{input_tokens:20,output_tokens:10,total_tokens:30}}})
    res.end()
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const config=`model = "gpt-5.4"
model_provider = "localprobe"
approval_policy = "never"
sandbox_mode = "read-only"
[model_providers.localprobe]
name = "offline"
base_url = "http://127.0.0.1:${server.address().port}/v1"
wire_api = "responses"
requires_openai_auth = false
request_max_retries = 0
stream_max_retries = 0
[mcp_servers.probe]
command = "/bin/node"
args = ["/lab/mcp.mjs", "${payload}"]
tool_timeout_sec = 12
startup_timeout_sec = 10
${sharing==='off'?'[features]\nmcp_connection_sharing = false':''}`
  fs.writeFileSync('/home/lab/.codex/config.toml',config)
  const actualVersion=execFileSync("/bin/codex",["--version"],{encoding:"utf8"}).trim()
  const flag=execFileSync("/bin/codex",["features","list"],{encoding:"utf8"}).split("\n").find(x=>x.startsWith("mcp_connection_sharing "))
  if(actualVersion!=="codex-cli "+version || !flag || (sharing==="off" && !flag.endsWith("false"))) throw Error("treatment mismatch")
  const args=['exec','--skip-git-repo-check','--ephemeral','--json','--sandbox','read-only','Run the local probe.']
  const child=spawn('/bin/codex',args,{stdio:['ignore','pipe','pipe']})
  const stdout=[],stderr=[]
  child.stdout.on('data',b=>stdout.push(b))
  child.stderr.on('data',b=>stderr.push(b))
  let timeout=false
  const timer=setTimeout(()=>{timeout=true;child.kill('SIGKILL')},45000)
  const [code,signal]=await once(child,'close')
  clearTimeout(timer)
  server.closeAllConnections()
  await new Promise(resolve=>server.close(resolve))
  await new Promise(resolve=>setTimeout(resolve,150))
  const files={}
  for(const name of fs.readdirSync('/tmp')) if(name==='trace'||name.startsWith('frames-')) files[name]=pack(fs.readFileSync('/tmp/'+name))
  console.log(JSON.stringify({source:'REAL_CLI_LOCAL_FIXTURES',actualVersion,flag,uuid,trialId,version,sharing,payload:+payload,start,end:Date.now(),config,args,pid:child.pid,code,signal,timeout,api,
    stdout:pack(Buffer.concat(stdout)),stderr:pack(Buffer.concat(stderr)),files}))
}
