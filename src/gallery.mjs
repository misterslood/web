const arrow = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12h19m-8-8 8 8-8 8"/></svg>'
const sections = [
  ['animation','3D Animation','I start with a camera and a few rough poses. In Blender, I work out how long to hold a shot, where the light falls and what a character can say without speaking.'],
  ['games','Game Dev','I build games in Godot and prototype ideas in Three.js. A lot of my experiments start with a simple question, like how a collision should feel or how closely the camera should follow a player.']
]
const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const image = p => `<img src="${escape(p.image)}" loading="lazy" alt="${escape(p.alt)}">`

const isVideo = url => /\.(mp4|webm)(?:[?#]|$)/i.test(url)
function showcase(projects){
  const items = []
  for(const p of projects){
    if(p.slideshow===false) continue
    const video = p.video || (isVideo(p.link) ? p.link : null)
    if(video && !isVideo(video)) throw Error('Expected MP4 or WebM for '+p.id)
    if(p.media && !Array.isArray(p.media)) throw Error('Expected media array for '+p.id)
    for(const src of new Set([video||p.image,...(p.media||[])])){
      if(typeof src!=='string' || !/^(?:\/[\w./-]+|https:\/\/[^\s"<>]+)$/i.test(src) ||
        src.startsWith('//') || src.includes('..') || !/\.(?:webp|png|jpe?g|gif|avif|svg|mp4|webm)(?:[?#]|$)/i.test(src))
        throw Error('Unsupported media for '+p.id)
      items.push({src,p})
    }
  }
  if(!items.length) return {slides:'',controls:'',assets:[]}
  const slides = items.map(({src,p},i)=>{
    const still = isVideo(src) ? p.image : src
    const clip = isVideo(src) ? `<video muted playsinline loop preload="none" data-clip="${escape(src)}"></video>` : ''
    return `<div class="shot${i?'':' current'}" data-id="${p.id}" data-title="${escape(p.title)}">
      <img ${i?'data-src':'src'}="${escape(still)}" alt="">${clip}</div>`
  }).join('\n')
  const first = items[0].p
  const buttons = items.length>1 || isVideo(items[0].src) ? `<div class="transport" hidden>
    <button type="button" data-step="-1" aria-label="Previous slide">‹</button>
    <button type="button" data-toggle aria-label="Pause slideshow"></button>
    <button type="button" data-step="1" aria-label="Next slide">›</button></div>` : ''
  return {
    slides:'<div class="reel" aria-hidden="true">'+slides+'</div>',
    controls:`<div class="showcase" role="group" aria-label="Featured work">
      <a class="caption" href="/work#${first.id}">${escape(first.title)}</a>
      <small class="counter">01 / ${String(items.length).padStart(2,'0')}</small>${buttons}</div>`,
    assets:items.map(item=>item.src)
  }
}

export function render(entries){
  const projects = entries.filter(p=>!p.draft)
  for (const p of projects){
    if(!/^[a-z0-9-]+$/.test(p.id) || !p.title || !sections.some(([id])=>id===p.category)
      || !/^\/[a-z0-9_./-]+$/i.test(p.image) || p.image.includes('..') || p.image.includes('//')
      || (p.link && !/^(https:\/\/[^\s]+|\/[a-z0-9][^\s\\]*)$/i.test(p.link))
      || (p.date && (!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || !Number.isFinite(Date.parse(p.date)) || new Date(p.date).toISOString().slice(0,10)!==p.date)))
      throw Error('Check project fields for '+p.id)
  }
  projects.sort((a,b)=>(b.date||'').localeCompare(a.date||'') || (b.order||0)-(a.order||0) || a.id.localeCompare(b.id))
  const active = sections.filter(([key])=>projects.some(p=>p.category===key))
  const disciplines = active.map(([key,title,copy])=>{
    const p = projects.find(item=>item.category===key)
    return `<section class="discipline">
      <a class="still" href="/work#${key}" data-filter="${key}" aria-label="Browse ${title}">${image(p)}<small>${escape(p.title)}</small></a>
      <div><h2>${title}</h2><p>${copy}</p><a class="browse" href="/work#${key}" data-filter="${key}">View ${title} ${arrow}</a></div>
    </section>`
  }).join('\n')
  const filters = [['all','All'],...active].map(([key,title])=>`<button type="button" data-kind="${key}" aria-pressed="${key==='all'}">${title}</button>`).join('')
  const tiles = projects.map(p=>`<a class="tile" id="${p.id}" data-group="${p.category}" href="${escape(p.link||p.image)}"${p.link?'':' aria-haspopup="dialog"'}>
    ${image(p)}<div><h2>${escape(p.title)} ${arrow}</h2><p>${escape(p.caption)}</p></div></a>`).join('\n')
  const dialogs = projects.filter(p=>!p.link).map(p=>`<dialog id="detail-${p.id}" aria-label="${escape(p.title)}"><button type="button" aria-label="Close artwork">×</button>${p.video?`<video controls playsinline preload="none" poster="${escape(p.image)}" src="${escape(p.video)}"></video>`:image(p)}<div><h2>${escape(p.title)}</h2><p>${escape(p.description||p.caption)}</p><small>${escape(p.credit)}</small></div></dialog>`).join('\n')
  return {...showcase(projects),disciplines,gallery:`<div class="filters" aria-label="Filter projects" role="group" hidden>${filters}</div><div class="grid">${tiles}</div>${dialogs}`}
}
