const arrow = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12h19m-8-8 8 8-8 8"/></svg>'
export const sections = [
  ['animation','3D Animation','I start with a camera and a few rough poses. In Blender, I work out how long to hold a shot, where the light falls and what a character can say without speaking.'],
  ['games','Game Dev','I made Cheers in Godot for my first game jam, GMTK 2026. You run a bar where every customer has a different order and a little less patience with each passing second. It was the first game I published.']
]
const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const image = p => `<img src="${escape(p.image)}" loading="lazy" alt="${escape(p.alt)}">`

const isVideo = url => /\.(mp4|webm)(?:[?#]|$)/i.test(url)
const posters = new Map([
  ['/temple.mp4','/temple.webp'],
  ['/temple-preview.mp4','/temple.webp'],
  ['/island.mp4','/island.webp'],
  ['/walk.mp4','/walk.webp']
])
function showcase(projects){
  const items = []
  for(const p of projects){
    if(p.slideshow===false) continue
    const video = p.previewVideo || p.video || (isVideo(p.link) ? p.link : null)
    if(video && !isVideo(video)) throw Error('Expected MP4 or WebM for '+p.id)
    if(p.media && !Array.isArray(p.media)) throw Error('Expected media array for '+p.id)
    const sources = [video||p.image,...(p.media||[])]
    if(sources.includes(p.image)) sources.unshift(p.image)
    for(const src of new Set(sources)){
      if(typeof src!=='string' || !/^(?:\/[\w./-]+|https:\/\/[^\s"<>]+)$/i.test(src) ||
        src.startsWith('//') || src.includes('..') || !/\.(?:webp|png|jpe?g|gif|avif|svg|mp4|webm)(?:[?#]|$)/i.test(src))
        throw Error('Unsupported media for '+p.id)
      items.push({src,p})
    }
  }
  if(!items.length) return {slides:'',controls:'',assets:[]}
  const slides = items.map(({src,p},i)=>{
    const portrait = p.portraitMedia && src!==p.image
    const still = isVideo(src) ? (posters.get(src) || p.image) : src
    const img = (url,cls)=>`<img class="${cls}" ${i?'data-src':'src'}="${escape(url)}" alt="">`
    const clip = isVideo(src) ? `<video muted playsinline loop preload="none" data-clip="${escape(src)}"></video>` : ''
    const foreground = portrait && clip && still===p.image ? '' : img(still,'foreground')
    return `<div class="shot${i?'':' current'}${portrait?' portrait':''}" data-id="${p.id}" data-title="${escape(p.title)}">
      ${portrait?img(p.image,'backdrop'):''}${foreground}${clip}</div>`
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

export function render(entries,settings={}){
  const projects = entries.filter(p=>!p.draft)
  for (const p of projects){
    if(!/^[a-z0-9-]+$/.test(p.id) || !p.title || !sections.some(([id])=>id===p.category)
      || !/^\/[a-z0-9_./-]+$/i.test(p.image) || p.image.includes('..') || p.image.includes('//')
      || (p.link && !/^(https:\/\/[^\s]+|\/[a-z0-9][^\s\\]*)$/i.test(p.link))
      || (p.date && (!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || !Number.isFinite(Date.parse(p.date)) || new Date(p.date).toISOString().slice(0,10)!==p.date)))
      throw Error('Check project fields for '+p.id)
  }
  if(!settings.manualOrder) projects.sort((a,b)=>(b.date||'').localeCompare(a.date||'') || (b.order||0)-(a.order||0) || a.id.localeCompare(b.id))
  const active = sections.filter(([key])=>projects.some(p=>p.category===key))
  const disciplines = active.map(([key,title,copy])=>{
    const p = projects.find(item=>item.category===key)
    return `<section class="discipline">
      <a class="still" href="/work#${key}" data-filter="${key}" aria-label="Browse ${title}">${image(p)}<small>${escape(p.title)}</small></a>
      <div><h2>${title}</h2><p>${escape(settings[key]??copy)}</p><a class="browse" href="/work#${key}" data-filter="${key}">View ${title} ${arrow}</a></div>
    </section>`
  }).join('\n')
  const filters = [['all','All'],...active].map(([key,title])=>`<button type="button" data-kind="${key}" aria-pressed="${key==='all'}">${title}</button>`).join('')
  const tiles = projects.map(p=>`<a class="tile" id="${p.id}" data-group="${p.category}" href="${escape(p.link||p.image)}"${p.link?'':' aria-haspopup="dialog"'}>
    ${image(p)}<div><h2>${escape(p.title)} ${arrow}</h2><p>${escape(p.caption)}</p></div></a>`).join('\n')
  const dialogs = projects.filter(p=>!p.link).map(p=>{
    const sources = [...new Set([p.video||p.image,...(p.media||[])])]
    const labels = sources.map((_,i)=>escape(p.labels?.[i] || p.title+' '+(i+1)))
    const picker = sources.length>1 ? `<section class="picker" role="group" aria-label="Project media">${sources.map((_,i)=>
      `<button type="button" aria-pressed="${i===0}">${labels[i]}</button>`).join('')}</section>` : ''
    const frames = sources.map((src,i)=>{
      const attrs = i?'hidden':''
      return isVideo(src)
        ? `<video ${attrs} controls playsinline preload="none" aria-label="${labels[i]}"${posters.has(src)?` poster="${posters.get(src)}"`:''} src="${escape(src)}"></video>`
        : `<img ${attrs} loading="lazy" src="${escape(src)}" alt="${src===p.image?escape(p.alt):labels[i]}">`
    }).join('')
    return `<dialog id="detail-${p.id}" aria-label="${escape(p.title)}"><button type="button" aria-label="Close artwork">×</button>${picker}<section class="frames">${frames}</section><div><h2>${escape(p.title)}</h2><p>${escape(p.description||p.caption)}</p><small>${escape(p.credit)}</small></div></dialog>`
  }).join('\n')
  return {...showcase(projects),disciplines,gallery:`<div class="filters" aria-label="Filter projects" role="group" hidden>${filters}</div><div class="grid">${tiles}</div>${dialogs}`}
}
