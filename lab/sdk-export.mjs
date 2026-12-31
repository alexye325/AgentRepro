import fs from 'node:fs'
import {unpack} from './review.mjs'
import assert from 'node:assert/strict'
const [source,dir]=process.argv.slice(2)
const r=JSON.parse(fs.readFileSync(source))
assert.equal(r.source,'REAL_CLI_LOCAL_SDK')
fs.mkdirSync(dir,{mode:0o700})
function save(name,bytes){
  assert.match(name,/^[a-z0-9-]+$/)
  fs.writeFileSync(dir+'/'+name,bytes,{flag:'wx',mode:0o600})
}
for(const [name,p] of Object.entries({...r.files,stdout:r.stdout,stderr:r.stderr}))save(name,unpack(p))
r.http.forEach((h,i)=>{
  save('request-'+i,unpack(h.body))
  save('sse-'+i,h.sse)
})
