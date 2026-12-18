// One SQLite-backed Durable Object per immutable media file.
const block=512*1024
export async function mediaRequest(kv,req){
 if(req.method==='PUT'){
  const reader=req.body.getReader()
  let chunk=new Uint8Array(block),used=0,index=0,size=0
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   size+=value.length
   if(size>52428800)return new Response(null,{status:413})
   for(let pos=0;pos<value.length;){
    const len=Math.min(block-used,value.length-pos)
    chunk.set(value.subarray(pos,pos+len),used)
    pos+=len;used+=len
    if(used===block){kv.put('b'+index++,chunk);chunk=new Uint8Array(block);used=0}
   }
  }
  if(used)kv.put('b'+index,chunk.slice(0,used))
  kv.put('size',size)
  return new Response(null,{status:201})
 }
 const size=kv.get('size')
 if(!size)return new Response(null,{status:404})
 const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'')
 let start=0,end=size-1
 const headers={'accept-ranges':'bytes'}
 if(match){
  if(!match[1])start=Math.max(0,size-Number(match[2]))
  else{start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]))}
  if(start>end)return new Response(null,{status:416,headers:{'content-range':'bytes */'+size}})
  headers['content-range']='bytes '+start+'-'+end+'/'+size
 }
 headers['content-length']=String(end-start+1)
 const stream=new ReadableStream({pull(controller){
  const i=Math.floor(start/block)
  const bytes=kv.get('b'+i).subarray(start%block,end+1-i*block)
  controller.enqueue(bytes)
  start+=bytes.length
  if(start>end)controller.close()
 }})
 return new Response(req.method==='HEAD'?null:stream,{status:match?206:200,headers})
}
