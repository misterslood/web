const dialog = document.querySelector('dialog')
if (dialog) {
  document.querySelector('#ronin').onclick = e => {
    e.preventDefault()
    dialog.showModal()
  }
  dialog.querySelector('button').onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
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