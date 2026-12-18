import {mediaRequest} from './media.mjs'
import {studio,initial,saveVersion} from './studio.mjs'
import { DurableObject } from 'cloudflare:workers'
import { contact } from './contact.mjs'

export class Inbox extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env)
    this.db = ctx.storage.sql
    this.db.exec('CREATE TABLE IF NOT EXISTS inquiries (id INTEGER PRIMARY KEY, received TEXT DEFAULT CURRENT_TIMESTAMP, name TEXT, email TEXT, message TEXT)')
    this.db.exec('CREATE TABLE IF NOT EXISTS limits (sender TEXT PRIMARY KEY, expires INTEGER, hits INTEGER)')
  }
  async submit(sender,{name,email,message}) {
    const now = Date.now()
    this.db.exec('DELETE FROM limits WHERE expires <= ?',now)
    const row = this.db.exec('SELECT hits FROM limits WHERE sender=?',sender).toArray()[0]
    if (row?.hits >= 3) return false
    await this.ctx.storage.setAlarm(now+601000)
    return this.ctx.storage.transactionSync(()=>{
      this.db.exec('INSERT INTO limits VALUES(?,?,1) ON CONFLICT(sender) DO UPDATE SET hits=hits+1',sender,now+600000)
      this.db.exec('INSERT INTO inquiries(name,email,message) VALUES(?,?,?)',name,email,message)
      return true
    })
  }
  async fetch(req){return mediaRequest(this.ctx.storage.kv,req)}
  readStudio(){
    return {revision:this.ctx.storage.kv.get('_rev')??0,draft:this.ctx.storage.kv.get('_draft')??initial.draft,live:this.live(),pending:this.ctx.storage.kv.get('_pending')??false}
  }
  live(){return this.ctx.storage.kv.get('_live')??initial.live}
  messages(){return this.db.exec('SELECT * FROM inquiries ORDER BY id DESC LIMIT 100').toArray()}
  writeStudio(revision,state,publish){
    return this.ctx.storage.transactionSync(()=>{
      const result=saveVersion(this.readStudio(),revision,state,publish)
      if(!result)return null
      this.ctx.storage.kv.put('_rev',result.revision)
      this.ctx.storage.kv.put('_draft',result.draft)
      this.ctx.storage.kv.put('_pending',result.pending)
      if(publish)this.ctx.storage.kv.put('_live',result.live)
      return {revision:result.revision,pending:result.pending}
    })
  }
  async alarm() {
    this.db.exec('DELETE FROM limits WHERE expires <= ?',Date.now())
  }
}
export default {
  async fetch(req,env) {
    if(new URL(req.url).pathname !== '/api/contact') return studio(req,env)
    return contact(req,async data=>{
      const ip = req.headers.get('CF-Connecting-IP') || 'local'
      const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip))
      const sender = Array.from(new Uint8Array(bytes)).join('-')
      return env.INBOX.getByName('portfolio').submit(sender,data)
    })
  }
}