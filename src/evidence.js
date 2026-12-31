import {createHash, randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {release} from 'node:os'
import {integer,token,validateCases} from './case-validator.js'

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

// This is the exact synthetic MCP text result encoding. No stream is opened.
export function responseFrame(id, output) {
  if (!(token(id) || integer(id,0)) || typeof output !== 'string' || !output.isWellFormed())
    throw new TypeError('Invalid response')
  const result = {content:[{type:'text',text:output}]}
  return Buffer.from(JSON.stringify({jsonrpc:'2.0',id,result})+'\n','utf8')
}

export function measureResponse(id, output) {
  const frame = responseFrame(id,output)
  return {responsePayloadBytes:Buffer.byteLength(output),
    responseLineBytes:frame.length-1,responseFrameBytes:frame.length,
    responseFrameSha256:sha256(frame),includesLF:true}
}

// Identity of this local replay only. Never import identity from the fixture.
export function replay(caseBytes,fixture) {
  const cases = validateCases(JSON.parse(caseBytes.toString('utf8')))
  const spec = cases.find(c=>c.id===fixture.caseId)
  if (!spec || fixture.source !== 'SYNTHETIC') throw new TypeError('Expected synthetic case')
  const environment = [process.platform,process.arch,release(),process.version]
  const identity = {executionNonce:randomUUID(),caseFileSha256:sha256(caseBytes),
    binarySha256:sha256(readFileSync(process.execPath)),environmentFingerprint:sha256(JSON.stringify(environment))}
  return {spec,run:{...structuredClone(fixture),identity}}
}

// Synthetic model only. Both counts exclude the line delimiter.
export const MAX_MCP_STDIO_LINE_BYTES = 8 * 1024 * 1024
export function wouldExceedLineLimit(lineBytes, pendingLineBytes = 0, maxBytes = MAX_MCP_STDIO_LINE_BYTES) {
  if (![lineBytes,pendingLineBytes,maxBytes].every(n=>integer(n,0)))
    throw new RangeError('Expected non-negative safe byte counts')
  if (pendingLineBytes > maxBytes) throw new RangeError("Pending bytes exceed capacity")
  return lineBytes > maxBytes - pendingLineBytes
}
