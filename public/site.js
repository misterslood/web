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
    select(b.dataset.kind)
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