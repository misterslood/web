import {render} from './gallery.mjs'
import {seed,templates,admin} from './generated.mjs'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const safe={'cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'SAMEORIGIN'}
const reply=(body,status=200,headers={})=>new Response(body,{status,headers:{...safe,...headers}})
const json=(obj,status=200)=>reply(JSON.stringify(obj),status,{'content-type':'application/json'})
const html=s=>reply(s,200,{'content-type':'text/html;charset=utf-8','content-security-policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"})
const files=p=>[p.image,p.video,p.previewVideo,...(p.media||[])].filter(Boolean)
const types={jpg:'image/jpeg',png:'image/png',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'}
const asset=/^\/media\/[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/
const bundled=new Set(seed.projects.flatMap(files))
export function validate(s){
 if(!s||!Array.isArray(s.projects)||s.projects.length>250||!Array.isArray(s.library)||s.library.length>1500)throw Error('Invalid library')
 for(const k of Object.keys(seed.settings))if(typeof s.settings[k]!=='string'||s.settings[k].length>1200)throw Error(k)
 if(!/^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(s.settings.email)||!/^@?[\w.]+$/.test(s.settings.handle))throw Error('Contact details')
 const ids=new Set()
 for(const f of s.library)if(!asset.test(f.src)||typeof f.name!=='string')throw Error('Invalid file')
 const allowed=new Set([...bundled,...s.library.map(f=>f.src)])
 for(const p of s.projects){
  if(ids.has(p.id)||typeof p.id!=='string'||typeof p.title!=='string'||!p.title.trim()||!p.image)throw Error('Project title or cover')
  ids.add(p.id)
  if(files(p).some(f=>!allowed.has(f))||!/[.](jpg|png|webp|svg)$/.test(p.image))throw Error('Invalid media')
  for(const f of [p.video,p.previewVideo])if(f&&!/\.(mp4|webm)$/.test(f))throw Error('Video expected')
  if(p.link&&!['/cubev3','/collider'].includes(p.link)&&!/^https:\/\/[^\s<>"]+$/i.test(p.link))throw Error('Use an HTTPS link')
 }
 render(s.projects.map(p=>({...p,draft:false})),s.settings)
}
export function draw(page,state,preview=false){
 const {settings:t,projects}=state
 const slots=render(projects,{...t,manualOrder:true})
 let out=templates[page].replace(/<!-- (slides|controls|disciplines|gallery) -->/g,(_,key)=>slots[key])
 .replace(/\{\{(role|intro|skills|email|handle|studio)\}\}/g,(_,k)=>esc(t[k]))
 if(preview)out=out.replaceAll('="/media/','="/admin/media/').replace(/href="\/(work|contact)?([#"])/g,(_,p,x)=>'href="/admin/preview/'+(p||'index')+x).replace('<form ','<form onsubmit="return false" ').replace('<button class="cta">Send','<button disabled class="cta">Preview only - Send')
 return out
}
async function auth(req,env){
 if(!env.ADMIN_PASSWORD||env.ADMIN_PASSWORD.length<24)return false
 const hash=s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
 const [a,b]=await Promise.all([hash(req.headers.get('authorization')||''),hash('Basic '+btoa('slade:'+env.ADMIN_PASSWORD))])
 const x=new Uint8Array(a),y=new Uint8Array(b)
 let diff=0
 for(let i=0;i<x.length;i++)diff|=x[i]^y[i]
 return diff===0
}
export async function studio(req,env){
 const url=new URL(req.url),path=url.pathname,privateRoute=path==='/admin'||path.startsWith('/admin/')
 const get=req.method==='GET'||req.method==='HEAD'
 const db=()=>env.INBOX.getByName('portfolio')
 if(privateRoute){
  if(!await auth(req,env))return reply('Administrator sign-in required',401,{'www-authenticate':'Basic realm="Slade Studio"'})
  if(!get&&(req.headers.get('origin')!==url.origin||req.headers.get('x-studio')!=='1'))return reply('Forbidden',403)
  if(get&&['/admin','/admin/'].includes(path))return html(admin)
  if(get&&path==='/admin/state')return json(await db().readStudio())
  if(get&&path==='/admin/inbox')return json(await db().messages())
  if(req.method==='POST'&&path==='/admin/upload'){
   const type=req.headers.get('content-type'),ext=Object.keys(types).find(k=>types[k]===type)
   if(!ext)return reply('Choose JPG, PNG, WebP, MP4 or WebM.',415)
   const size=Number(req.headers.get('content-length'))
   if(!size||size>50*1024*1024)return reply('Maximum file size is 50 MB.',413)
   const src='/media/'+crypto.randomUUID()+'.'+ext
   if(!env.MEDIA){
    const upload=await env.INBOX.getByName(src).fetch('https://storage.invalid/',{method:'PUT',body:req.body})
    if(!upload.ok)return reply('Upload failed',upload.status)
   }else await env.MEDIA.put(src.slice(1),req.body,{httpMetadata:{contentType:type}})
   return json({src})
  }
  if(req.method==='POST'&&path==='/admin/save'){
   if(!Number(req.headers.get('content-length'))||Number(req.headers.get('content-length'))>800000)return reply('Library too large',413)
   const data=await req.json().catch(()=>null)
   try{validate(data.state)}catch(e){return reply('Check the project fields. '+e.message,400)}
   const result=await db().writeStudio(data.revision,data.state,data.publish===true)
   return result?json(result):reply('Newer changes exist. Reload before saving.',409)
  }
  const match=path.match(/^\/admin\/preview\/(index|work|contact)$/)
  if(get&&match)return html(draw(match[1],(await db().readStudio()).draft,true))
  if(!path.startsWith('/admin/media/'))return reply('Not found',404)
 }
 if(!get)return reply('Method not allowed',405)
 const key=privateRoute?path.slice(6):path
 if(asset.test(key)){
  if(!privateRoute){
   const live=await db().live()
   if(!live.projects.some(p=>!p.draft&&files(p).includes(key)))return reply('Not found',404)
  }
  if(!env.MEDIA){
   const response=await env.INBOX.getByName(key).fetch('https://storage.invalid/',{method:req.method,headers:req.headers.has('range')?{range:req.headers.get('range')}: {}})
   return reply(response.body,response.status,{...Object.fromEntries(response.headers),'content-type':types[key.split('.').pop()],'accept-ranges':'bytes'})
  }
  const obj=await env.MEDIA.get(key.slice(1),{range:req.headers})
  if(!obj)return reply('Not found',404)
  const headers={'content-type':types[key.split('.').pop()],'accept-ranges':'bytes'}
  const range=obj.range
  if(range&&range.offset!=null&&range.length!=null)headers['content-range']='bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+obj.size
  headers['content-length']=String(range?.length??obj.size)
  return reply(req.method==='HEAD'?null:obj.body,headers['content-range']?206:200,headers)
 }
 const page=path.replace(/^\//,'').replace(/(\.html|\/)$/,'')||'index'
 if(['index','work','contact'].includes(page))return html(draw(page,await db().live()))
 return env.ASSETS.fetch(req)
}
export function saveVersion(current,revision,state,publish){
 if(revision!==current.revision)return null
 return {revision:revision+1,draft:state,live:publish?{settings:state.settings,projects:state.projects.filter(p=>!p.draft)}:current.live,pending:!publish}
}
export const initial={revision:0,draft:seed,live:seed,pending:false}

