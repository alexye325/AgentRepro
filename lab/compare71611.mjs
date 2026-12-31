import {batchTui} from './review-tui71611.mjs'
import {batch} from './review71611.mjs'
import fs from 'node:fs'
const version=process.argv[2]??'0.180.0'
if(!['0.174.0','0.180.0'].includes(version))throw Error('version')
const dir=process.argv[3]??'case71611/'+version
const rows=version==="0.180.0"?batchTui(process.argv[3]):batch(dir,version)
console.log(JSON.stringify({version,rows},null,2))
if(rows.some(r=>r.status==='UNVERIFIED'))process.exitCode=1
