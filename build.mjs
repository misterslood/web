import {cpSync,copyFileSync,mkdirSync,readdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {render,sections} from './src/gallery.mjs'

mkdirSync('dist',{recursive:true})
cpSync('public','dist',{recursive:true})
for(const name of ['contact','cubev3','collider']) copyFileSync(name+'.html','dist/'+name+'.html')

const projects = readdirSync('projects').filter(file=>file.endsWith('.json')).sort().map(file=>{
  const project = JSON.parse(readFileSync('projects/'+file,'utf8'))
  return {...project,id:file.slice(0,-5)}
})
const {disciplines,gallery,slides,controls,assets} = render(projects)
for(const file of assets){
  if(file.startsWith('/') && !existsSync('public'+file)) throw Error('Missing slideshow file '+file)
}
for(const p of projects.filter(p=>!p.draft)){
  if(!existsSync('public'+p.image)) throw Error('Missing image for '+p.id)
}
for(const [page,slot,html] of [['index','disciplines',disciplines],['work','gallery',gallery]]){
  const template = readFileSync(page+'.html','utf8')
  writeFileSync('dist/'+page+'.html',template.replace('<!-- slides -->',()=>slides).replace('<!-- controls -->',()=>controls).replace('<!-- '+slot+' -->',()=>html))
}

const templates=Object.fromEntries(['index','work','contact'].map(k=>[k,readFileSync(k+'.html','utf8')]))
const settings={role:'CG Generalist',email:'hello@sladeschneiter.com',handle:'@sladeschneiter',studio:'Slade Schneiter Studio',...Object.fromEntries(sections.map(([k,,v])=>[k,v]))}
let n=0
templates.index=templates.index.replace(/<p>([^<]*)<\/p>/g,(_,v)=>{
 const k=['intro','skills'][n++]
 settings[k]=v
 return '<p>{{'+k+'}}</p>'
})
for(const k of Object.keys(templates))for(const field of ['role','email','handle','studio'])templates[k]=templates[k].replaceAll(settings[field],'{{'+field+'}}')
const seed={projects:projects.filter(p=>!p.draft).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.order||0)-(a.order||0)),settings,library:[]}
const admin=readFileSync('admin.html','utf8')
writeFileSync('src/generated.mjs','export const seed='+JSON.stringify(seed)+',templates='+JSON.stringify(templates)+',admin='+JSON.stringify(admin))
