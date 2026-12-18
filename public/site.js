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
    function loadFrame(frame){
      if(frame?.tagName==='VIDEO' && !frame.poster && frame.preload==='none'){
        frame.preload='auto'
        frame.load()
      }
    }
    tile.onclick = e => {
      if(e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      dialog.showModal()
      loadFrame(dialog.querySelector('.frames video:not([hidden])'))
    }
    const choices = [...dialog.querySelectorAll('.picker button')]
    const frames = [...dialog.querySelector('.frames').children]
    choices.forEach((button,index)=>{
      button.onclick=()=>{
        frames.forEach((frame,i)=>{
          if(i!==index) frame.pause?.()
          frame.hidden=i!==index
          if(i===index) loadFrame(frame)
          choices[i].setAttribute('aria-pressed',String(i===index))
        })
      }
    })
    dialog.onclose = () => frames.forEach(frame=>frame.pause?.())
    dialog.querySelector('button').onclick = () => dialog.close()
    dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  }
}
const form = location.pathname.startsWith('/admin/preview/')?null:document.querySelector('form')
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
function setupReel(reel){
  const shots = [...reel.children]
  const controls = document.querySelector('.showcase')
  const caption = controls.querySelector('.caption')
  const counter = controls.querySelector('.counter')
  const buttons = controls.querySelector('.transport')
  if(!buttons) return
  const toggle = buttons.querySelector('[data-toggle]')
  const pair = n=>String(n).padStart(2,'0')
  let index=0, timer, visible=true, paused=reduced.matches
  function prepare(n){
    for(const image of shots[n].querySelectorAll('img[data-src]')){
      image.src=image.dataset.src
      delete image.dataset.src
    }
  }
  function sync(){
    clearTimeout(timer)
    const running = !paused && visible && !document.hidden
    toggle.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow')
    toggle.classList.toggle('paused',paused)
    const clip=shots[index].querySelector('video')
    if(!running){clip?.pause();return}
    if(clip){
      clip.muted=true
      if(!clip.src) clip.src=clip.dataset.clip
      clip.play().then(()=>clip.classList.add('playing')).catch(()=>clip.classList.remove('playing'))
    }
    if(shots.length>1){
      prepare((index+1)%shots.length)
      timer=setTimeout(()=>move(1),clip?10000:6500)
    }
  }
  function move(step){
    const previous=shots[index]
    previous.querySelector('video')?.pause()
    previous.classList.remove('current')
    index=(index+step+shots.length)%shots.length
    prepare(index)
    const next=shots[index]
    const video=next.querySelector('video')
    if(video?.readyState) video.currentTime=0
    next.classList.add('current')
    caption.textContent=next.dataset.title
    caption.href=(location.pathname.startsWith('/admin/preview/')?'/admin/preview/work#':'/work#')+next.dataset.id
    counter.textContent=pair(index+1)+' / '+pair(shots.length)
    sync()
  }
  buttons.hidden=false
  buttons.querySelectorAll('[data-step]').forEach(button=>{
    button.hidden=shots.length===1
    button.onclick=()=>move(Number(button.dataset.step))
  })
  toggle.onclick=()=>{paused=!paused;sync()}
  reduced.addEventListener?.('change',()=>{paused=reduced.matches;sync()})
  document.addEventListener('visibilitychange',sync)
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(reel)
  }
  sync()
}
const reel=document.querySelector('.reel')
if(reel) setupReel(reel)
