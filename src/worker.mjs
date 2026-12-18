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
  async alarm() {
    this.db.exec('DELETE FROM limits WHERE expires <= ?',Date.now())
  }
}
export default {
  async fetch(req,env) {
    if(new URL(req.url).pathname !== '/api/contact') return new Response('Page not found',{status:404})
    return contact(req,async data=>{
      const ip = req.headers.get('CF-Connecting-IP') || 'local'
      const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip))
      const sender = Array.from(new Uint8Array(bytes)).join('-')
      return env.INBOX.getByName('portfolio').submit(sender,data)
    })
  }
}