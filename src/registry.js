function key({connection,instance,generation=1},id){
  if(!Number.isSafeInteger(generation) || generation<1 || !connection || !instance || !(Number.isSafeInteger(id)||typeof id==='string')) throw Error('bad scope or id')
  return JSON.stringify([connection,instance,generation,id])
}
export class Registry {
  #pending=new Map()
  #used=new Set()
  get size(){return this.#pending.size}
  issue(scope,request,call_id){
    const k=key(scope,request.id)
    if(this.#used.has(k)) throw Error('reused id')
    this.#used.add(k)
    this.#pending.set(k,{method:request.method,call_id})
  }
  take(scope,id){
    const k=key(scope,id)
    const entry=this.#pending.get(k)
    if(!entry) throw Error(this.#used.has(k)?'duplicate response':this.size?'unmatched response':'orphan response')
    if(entry.method!=='tools/call') throw Error('wrong method')
    this.#pending.delete(k)
    return entry.call_id
  }
}
