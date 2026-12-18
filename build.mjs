import {cpSync,copyFileSync,mkdirSync,readdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {render} from './src/gallery.mjs'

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
