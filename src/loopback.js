import {createServer,request} from 'node:http'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'

export async function probeResponses(){
  const host='127.0.0.1'
  const server=createServer((req,res)=>{
    if(req.url!=='/v1/responses'||req.method!=='POST') return res.writeHead(404).end()
    req.resume()
    res.setHeader('content-type','application/json')
    res.end(JSON.stringify({source:'SYNTHETIC',id:randomUUID(),output:[
      {type:'function_call',name:'echo',call_id:randomUUID(),arguments:'{}'}]}))
  })
  server.listen(0,host)
  await once(server,'listening')
  const {address,port}=server.address()
  function probe(){
    return new Promise((resolve,reject)=>{
      const q=request({host,port,method:'POST',path:'/v1/responses',agent:false},res=>{
        let data=''
        res.on('data',chunk=>data+=chunk)
        res.on('end',()=>resolve(JSON.parse(data)))
        res.on('error',reject)
      })
      q.on('error',reject).setTimeout(2000,()=>q.destroy(new Error('timeout')))
      q.end('{}')
    })
  }
  let reply
  try {reply=await probe()} finally {await new Promise(done=>server.close(done))}
  let released=false
  try {await probe()} catch(e){released=e.code==='ECONNREFUSED'}
  return {address,port,released,responded:reply.source==='SYNTHETIC'&&reply.output[0].type==='function_call'}
}
