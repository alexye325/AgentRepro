import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
process.env.LANG="C.UTF-8";process.env.SHELL="/bin/sh";process.env.TERM="xterm-256color"
const read=p=>fs.readFileSync(p,'utf8')
const run=(bin,...args)=>execFileSync(bin,args,{encoding:'utf8',timeout:4000,stdio:['ignore','pipe','pipe']})
const tm=(...args)=>run('/bin/tmux','-f','/dev/null',...args)
export async function trial(version,mode,id){
  assert.equal(version,'0.180.0')
  assert.ok(['SIGTERM','SIGKILL','normal'].includes(mode))
  const r={id,uuid:randomUUID(),version,mode,actual:run('/bin/codex','--version').trim(),tmux:tm('-V'),http:[],screens:[],samples:[],signals:[],start:Date.now()}
  assert.equal(r.actual,'codex-cli 0.180.0')
  const api=createServer(async(req,res)=>{
    const parts=[]
    for await(const b of req)parts.push(b)
    const body=Buffer.concat(parts).toString()
    const h={at:Date.now(),path:req.url,body}
    r.http.push(h)
    if(!req.url.endsWith('/responses')){res.writeHead(404);res.end();return}
    const input=JSON.parse(body).input
    const n=r.http.filter(x=>x.path.endsWith('/responses')).length
    const out=input.filter(x=>x.type==='function_call_output').at(-1)?.output
    const text=typeof out==='string'?out:out?.at(-1)?.text
    const last=input.at(-1)
    h.kind=last.type==='function_call_output'?'output':last.role==='user'&&last.content[0].text==='call fake whoami'?'prompt':'title'
    const item=h.kind==='prompt'?{type:'function_call',call_id:'call-'+n,namespace:'mcp__fake',name:'whoami',arguments:'{}'}:
      {type:'message',role:'assistant',id:'msg'+n,content:[{type:'output_text',text:h.kind==='title'?'Whoami':text||'missing'}]}
    const usage={input_tokens:0,input_tokens_details:null,output_tokens:0,output_tokens_details:null,total_tokens:0}
    h.item=item
    h.sse=[{type:'response.created',response:{id:'r'+n}},{type:'response.output_item.done',item},
      {type:'response.completed',response:{id:'r'+n,usage}}].map(e=>'event: '+e.type+'\ndata: '+JSON.stringify(e)+'\n\n').join('')
    res.writeHead(200,{'content-type':'text/event-stream'})
    res.end(h.sse)
  })
  api.listen(4731,'127.0.0.1')
  await once(api,'listening')
  fs.copyFileSync('/path/to/config.toml','/home/lab/.codex/config.toml')
  const args=['codex','--disable','daemon_auto_start','--no-alt-screen','-c','model="scripted"','-c','model_provider="scripted"','-c','model_providers.scripted={name="scripted",base_url="http://127.0.0.1:4731/v1",wire_api="responses"}']
  r.args=args
  const screen=()=>{const text=tm('capture-pane','-p','-S','-150');r.screens.push({at:Date.now(),text});return text}
  const keys=(...a)=>tm('send-keys',...a)
  try{
    tm('new-session','-d','-s','lab','-x','140','-y','44',...args)
    r.pid=+tm('display-message','-p','#{pane_pid}')
    async function wait(fn,ms=6000){
      const start=Date.now()
      while(!fn()){
        if(Date.now()-start>ms)throw Error('timeout '+String(fn))
        await sleep(100)
      }
    }
    const fake=()=>fs.existsSync('/tmp/fake.log')?read('/tmp/fake.log'):''
    await wait(()=>fake().includes('tools/list'))
    await sleep(700)
    screen()
    const {pid:child,ppid:wrapper}=JSON.parse(fake().split('\n')[0])
    function proc(pid){
      const path='/proc/'+pid
      if(!fs.existsSync(path))return null
      const stat=read(path+'/stat')
      const a=stat.slice(stat.lastIndexOf(')')+2).split(' ')
      const fd={}
      for(const f of a[0]==='Z'?[]:fs.readdirSync(path+'/fd')){
        try{const dest=fs.readlinkSync(path+'/fd/'+f);if(dest.startsWith('pipe:')||+f<=2)fd[f]=dest}catch{}
      }
      return {pid,state:a[0],ppid:+a[1],pgid:+a[2],start:a[19],stat,fd,cmd:read(path+'/cmdline').split('\0')}
    }
    function snap(label){
      const sample={label,time:Date.now(),cli:proc(r.pid),wrapper:proc(wrapper),child:proc(child)}
      r.samples.push(sample)
      return sample
    }
    const init=snap('initial')
    assert.equal(init.wrapper.ppid,r.pid)
    assert.ok(init.wrapper.cmd.includes('/path/to/npmwrap.sh')&&init.child.cmd.includes('/path/to/fake_mcp.py'))
    function send(target,signal){
      const p=snap('before-'+target)[target]
      assert.ok(p.pid>1&&p.pid!==process.pid&&p.pid!==r.pid&&p.start===init[target].start)
      assert.equal(p.ppid,target==='wrapper'?r.pid:1)
      process.kill(p.pid,signal)
      r.signals.push({target,signal,pid:p.pid,at:Date.now()})
    }
    async function prompt(i){
      keys('call fake whoami');await sleep(320);keys('Enter')
      await wait(()=>r.http.filter(h=>h.kind==='output').length>=i)
      await sleep(450)
      screen();snap('turn-'+i)
    }
    await prompt(1)
    if(mode!=='normal'){
      send('wrapper',mode)
      for(const ms of [40,260,700]){await sleep(ms);snap('after-wrapper')}
    }
    await prompt(2)
    if(mode!=='normal'){
      send('child','SIGKILL')
      await sleep(400);snap('after-child')
      await prompt(3);await prompt(4)
    }
    r.quit=Date.now()
    keys('/quit');await sleep(350);keys('Enter')
    await wait(()=>!fs.existsSync('/proc/'+r.pid),8000)
    for(const ms of [0,300,900]){await sleep(ms);snap('cleanup')}
  }catch(e){r.error=e.stack+' '+e.stderr;try{screen()}catch{}}
  finally{
    try{r.fake=read('/tmp/fake.log')}catch{}
    try{tm('kill-server')}catch{}
    api.closeAllConnections();api.close()
    console.log(JSON.stringify(r))
  }
}