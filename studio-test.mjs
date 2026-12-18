import assert from 'node:assert/strict'
import {studio,initial,saveVersion,validate,draw} from './src/studio.mjs'
import {admin} from './src/generated.mjs'
new Function(admin.split('<script>')[1].split('</script>')[0])
let v=structuredClone(initial)
const data={readStudio:()=>v,live:()=>v.live,messages:()=>[],writeStudio(...args){
 const result=saveVersion(v,...args)
 if(result)v=result
 return result
}}
const store=new Map()
const env={ADMIN_PASSWORD:crypto.randomUUID(),INBOX:{getByName:()=>data},MEDIA:{
 async put(k,b){store.set(k,await new Response(b).text())},get(k){const body=store.get(k);return body?{body,size:body.length}:null}
}}
const base='https://example.org'
async function send(path,status,{auth=true,body,origin=base,type='application/json'}={}){
 const headers={origin,'x-studio':'1','content-type':type}
 if(body)headers['content-length']=String(Buffer.byteLength(body))
 if(auth)headers.authorization='Basic '+btoa('slade:'+env.ADMIN_PASSWORD)
 const response=await studio(new Request(base+path,{headers,method:body?'POST':'GET',body}),env)
 const text=await response.text()
 assert.equal(response.status,status,path+' '+text.slice(0,80));return text
}
for(const path of ['/admin','/admin/state','/admin/inbox','/admin/preview/work','/admin/upload'])await send(path,401,{auth:false})
await send('/admin',200)
await send('/admin/save',403,{origin:'https://other.example',body:'{}'})
await send('/admin/upload',415,{type:'text/html',body:'invalid'})
const {src}=JSON.parse(await send('/admin/upload',200,{body:'data',type:'image/png'}))
await send(src,404,{auth:false})
await send('/admin'+src,200)
const state=structuredClone(initial.draft)
validate(state)
state.settings.intro='New <script> test'
state.library=[{src,name:'frame.png'}]
state.projects.unshift({id:'new',title:'New film',image:src,category:'animation'})
const push=(revision,publish,status)=>send('/admin/save',status,{body:JSON.stringify({revision,publish,state})})
await push(0,false,200)
assert(!(await send('/work',200)).includes('New film'))
assert((await send('/admin/preview/work',200)).includes('/admin'+src))
await push(0,true,409)
await push(1,true,200)
await send(src,200,{auth:false})
assert((await send('/',200)).includes('New &lt;script&gt; test'))
const work=await send('/work',200)
assert(work.indexOf('New film')<work.indexOf('id="ronin"'))
state.projects[0].draft=true
await push(2,true,200)
await send(src,404)
state.projects[0].link='javascript:bad'
await push(3,true,400)
assert(!draw('contact',v.live).includes('{{'))
console.log('Access, uploads, privacy, drafts, ordering, publication, conflicts and unpublishing passed')


import {mediaRequest} from './src/media.mjs'
const map=new Map(),kv={put:(k,v)=>map.set(k,v),get:k=>map.get(k)}
const video=readFileSyncForTest('public/temple.mp4')
import {readFileSync as readFileSyncForTest} from 'node:fs'
await mediaRequest(kv,new Request(base,{method:'PUT',body:video}))
for(const [range,a,b] of [['bytes=500000-602345',500000,602346],['bytes=-20',video.length-20,video.length],['bytes=1000-',1000,video.length]]){
 const r=await mediaRequest(kv,new Request(base,{headers:{range}}))
 assert.equal(r.status,206)
 assert(Buffer.from(await r.arrayBuffer()).equals(video.subarray(a,b)))
}
console.log('Media storage and seeking passed')
