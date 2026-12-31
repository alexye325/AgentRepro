import {BoundedStdioReader,NEED_INPUT} from './bounded-stdio-reader.js'

export async function* readTools(stream,observe=()=>{},capture=()=>{}) {
  let part=NEED_INPUT
  const feed={
    [Symbol.iterator](){return this},
    next(){const current=part;part=NEED_INPUT;return current}
  }
  const reader=new BoundedStdioReader(feed,observe)
  function* drain(){
    while(reader.state==='open'){
      const v=reader.receiveToolResult({expectedToolResult:false})
      if(!v) break
      yield v
    }
    if(reader.state==='limit') throw Object.assign(new Error('LINE_LIMIT'),{code:'LINE_LIMIT'})
  }
  for await (const value of stream){
    capture(value)
    part={value,done:false}
    yield* drain()
    if(reader.state==='eof') return
  }
  part={done:true}
  yield* drain()
}
