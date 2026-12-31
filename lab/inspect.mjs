import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
const r=JSON.parse(fs.readFileSync(process.argv[2]))
const unpack=x=>gunzipSync(Buffer.from(x.gz,'base64')).toString()
console.log(r.code,r.timeout,r.api.length,r.api[0]?.tools)
console.log(unpack(r.stderr).slice(-1000))
console.log(unpack(r.stdout).slice(-850))
console.log(r.files.trace&&unpack(r.files.trace).split('\n').filter(x=>x.includes('tools/call')).map(x=>x.slice(0,250)))
console.log(r.api.map(x=>x.outputs.map(o=>JSON.stringify(o).slice(0,160))))
