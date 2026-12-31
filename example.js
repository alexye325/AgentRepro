import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {report,auditBatch} from './src/report-generator.js'
import {verdict} from './src/verdict-engine.js'

console.log('# Phase 3.1 · SYNTHETIC 集成复核\n')
for(const key of [...'ABCDEFGHIJKLMN', ...Array.from('ABCDEFGHIJKLMN',k=>'audit'+k)]){
  const url=new URL('./cases/synthetic/phase3/'+key+'.json.gz',import.meta.url)
  const {spec,run,status}=JSON.parse(gunzipSync(readFileSync(url)))
  const md=report(spec,[run])
  if(verdict(spec,run).status!==status || auditBatch(spec,[run]).results[0].status!==status ||
    !md.includes('记录 1 · '+status)) throw Error('Inconsistent evidence '+key)
  console.log('## '+key+' · '+status+'\n')
  process.stdout.write(md.replace(/^# /gm,'### ').replace(/^## /gm,'#### '))
}
