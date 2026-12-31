import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sha256} from '../src/evidence.js'
import {recorded} from './tui-preflight.mjs'
export function reviewTui(r,gate){
  const [b,p]=gate.trim().split('\n').map(JSON.parse)
  assert.equal(b.version,'0.180.0')
  assert.deepEqual(Object.keys(b.interfaces),['lo'])
  assert.ok(p.egress==='ENETUNREACH'&&p.loopback.released&&p.loopback.responded)
  assert.equal(r.version,b.version)
  assert.equal(r.actual,'codex-cli 0.180.0')
  assert.equal(r.tmux.trim(),'tmux 3.5a')
  assert.ok(!r.error&&r.uuid&&['SIGKILL','SIGTERM','normal'].includes(r.mode))
  const normal=r.mode==='normal',n=normal?2:4
  const at=label=>r.samples.filter(s=>s.label===label)
  const first=at('initial')[0],w=first.wrapper.pid,c=first.child.pid
  assert.deepEqual(first.cli.cmd,[...r.args,''])
  assert.deepEqual(r.args.slice(0,4),['codex','--disable','daemon_auto_start','--no-alt-screen'])
  assert.ok(r.args.at(-1).includes('http://127.0.0.1:4731/v1'))
  assert.match(first.cli.fd[0],/^\/dev\/pts\/\d+$/)
  assert.equal(first.cli.pid,r.pid)
  assert.equal(first.wrapper.ppid,r.pid)
  assert.equal(first.child.ppid,w)
  assert.ok(first.wrapper.cmd.includes('/path/to/npmwrap.sh')&&first.child.cmd.includes('/path/to/fake_mcp.py'))
  const pipes=[first.child.fd[0],first.child.fd[1]]
  assert.ok(pipes[0]!==pipes[1]&&pipes.every(x=>/^pipe:\[\d+\]$/.test(x)))
  function linked(s){
    return pipes.every((x,i)=>s.child.fd[i]===x&&Object.values(s.cli.fd).includes(x))
  }
  assert.ok(linked(first)&&pipes.every((x,i)=>first.wrapper.fd[i]===x))
  for(const s of r.samples)for(const k of ['cli','wrapper','child']){
    const a=s[k]
    if(!a)continue
    const fields=a.stat.slice(a.stat.lastIndexOf(')')+2).split(' ')
    assert.ok(a.pid===first[k].pid&&a.stat.startsWith(a.pid+' (')&&a.start===first[k].start&&a.start===fields[19]&&a.state===fields[0]&&a.ppid===+fields[1])
  }
  const fake=r.fake.trim().split('\n').map(JSON.parse)
  assert.equal(fake.filter(e=>e.ev==='start').length,1)
  assert.ok(fake.every(e=>e.pid===c))
  const calls=fake.filter(e=>e.method==='tools/call')
  assert.equal(calls.length,2)
  assert.ok(calls[0].id!==calls[1].id&&calls[0].ppid===w&&calls[1].ppid===(normal?w:1))
  const turns=r.http.filter(h=>h.kind!=='title')
  assert.equal(turns.length,n*2)
  const outputs=[],ids=new Set()
  for(let i=0;i<n;i++){
    const [ask,reply]=turns.slice(i*2,i*2+2)
    assert.ok(ask.kind==='prompt'&&reply.kind==='output')
    assert.equal(JSON.parse(ask.body).input.at(-1).content[0].text,'call fake whoami')
    const f=ask.item
    assert.ok(f.type==='function_call'&&f.namespace==='mcp__fake'&&f.name==='whoami'&&f.call_id&&!ids.has(f.call_id))
    ids.add(f.call_id)
    const out=JSON.parse(reply.body).input.at(-1)
    assert.ok(out.type==='function_call_output'&&out.call_id===f.call_id)
    const text=out.output.at(-1).text
    assert.equal(text,reply.item.content[0].text)
    if(i<2)assert.equal(text,'pid='+c+' ppid='+calls[i].ppid)
    else assert.ok(text.includes('fake/whoami')&&text.includes('Transport closed'))
    outputs.push(text)
    assert.ok(ask.at<=reply.at&&reply.at<=at('turn-'+(i+1))[0].time)
  }
  assert.ok(r.screens.at(-1).text.includes('pid='+c+' ppid='+calls[1].ppid))
  const cleanup=at('cleanup')
  assert.ok(cleanup.length===3&&cleanup.every(s=>s.time>=r.quit&&!s.cli&&!s.wrapper&&!s.child))
  const row={id:r.id,uuid:r.uuid,cli:r.pid,wrapper:w,child:c,pipes,outputs,eof:fake.some(e=>e.ev==='eof_exit'),clean:true}
  if(normal){
    assert.equal(r.signals.length,0)
    assert.ok(linked(at('turn-2')[0]))
    return {...row,status:'NORMAL_CLEAN'}
  }
  const [a,z]=r.signals
  assert.equal(r.signals.length,2)
  assert.ok(a.pid===w&&a.signal===r.mode&&a.target==='wrapper'&&a.at>=turns[1].at&&a.at<=turns[2].at)
  assert.ok(z.pid===c&&z.signal==='SIGKILL'&&z.target==='child'&&z.at>=turns[3].at&&z.at<=turns[4].at)
  const observations=[...at('after-wrapper'),...at('turn-2'),...at('before-child')]
  assert.equal(observations.length,5)
  for(const s of observations){
    assert.ok(s.time>=a.at&&s.time<=z.at&&s.wrapper.state==='Z'&&s.wrapper.ppid===r.pid&&s.child.ppid===1&&s.child.state!=='Z'&&linked(s))
    assert.equal(+s.wrapper.stat.trim().split(' ').at(-1),r.mode==='SIGKILL'?9:15)
  }
  const after=at('after-child')[0]
  assert.ok(after.time>=z.at&&after.time<=turns[4].at&&!after.child)
  assert.ok(!at('turn-4')[0].child&&r.screens.at(-1).text.match(/Transport closed/g)?.length>=2)
  return {...row,status:'CHAIN_OBSERVED',lastZms:observations.at(-1).time-a.at,afterMs:after.time-z.at,
    wrapperAfter:after.wrapper?.state??'absent',pipesAfter:pipes.filter(x=>Object.values(after.cli.fd).includes(x))}
}
export function batchTui(dir='case71611/tui/runs'){
  recorded()
  const seen=new Set(),rows=[]
  for(const mode of ['SIGKILL','SIGTERM','normal'])for(let i=1;i<=3;i++){
    const id=mode+'-'+i,base=dir+'/'+id
    try{
      const raw=readFileSync(base+'.json'),gate=readFileSync(base+'.gate','utf8')
      const r=JSON.parse(raw)
      assert.ok(r.id===id&&r.mode===mode&&!seen.has(r.uuid))
      const row=reviewTui(r,gate)
      seen.add(r.uuid)
      rows.push({...row,sha256:sha256(raw),gateSha256:sha256(gate)})
    }catch(e){rows.push({id,status:'UNVERIFIED',reason:e.message})}
  }
  return rows
}
