import {contact} from './src/contact.mjs'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
for(const name of ['index','work','contact']){
  const html=readFileSync('dist/'+name+'.html','utf8')
  for(const [,url] of html.matchAll(/(?:href|src)="\/([^"#]*)/g)){
    assert(!url || existsSync('dist/'+url) || existsSync('dist/'+url+'.html'),url)
  }
}
const ok={name:' Demo ',email:'example@example.org',message:'Hello'}
async function send(data,status,save=()=>true,origin='https://example.com'){
  const body=JSON.stringify(data)
  const req=new Request('https://example.com/api/contact',{method:'POST',body,headers:{origin,'content-type':'application/json','content-length':String(Buffer.byteLength(body))}})
  assert.equal((await contact(req,save)).status,status)
}
await send(ok,201,data=>data.name==='Demo')
await send(ok,403,()=>true,'https://other.example')
await send({...ok,email:'bad'},400)
await send({...ok,message:'   '},400)
await send({...ok,website:'spam'},400)
await send({...ok,message:'a'.repeat(17000)},413)
await send(ok,429,()=>false)
await send(ok,503,()=>{throw Error()})
console.log('Page assets and 8 submission checks passed')