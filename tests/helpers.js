import cases from '../cases/synthetic/cases.json' with {type:'json'}
import run from '../cases/synthetic/run.json' with {type:'json'}
export const spec = cases[0]
export function sample(edit = () => {}) {
  const copy = structuredClone(run)
  const lifecycle=copy.events.filter(e=>e.type.startsWith('connection_'))
  copy.events=copy.events.filter(e=>!lifecycle.includes(e))
  edit(copy.events,copy)
  copy.instances = copy.instances.filter(x=>copy.events.some(e=>e?.type==='call' && e.instance===x.instance))
  if (copy.instances.length===2) copy.events.splice(6,0,...lifecycle.slice(1))
  if (copy.instances.length) copy.events.splice(2,0,lifecycle[0])
  return copy
}
export function same(e) {
  for (const i of [6,7]) Object.assign(e[i],{instance:'socket1',generation:1,id:8})
}
export function success(e) { delete e[3].errorSource; e[3].result = 'ok'; e[3].output=e[2].payload }
