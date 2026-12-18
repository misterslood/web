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
import {render} from './src/gallery.mjs'
const entry={id:'old',title:'Old',image:'/old.jpg',category:'games',date:'2025-01-01'}
const {gallery,disciplines}=render([entry,
  {...entry,id:'draft',draft:true,date:'2030-11-30'},
  {...entry,id:'fresh',title:'A & B',date:'2026-01-01',image:'/new.jpg'},
  {...entry,id:'undated',date:undefined}])
assert(gallery.indexOf('id="fresh"')<gallery.indexOf('id="old"'))
assert(gallery.indexOf('id="old"')<gallery.indexOf('id="undated"'))
assert(!gallery.includes('id="draft"'))
assert(disciplines.includes('/new.jpg') && !disciplines.includes('/old.jpg'))
assert(gallery.includes('A &amp; B'))
assert.throws(()=>render([{...entry,date:'2026-02-30'}]))
assert.throws(()=>render([{...entry,link:'javascript:alert(1)'}]))
console.log('Gallery ordering, highlights, drafts and validation passed')

const sample=render([entry,{...entry,id:'clip',date:'2026-01-08',video:'/clip.mp4',media:['/still.webp','/more.webm']},{...entry,id:'hidden',draft:true},{...entry,id:'skip',slideshow:false}])
assert.deepEqual(sample.assets,['/clip.mp4','/still.webp','/more.webm','/old.jpg'])
assert(sample.slides.includes('muted playsinline') && sample.controls.includes('/work#clip'))
assert(!sample.slides.includes('data-id="skip"') && sample.gallery.includes('id="skip"'))
assert(!render([]).slides)
assert(!render([entry]).controls.includes('data-toggle'))
assert.throws(()=>render([{...entry,video:'javascript:test.mp4'}]))
console.log('Slideshow build checks passed')

const film=render([{...entry,video:'/film.mp4',media:['/study.mp4','/old.jpg'],labels:['Film','Study','Still'],portraitMedia:true}])
assert.deepEqual(film.assets,['/old.jpg','/film.mp4','/study.mp4'])
assert.equal(film.gallery.match(/<dialog /g).length,1)
assert.equal(film.gallery.match(/<video /g).length,2)
assert(film.gallery.includes('>Study</button>'))
assert(film.slides.includes('shot portrait'))
const ronin=render([{...JSON.parse(readFileSync('projects/ronin.json','utf8')),id:'ronin'}])
for(const name of ['temple','island','walk']){
  assert(existsSync('public/'+name+'.webp'))
  assert(ronin.gallery.includes('poster="/'+name+'.webp" src="/'+name+'.mp4"'))
}
assert.equal(ronin.slides.match(/class="backdrop"/g).length,4)
assert(!ronin.gallery.includes('poster="/ronin.jpg"'))

const silent=render([{...entry,video:'/film.mp4',previewVideo:'/silent.mp4'}])
assert.deepEqual(silent.assets,['/silent.mp4'])
assert(silent.gallery.includes('/film.mp4') && !silent.gallery.includes('/silent.mp4'))
