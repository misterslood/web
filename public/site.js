const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const root = document.documentElement
const pages = ['home','work','contact']
function direction(from,to){
  root.classList.toggle('backwards',pages.indexOf(to)<pages.indexOf(from))
  root.classList.add('has-navigated')
}
function fallback(){
  if(!reduced.matches) document.querySelector('main')?.animate?.(
    [{opacity:0,transform:'translateX(var(--travel))'},{opacity:1,transform:'translateX(0)'}],
    {duration:800,easing:'cubic-bezier(.4,0,.2,1)'})
}
function pageName(url){
  return new URL(url).pathname.replace(/^\//,'').replace(/\.html$|\/$/,'') || 'home'
}
if(!document.getElementById('home')){
  const page = pages.find(name=>document.body.classList.contains(name))
  function prepare(url){
    if(!url) return
    const from=pageName(url)
    if(pages.includes(from) && from!==page) direction(from,page)
  }
  prepare(window.navigation?.activation?.from?.url || document.referrer)
  window.addEventListener('pagereveal',event=>{
    prepare(window.navigation?.activation?.from?.url)
    if(reduced.matches) event.viewTransition?.skipTransition()
  })
  if(!('onpagereveal' in window) && root.classList.contains('has-navigated')) fallback()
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
    if(!reduced.matches) document.querySelector('.grid').animate?.(
      [{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:480,easing:'ease-out'})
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