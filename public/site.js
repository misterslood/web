// Keep navigation stationary. Use the same entrance in the hash-based preview.
const tabs = ['home','work','contact']
const preview = Boolean(document.getElementById('home'))
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const motions = new Set()
function stopMotion() {
  for (const motion of motions) motion.cancel()
  motions.clear()
}
reduced.addEventListener?.('change', stopMotion)
function reveal(element, x, y, duration, delay=0) {
  if (!element?.animate || reduced.matches) return
  const motion = element.animate([
    {opacity:0, transform:'translate3d('+x+','+y+',0)'},
    {opacity:1, transform:'translate3d(0,0,0)'}
  ], {duration, delay, easing:'cubic-bezier(.22,.75,.22,1)', fill:'backwards'})
  motions.add(motion)
  motion.onfinish = motion.oncancel = () => motions.delete(motion)
}
function enter(from, to) {
  if (from===to || !tabs.includes(to)) return
  stopMotion()
  const offset = tabs.indexOf(to)<tabs.indexOf(from) ? '-5vw' : '5vw'
  reveal(document.querySelector('main'),offset,'0px',430)
  reveal(document.querySelector('footer'),offset,'0px',430)
  if(to==='work') reveal(document.querySelector('.grid'),'0px','16px',360,80)
  if(to==='contact') reveal(document.querySelector('form'),'0px','14px',350,85)
}
if (preview) {
  const current = () => tabs.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home'
  let previous = current()
  window.addEventListener('hashchange',()=>{
    const next = current()
    if(previous!==next){
      window.scrollTo({top:0,behavior:'instant'})
      enter(previous,next)
      previous=next
    }
  })
} else {
  const page = tabs.find(tab=>document.body.classList.contains(tab))
  function showPage(){
    let previous
    try { previous = sessionStorage.getItem('portfolio:last-tab') } catch {}
    enter(previous,page)
  }
  window.addEventListener('pagehide',()=>{
    try { sessionStorage.setItem('portfolio:last-tab',page) } catch {}
  })
  window.addEventListener('pageshow',e=>{ if(e.persisted) showPage() })
  showPage()
}

const filters = document.querySelector('.filters')
if (filters) {
  const buttons = [...filters.querySelectorAll('button')]
  const tiles = [...document.querySelectorAll('.tile[data-group]')]
  function select(key) {
    if (!buttons.some(b=>b.dataset.kind===key)) key='all'
    for(const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.kind===key))
    for(const tile of tiles) tile.hidden = key!=='all' && tile.dataset.group!==key
  }
  filters.hidden=false
  select(location.hash.slice(1))
  window.addEventListener('hashchange',()=>select(location.hash.slice(1)))
  for(const b of buttons) b.onclick=()=>{
    if(b.getAttribute('aria-pressed')==='true') return
    select(b.dataset.kind)
    stopMotion()
    tiles.filter(tile=>!tile.hidden).slice(0,6).forEach((tile,i)=>reveal(tile,'0px','12px',280,i*35))
    if(location.protocol!=='file:' && !document.querySelector('#home')) history.replaceState(null,'','#'+b.dataset.kind)
  }
  for(const tile of tiles.filter(t=>t.hasAttribute('aria-haspopup'))){
    const dialog = document.getElementById('detail-'+tile.id)
    tile.onclick = e => {
      if(e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      dialog.showModal()
    }
    dialog.querySelector('button').onclick = () => dialog.close()
    dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  }
}
const form = document.querySelector('form')
if (form) form.onsubmit = async e => {
  e.preventDefault()
  const button = form.querySelector('button')
  const status = form.querySelector('[role=status]')
  button.disabled = true
  status.textContent = 'Sending…'
  try {
    const response = await fetch(form.action,{
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(Object.fromEntries(new FormData(form))),
      signal:AbortSignal.timeout(15000)
    })
    const result = await response.json()
    if(response.ok && result.ok) {
      form.reset()
      status.textContent = 'Thanks! Your message was received.'
    } else status.textContent = result.error || 'Could not send. Please try again.'
  } catch {
    status.textContent = 'Could not confirm delivery. Please check your connection.'
  } finally {
    button.disabled = false
  }
}