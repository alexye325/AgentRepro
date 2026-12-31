import probes from './preflight-output.json' with {type:'json'}
import boundaries from './boundary-capture.json' with {type:'json'}
import {verify} from './src/verify.js'
for(const item of [...probes.samples,...boundaries]){
  if(!/^synthetic-evidence\/[a-f0-9-]{36}$/.test(item.dir)) throw Error('unexpected directory')
  console.log(JSON.stringify({directory:item.dir,...verify(item.dir,item.digest)}))
}
