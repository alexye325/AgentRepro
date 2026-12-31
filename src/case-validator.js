export const token = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x)
export const integer = (x, min, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(x) && x >= min && x <= max

export function exact(obj, keys) {
  return obj !== null && typeof obj === 'object' && !Array.isArray(obj)
    && Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj, k))
}

export function validateCases(list) {
  if (!Array.isArray(list) || !list.length) throw new TypeError('Expected nonempty case array')
  const seen = new Set()
  for (const c of list) {
    if (!exact(c, [...(c?.integration===true?['integration']:[]),'steps','schema','id','version','fixture',...(c?.schema === 3 ? ['requestPayloadBytes','responsePayloadBytes'] : ['payloadBytes']),'repeat','timeoutMs']))
      throw new TypeError('Unexpected or missing case fields')
    if (![2,3].includes(c.schema)) throw new TypeError('Unsupported schema')
    if (!token(c.id) || seen.has(c.id)) throw new TypeError('Invalid or duplicate case id')
    seen.add(c.id)
    if (!Array.isArray(c.steps) || !integer(c.steps.length,1,10) || Array.from(c.steps).some(t => t !== 'echo')) throw new TypeError('Invalid steps')
    if (c.version !== 'synthetic-v1' || c.fixture !== 'echo')
      throw new TypeError('Unsupported version or fixture')
    const sizes = c.schema === 3 ? [c.requestPayloadBytes,c.responsePayloadBytes] : [c.payloadBytes]
    if (sizes.some(n=>!integer(n,1,16*1024*1024)) || !integer(c.repeat, 1, 10)
      || !integer(c.timeoutMs, 100, 60000)) throw new TypeError('Case value out of range')
  }
  return list
}
