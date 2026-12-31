import assert from 'node:assert/strict'
import fs from 'node:fs'
import {unpack} from './review.mjs'
import {sha256} from '../src/evidence.js'
const cities=['Oslo','Paris','Tokyo']
export function review(r,gate){
  const [boundary,check]=gate.trim().split('\n').map(x=>JSON.parse(x))
  assert.equal(boundary.version,r.version)
  assert.deepEqual(Object.keys(boundary.interfaces),['lo'])
  assert.ok(check.egress==='ENETUNREACH'&&check.loopback.responded&&check.loopback.released)
  assert.equal(r.actual,'codex-cli '+r.version)
  assert.ok(['normal','SIGTERM','SIGKILL'].includes(r.mode))
  assert.ok(!r.timeout&&!r.error&&r.code===0&&r.signal===null)
  assert.equal(unpack(r.stdout).toString().trim(),'done')
  unpack(r.stderr)
  const files=Object.fromEntries(Object.entries(r.files).map(([k,v])=>[k,unpack(v).toString().trim().split('\n').map(JSON.parse)]))
  const [tree]=files.tree
  assert.equal(files.tree.length,1)
  assert.equal(tree.cli,r.pid)
  const starts=files['sdk-events'].filter(e=>e.event==='start')
  assert.equal(starts.length,1)
  const [{key,pid}]=starts
  assert.equal(pid,tree.server)
  const calls=files['sdk-in-'+key].filter(m=>m.method==='tools/call')
  const replies=files['sdk-out-'+key]
  const normal=r.mode==='normal'
  assert.equal(r.http.length,4)
  const outputs=[]
  for(const [i,city] of cities.entries()){
    const request=r.http[i]
    const item=request.sse.split('\n').filter(l=>l.startsWith('data: ')).map(l=>JSON.parse(l.slice(6))).find(m=>m.type==='response.output_item.done').item
    assert.equal(item.namespace,'mcp__lab')
    assert.equal(item.name,'weather')
    assert.equal(item.call_id,'call-'+i)
    assert.deepEqual(JSON.parse(item.arguments),{city})
    const matches=JSON.parse(unpack(r.http[i+1].body)).input.filter(x=>x.type==='function_call_output'&&x.call_id===item.call_id)
    assert.equal(matches.length,1)
    const out=matches[0].output
    outputs.push(typeof out==='string'?out:out.at(-1).text)
    if(i<2||normal){
      const m=calls[i]
      assert.ok(Number.isSafeInteger(m.id)&&m.params.name==='weather'&&m.params._meta.callId===item.call_id)
      assert.equal(m.params.arguments.city,city)
      const found=replies.filter(x=>x.id===m.id)
      assert.equal(found.length,1)
      assert.equal(found[0].result.content[0].text,city+': 21C')
      assert.equal(outputs[i],city+': 21C')
    }
  }
  assert.equal(new Set(calls.map(c=>c.id)).size,calls.length)
  const at=l=>r.samples.filter(s=>s.label===l)
  const first=at('initial')[0]
  for(const s of r.samples)for(const k of ['wrapper','server','cli']){
    const p=s[k]
    if(!p)continue
    const fields=p.stat.slice(p.stat.lastIndexOf(')')+2).split(' ')
    assert.equal(p.pid,tree[k])
    assert.ok(p.stat.startsWith(p.pid+' (')&&p.state===fields[0]&&p.ppid===+fields[1]&&p.start===fields[19]&&p.start===first[k].start)
  }
  assert.equal(first.wrapper.ppid,r.pid)
  assert.equal(first.server.ppid,tree.wrapper)
  const pipes=first.server.fd.slice(0,2)
  assert.ok(pipes.length===2&&pipes.every(p=>/^pipe:\[\d+\]$/.test(p)))
  assert.deepEqual(first.wrapper.fd.slice(0,2),pipes)
  const cleanup=at('cleanup')
  const clean=cleanup.length===3&&cleanup.at(-1).time>=r.exit+900&&
    !cleanup.at(-1).server&&!cleanup.at(-1).wrapper&&r.remaining.join()==='1'
  const row={id:r.id,version:r.version,uuid:r.uuid,outputs,clean,pipes,tree,cleanup:cleanup.map(s=>[s.time-r.exit,s.wrapper?.state??null,s.server?.state??null])}
  if(normal){
    assert.equal(r.signals.length,0)
    assert.equal(calls.length,3)
    return {...row,status:clean?'NORMAL_CLEAN':'CLEANUP_UNCONFIRMED'}
  }
  const [w,g]=r.signals
  assert.equal(r.signals.length,2)
  assert.ok(w.target==='wrapper'&&w.pid===tree.wrapper&&w.signal===r.mode&&w.time>=r.http[1].time&&w.time<=r.http[1].sent)
  assert.ok(g.target==='server'&&g.pid===pid&&g.signal==='SIGKILL'&&g.time>=r.http[2].time&&g.time<=r.http[2].sent)
  const samples=[...at('after-wrapper'),...at('second-returned')]
  assert.equal(samples.length,4)
  const zombie=samples.every(s=>s.wrapper?.state==='Z'&&s.wrapper.ppid===r.pid&&
    +s.wrapper.stat.trim().split(' ').at(-1)===(r.mode==='SIGTERM'?15:9))
  const orphan=samples.every(s=>s.server?.ppid===1&&s.server.state!=='Z'&&s.cli&&s.time>=w.time&&s.time<=g.time&&
    pipes.every((p,i)=>s.server.fd[i]===p))
  const after=at('after-server')[0]
  const gone=after.time>=g.time&&after.time<=r.http[2].sent&&(!after.server||after.server.state==='Z')
  const closed=calls.length===2&&outputs[2].includes('lab/weather')&&outputs[2].includes('Transport closed')
  return {...row,zombie,orphan,gone,closed,status:zombie&&orphan&&gone&&closed&&clean?'CHAIN_OBSERVED':'INCONCLUSIVE'}
}
export function batch(dir,version){
  const rows=[],seen=new Set()
  for(const mode of ['SIGTERM','SIGKILL','normal'])for(let i=1;i<=3;i++){
    const id=mode+'-'+i,base=dir+'/'+id
    try{
      const raw=fs.readFileSync(base+'.json')
      const r=JSON.parse(raw)
      assert.ok(r.version===version&&r.mode===mode&&r.id===id&&r.uuid&&!seen.has(r.uuid))
      seen.add(r.uuid)
      rows.push({...review(r,fs.readFileSync(base+'.gate','utf8')),sha256:sha256(raw)})
    }catch(e){rows.push({id,status:'UNVERIFIED',reason:e.message})}
  }
  return rows
}
