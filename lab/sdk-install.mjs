import {readFileSync,mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const lock=JSON.parse(readFileSync('lab/sdk/package-lock.json'))
for(const name of ['@modelcontextprotocol/core','@modelcontextprotocol/server','zod']){
  const {resolved,integrity,version}=lock.packages['node_modules/'+name]
  assert.equal(resolved,'https://registry.npmjs.org/'+name+'/-/'+name.split('/').at(-1)+'-'+version+'.tgz')
  const cache='sdk-case/packages/'+resolved.split('/').at(-1)
  const b=existsSync(cache)?readFileSync(cache):execFileSync('curl',['-q','-fsS','--retry','2','--max-time','50',resolved],{maxBuffer:16*1024*1024})
  const sum='sha512-'+createHash('sha512').update(b).digest('base64')
  assert.equal(sum,integrity)
  if(!existsSync(cache))writeFileSync(cache,b)
  const dir='lab/sdk/node_modules/'+name
  mkdirSync(dir,{recursive:true})
  execFileSync('tar',['-xzf','-','--strip-components=1','--no-same-owner','-C',dir],{input:b})
  console.log(name,version,sum)
}
