import {gzipSync} from 'node:zlib'
import {sha256} from '../src/evidence.js'

// Keep the on-disk evidence format identical for all stdio collectors.
export function pack(bytes){
  return {size:bytes.length,sha256:sha256(bytes),gz:gzipSync(bytes).toString('base64')}
}
