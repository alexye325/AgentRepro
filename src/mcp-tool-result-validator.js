// Parsed JSON only. See SOURCE-MAPPING.md for protocol and subset boundaries.
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const has = Object.hasOwn
const invalid = reason => ({status:'INVALID',reason})
const outside = reason => ({status:'OUT_OF_SCOPE',reason})

export function validateToolResult(m,{expectedToolResult=false}={}) {
  if (!record(m) || m.jsonrpc !== '2.0') return invalid('envelope')
  const result=has(m,'result'), error=has(m,'error'), id=has(m,'id')
  if (id && !(typeof m.id==='string' || Number.isInteger(m.id) || (error && m.id===null)))
    return invalid('id')
  if (has(m,'method')) {
    if (result || error || typeof m.method!=='string' ||
        (has(m,'params') && !record(m.params) && !Array.isArray(m.params))) return invalid('method')
    return outside(id?'request':'notification')
  }
  if (!id || result===error || has(m,'params')) return invalid('response')
  if (error) {
    const e=m.error
    return record(e) && Number.isInteger(e.code) && typeof e.message==='string'
      ? outside('rpc-error') : invalid('rpc-error')
  }
  if (typeof m.id==='number' && !Number.isSafeInteger(m.id)) return outside('id-precision')
  const r=m.result
  if (!record(r)) return expectedToolResult ? invalid('result') : outside('other-result')
  if (!has(r,'content')) {
    return expectedToolResult || has(r,'isError') || has(r,'structuredContent')
      ? invalid('missing-content') : outside('other-result')
  }
  if (!Array.isArray(r.content)) return invalid('content')
  if (has(r,'isError') && typeof r.isError!=='boolean') return invalid('isError')
  for (const k of ['_meta','structuredContent'])
    if (has(r,k) && !record(r[k])) return invalid(k)
  const texts=[]
  let unsupported=false
  for (const block of r.content) {
    if (!record(block) || typeof block.type!=='string') return invalid('block')
    if (has(block,'annotations') && !annotations(block.annotations)) return invalid('annotations')
    if (has(block,'_meta') && !record(block._meta)) return invalid('_meta')
    if (!nonText(block)) return invalid('non-text-structure')
    if (block.type!=='text') { unsupported=true; continue }
    if (typeof block.text!=='string' || !block.text.isWellFormed()) return invalid('text')
    texts.push(block.text)
  }
  if (unsupported) return outside('non-text')
  return {status:'ACCEPTED_SUBSET',id:m.id,texts,isError:r.isError ?? false}
}

// Run only after JSON syntax validation. Decode escaped key spellings before comparison.
export function duplicateKey(json) {
  const stack=[]
  for(let i=0;i<json.length;i++){
    if(json[i]==='{') stack.push(new Set())
    else if(json[i]==='}') stack.pop()
    else if(json[i]==='"'){
      const start=i++
      while(json[i]!=='"'){
        if(i>=json.length) throw new SyntaxError('Unterminated string')
        if(json[i]==='\\') i++
        i++
      }
      let j=i+1
      while(j<json.length && /\s/.test(json[j])) j++
      if(json[j]===':'){
        const k=JSON.parse(json.slice(start,i+1))
        if(stack.at(-1).has(k)) return true
        stack.at(-1).add(k)
      }
    }
  }
  return false
}

function annotations(a){
  return record(a) && (!has(a,'audience') || (Array.isArray(a.audience) &&
    a.audience.every(x=>x==='user'||x==='assistant'))) &&
    (!has(a,'priority') || (typeof a.priority==='number' && a.priority>=0 && a.priority<=1)) &&
    (!has(a,'lastModified') || typeof a.lastModified==='string')
}
function nonText(b){
  const str=x=>typeof x==='string'
  switch(b.type){
    case 'image': case 'audio': return str(b.data) && str(b.mimeType)
    case 'resource_link': return str(b.uri) && str(b.name)
    case 'resource': {
      const r=b.resource
      return record(r) && str(r.uri) && (has(r,'text')!==has(r,'blob')) &&
        str(has(r,'text')?r.text:r.blob) && (!has(r,'mimeType')||str(r.mimeType))
    }
    default: return true // unknown extensions remain outside
  }
}
