import {createHash} from 'node:crypto'
import {validateToolResult,duplicateKey} from './mcp-tool-result-validator.js'
import {MAX_MCP_STDIO_LINE_BYTES as MAX, wouldExceedLineLimit} from './evidence.js'

// SYNTHETIC. Pull one message at a time from a synchronous Buffer iterable.
// A yielded chunk belongs to this reader until the next chunk is requested.
export class BoundedStdioReader {
  #input
  #chunk = Buffer.alloc(0)
  #offset = 0
  #pending = Buffer.alloc(0)
  #size = 0
  #state = 'open'
  #decoder = new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
  #observe

  constructor(chunks, observe = ()=>{}) {
    if (typeof observe !== 'function') throw new TypeError('Expected observer')
    this.#input = chunks[Symbol.iterator]()
    this.#observe = observe
  }
  get pendingLineBytes() { return this.#size }
  get state() { return this.#state }

  #stop(reason, alreadyDone = false) {
    this.#state = reason
    this.#pending = this.#chunk = Buffer.alloc(0)
    this.#size = this.#offset = 0
    const input = this.#input
    this.#input = null
    if (!alreadyDone) input.return?.()
  }

  #append(count) {
    const end = this.#size + count
    if (end > this.#pending.length) {
      const capacity = Math.min(MAX, Math.max(end,256,this.#pending.length*2))
      const next = Buffer.allocUnsafe(capacity)
      this.#pending.copy(next,0,0,this.#size)
      this.#pending = next
    }
    this.#chunk.copy(this.#pending,this.#size,this.#offset,this.#offset+count)
    this.#size = end
  }

  #decode(metrics, options) {
    const bytes = this.#pending.subarray(0,this.#size)
    this.#pending = Buffer.alloc(0)
    this.#size = 0
    const line = bytes.at(-1) === 13 ? bytes.subarray(0,-1) : bytes
    let message, kind
    try {
      const text = this.#decoder.decode(line)
      if (/^[ \t\r]*$/.test(text)) kind = 'empty'
      else {
        message = JSON.parse(text)
        if (duplicateKey(text)) { message = null; kind = 'duplicate-key' }
        kind ??= message !== null && typeof message === 'object' && !Array.isArray(message)
          ? 'message' : 'invalid'
      }
    } catch (err) {
      if (!(err instanceof SyntaxError || err instanceof TypeError)) throw err
      kind = 'invalid'
    }
    this.#observe({...metrics,kind,decodeBytes:line.length})
    if (options) {
      const hash=createHash('sha256').update(bytes)
      if (!metrics.eof) hash.update('\n')
      const classification=kind==='message' ? validateToolResult(message,options)
        : {status:'INVALID',reason:kind}
      const envelope = message && typeof message==='object' && !Array.isArray(message)
      const response = Boolean(envelope && !Object.hasOwn(message,'method') && (Object.hasOwn(message,'result') || Object.hasOwn(message,'error')))
      return {...classification,response,...(envelope && Object.hasOwn(message,'id') ? {id:message.id}:{}),responseLineBytes:bytes.length,
        responseFrameBytes:metrics.frameBytes,responseFrameSha256:hash.digest('hex'),
        includesLF:!metrics.eof}
    }
    return kind === 'message' ? message : null
  }

  receiveMessage() { return this.#read(null) }

  // Return one classified line, including rejected lines, so evidence is never skipped.
  receiveToolResult(options = {}) {
    if (!options || typeof options !== 'object') throw new TypeError('Expected options')
    return this.#read(options)
  }

  #read(options) {
    while (this.#state === 'open') {
      if (this.#offset === this.#chunk.length) {
        let part
        try {
          part = this.#input.next()
        } catch {
          // A failed fill is not EOF. Do not decode or discard pending data.
          this.#observe({kind:'read-error',pendingLineBytes:this.#size,consumed:0})
          return null
        }
        if (part === NEED_INPUT) return null
        const {value,done} = part
        if (done || (Buffer.isBuffer(value) && value.length===0)) {
          const n = this.#size
          try {
            return n ? this.#decode({chunkBytes:0,pendingLineBytes:n,contentLen:0,
              lineBytes:n,frameBytes:null,consumed:0,eof:true},options) : null
          } finally { this.#stop('eof', done) }
        }
        if (!Buffer.isBuffer(value)) {
          this.#stop('invalid-input')
          throw new TypeError('Expected Buffer')
        }
        this.#chunk = value
        this.#offset = 0
      }
      const lf = this.#chunk.indexOf(10,this.#offset)
      const count = (lf < 0 ? this.#chunk.length : lf) - this.#offset
      const total = this.#size + count
      const metrics = {chunkBytes:this.#chunk.length,pendingLineBytes:this.#size,
        contentLen:count,lineBytes:total,frameBytes:lf<0 ? null : total+1,consumed:0}
      if (wouldExceedLineLimit(count,this.#size,MAX)) {
        this.#stop('limit')
        this.#observe({...metrics,kind:'limit'})
        return null
      }
      this.#append(count)
      metrics.consumed = count + Number(lf>=0)
      this.#offset += metrics.consumed
      if (lf < 0) {
        this.#observe({...metrics,kind:'pending'})
        continue
      }
      const message = this.#decode(metrics,options)
      if (message !== null) return message
    }
    return null
  }
}

export const NEED_INPUT = Symbol('await input')
