import fs from 'node:fs'
import os from 'node:os'
import net from 'node:net'
import assert from 'node:assert/strict'
import {once} from 'node:events'
const [hostNet,hostPid,version,action,...args]=process.argv.slice(2)
const read=p=>fs.readFileSync(p,'utf8')
const boundary={version,net:fs.readlinkSync('/proc/self/ns/net'),pid:fs.readlinkSync('/proc/self/ns/pid'),
  interfaces:os.networkInterfaces(),routes:read('/proc/net/route'),root:fs.readdirSync('/'),
  keys:Object.keys(process.env),caps:read('/proc/self/status').match(/^(?:CapEff|CapBnd|NoNewPrivs):.*$/gm)}
console.error(JSON.stringify(boundary))
assert.notEqual(boundary.net,hostNet)
assert.notEqual(boundary.pid,hostPid)
assert.deepEqual(Object.keys(boundary.interfaces),['lo'])
assert.ok(boundary.interfaces.lo.every(x=>x.internal))
assert.equal(boundary.routes.trim().split('\n').length,1)
assert.ok(boundary.caps.every(x=>/^(Cap(Eff|Bnd):\s+0+|NoNewPrivs:\s+1)$/.test(x)))
assert.deepEqual(boundary.keys.sort(),['CODEX_HOME','HOME','PATH','PWD','TMPDIR'])
assert.equal(process.env.PWD,'/work')
for(const path of ['/workspace','/opt','/run','/home/agent','/root','/sys','/var']) assert.ok(!fs.existsSync(path))
if(action==='tui71611'){assert.deepEqual(fs.readdirSync('/etc'),['passwd']);assert.equal(read('/etc/passwd'),read('/lab/tmux-passwd'))}else assert.ok(!fs.existsSync('/etc'))
for(const path of ['/','/lab','/src','/bin']) assert.throws(()=>fs.accessSync(path,fs.constants.W_OK))
const sock=net.connect(443,'192.0.2.1')
const [err]=await once(sock,'error')
assert.equal(err.code,'ENETUNREACH')
const {probeResponses}=await import('/src/loopback.js')
const check=await probeResponses()
assert.ok(check.responded&&check.released&&check.address==='127.0.0.1')
console.error(JSON.stringify({egress:err.code,loopback:check}))
if(version!=='probe'){
  if(action==='tui71611') await (await import('./tui71611.mjs')).trial(version,...args)
  else if(action==='71611') await (await import('./trial71611.mjs')).trial(version,...args)
  else if(action==='sdk') await (await import('./sdk-trial.mjs')).trial(version,...args)
  else if(action==='identify'){
    const {execFileSync}=await import('node:child_process')
    if(version==='0.180.0') {
      const flags=['--disable','daemon_auto_start','--no-alt-screen']
      const get=args=>execFileSync('/bin/codex',args,{timeout:10000,encoding:'utf8'})
      const actual=get(['--version']).trim()
      assert.equal(actual,'codex-cli 0.180.0')
      const feature=args=>get([...args,'features','list']).split('\n').find(l=>l.startsWith('daemon_auto_start '))
      console.log(JSON.stringify({actual,flags,default:feature([]),disabled:feature(flags)}))
      process.stdout.write(get(['--help']))
      process.exitCode=0
    } else
    for(const a of [['--version'],['features','list'],['exec','--help']])
      process.stdout.write(execFileSync('/bin/codex',a,{timeout:10000}))
  } else await (await import('./trial.mjs')).trial(version,action,...args)
}
