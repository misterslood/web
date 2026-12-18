import {cpSync,copyFileSync,mkdirSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
cpSync('public','dist',{recursive:true})
for(const name of ['index','work','contact','cubev3','collider']) copyFileSync(name+'.html','dist/'+name+'.html')
