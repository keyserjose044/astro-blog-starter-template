import { guitarSongs, youtubeId } from '../data/guitarSongs'
import '../styles/songbook.css'

const api = '/api/songbook/'
const node = (tag, text, cls) => {
  const el = document.createElement(tag)
  el.textContent = text
  if (cls) el.className = cls
  return el
}
const button = (text, action) => {
  const el = node('button', text, 'book-action')
  el.type = 'button'
  el.onclick = action
  return el
}

export function mountSongbook(page, filter) {
  const grid = page.querySelector('.repertoire-grid')
  if (!grid || grid.dataset.connected) return
  grid.dataset.connected = 'true'
  const bar = page.querySelector('.repertoire-toolbar')
  const genre = page.querySelector('#song-genre')
  const cardTemplate = grid.querySelector('article:has(.song-thumb--placeholder)').cloneNode(true)
  const popup = page.querySelector('.song-dialog').cloneNode(true)
  const entries = new Map(guitarSongs.map(s => [s.id, {...s, chords:s.chords?.join(' · ') || '', version:0}]))
  const notice = node('span','','book-message')
  notice.setAttribute('role','status')
  bar.after(notice)
  let owner = false
  const login = node('a','Owner sign-in','book-login')
  login.href = api+'owner?login'
  const editor = document.createElement('dialog')
  editor.className = 'book-editor'
  editor.setAttribute('aria-labelledby','book-heading')
  page.append(editor)

  function render() {
    const counts = new Map()
    const cards = []
    for (const song of entries.values()) {
      if (song.archived && !owner) continue
      counts.set(song.genre,(counts.get(song.genre)||0)+1)
      const card = cardTemplate.cloneNode(true)
      const open = card.querySelector('button')
      open.dataset.songOpen = song.id
      open.setAttribute('aria-label','Open details for '+song.title)
      Object.assign(card.dataset,{genre:song.genre,capo:song.capo??'unknown',
        search:[song.title,song.artist,song.genre,song.status,song.chords].join(' ')})
      const capo = song.capo===null?'Capo unknown':song.capo?'Capo '+song.capo:'Open'
      card.querySelector('strong').textContent = (song.archived?'Archived · ':'')+song.title
      card.querySelector('small').textContent = song.genre+' · '+song.status
      card.querySelector('em').textContent = capo
      card.querySelector('.capo-mark').textContent = song.capo===null?'♪':capo
      card.querySelector('.song-meta').textContent = (song.artist||song.genre)+' · '+song.status.split(' / ')[0]
      const video = song.resources.map(r=>youtubeId(r.url)).find(Boolean)
      const thumb = card.querySelector('.song-thumb')
      if(video) {
        const image = document.createElement('img')
        for (const attr of thumb.attributes) if (attr.name.startsWith('data-astro-')) image.setAttribute(attr.name,'')
        image.className='song-thumb'
        image.src = 'https://i.ytimg.com/vi/'+video+'/hqdefault.jpg'
        image.loading='lazy'
        image.alt=''
        thumb.replaceWith(image)
      } else {
        thumb.replaceChildren(node('span',song.genre))
      }
      cards.push(card)
    }
    grid.replaceChildren(...cards)
    const previous = genre.value
    genre.replaceChildren(new Option('All genres',''))
    for(const [name,count] of counts) genre.add(new Option(name+' ('+count+')',name))
    genre.value = counts.has(previous)?previous:''
    filter()
  }

  function view(song) {
    const dialog = popup.cloneNode(true)
    dialog.id = 'song-'+song.id
    const title = dialog.querySelector('h3')
    title.id = 'song-title-'+song.id
    dialog.setAttribute('aria-labelledby',title.id)
    title.textContent = song.title
    dialog.querySelector('.section-kicker').textContent = song.genre
    title.nextElementSibling.textContent = song.artist || song.status
    const close = dialog.querySelector('[data-close-dialog]')
    close.onclick = ()=>dialog.close()
    if(owner) {
      const edit = button('✎ Edit',()=>{dialog.close(); editSong(song)})
      edit.style.marginLeft='auto'
      close.before(edit)
    }
    const facts = dialog.querySelector('.song-facts')
    facts.replaceChildren(...[song.capo===null?'Capo unknown':song.capo?'Capo '+song.capo:'Open',
      song.tuning,song.status,song.learned].filter(Boolean).map(t=>node('li',t)))
    while(facts.nextElementSibling) facts.nextElementSibling.remove()
    const body = facts.parentElement
    for(const [label,value] of [['Chords',song.chords],['Playing notes',song.notes],['Private',song.personal]]) {
      if(value) body.append(node('p',label+' · '+value,'song-notes book-copy'))
    }
    const media = popup.querySelector('.song-media').cloneNode(false)
    media.dataset.songMedia=''
    const links = node('div','','song-resources')
    dialog.dataset.hasVideo='no'
    for(const r of song.resources) {
      const id = youtubeId(r.url)
      if(id) {
        dialog.dataset.hasVideo='yes'
        const play=button('▶ '+r.title,()=>{
          const frame=document.createElement('iframe')
          frame.src='https://www.youtube-nocookie.com/embed/'+id
          frame.title=r.title
          frame.allowFullscreen=true
          frame.referrerPolicy='strict-origin-when-cross-origin'
          media.replaceChildren(frame)
        })
        play.dataset.videoId=id
        links.append(play)
      } else if(r.url.startsWith('https://')) {
        const a=node('a',r.title+' ↗')
        Object.assign(a,{href:r.url,target:'_blank',rel:'noopener noreferrer'})
        links.append(a)
      }
    }
    if(song.resources.length) body.append(media,node('h4','Videos and resources'),links)
    dialog.onclick=e=>{if(e.target===dialog) dialog.close()}
    dialog.onclose=()=>dialog.remove()
    page.append(dialog)
    dialog.showModal()
  }

  page.querySelectorAll('.song-dialog').forEach(d=>d.remove())
  grid.addEventListener('click',e=>{
    const open=e.target.closest('[data-song-open]')
    if(open) view(entries.get(open.dataset.songOpen))
  })

  function editSong(song) {
    const fresh=!song
    song ||= {id:crypto.randomUUID(),version:0,resources:[],genre:genre.value||'Uncategorized',status:'Future queue'}
    const form=node('form','','book-form')
    const heading=node('h2',fresh?'Add song':'Edit song')
    heading.id='book-heading'
    const error=node('span','','book-error')
    error.setAttribute('role','alert')
    const actions=node('div','','book-actions')
    const save=node('button',fresh?'Add song':'Save changes','book-save')
    let busy=false,dirty=false
    const cancel=()=>{if(!busy && (!dirty || confirm('Discard unsaved changes?'))) editor.close()}
    editor.oncancel=e=>{e.preventDefault();cancel()}
    form.oninput=()=>{dirty=true}
    actions.append(button('Cancel',cancel),save)
    form.append(heading,node('small','Public song details · Only the title is required.'))
    function field(key,text,options,wide=false) {
      const label=node('label',text)
      if(wide) label.className='book-wide'
      const el=document.createElement(Array.isArray(options)?'select':options==='area'?'textarea':'input')
      el.name=key
      if(Array.isArray(options)) for(const option of options) el.add(new Option(option,option))
      else if(options==='date') el.type='date'
      else el.maxLength=({personal:30000,notes:5000,chords:2000,links:80000})[key]||200
      el.value=song[key]??''
      label.append(el)
      form.append(label)
      return el
    }
    const title=field('title','Song or piece',null,true)
    title.required=true
    field('artist','Artist')
    field('genre','Genre',['Flamenco','Mexican/Latin','English/Other','Uncategorized'])
    field('status','Status',['Future queue','Learning / needs polish','Playable / established','Polished'])
    field('learned','Date learned','date')
    const capo=field('capo','Capo',['',...Array.from({length:13},(_,i)=>String(i))])
    capo.options[0].text='Unknown'
    capo.options[1].text='Open'
    field('tuning','Tuning')
    const links=field('links','Videos and links · One per line, first video is the cover','area',true)
    links.placeholder='Paste YouTube links or use Label | https://…'
    links.value=song.resources.map(r=>r.title+' | '+r.url).join('\n')
    field('chords','Chords',null,true)
    field('notes','Public playing notes','area',true)
    field('personal','Private · Lyrics, arrangement and practice notes','area',true)
    let archive=!!song.archived
    if(!fresh) actions.prepend(button(song.archived?'Restore':'Archive',()=>{
      if(!busy && confirm(song.archived?'Restore this song to public view?':'Remove this song from public view?')) {
        archive=!song.archived
        form.requestSubmit()
        archive=!!song.archived
      }
    }))
    form.append(error,actions)
    form.onsubmit=async e=>{
      e.preventDefault()
      if(busy) return
      const data=Object.fromEntries(new FormData(form))
      if(!data.title.trim()) {error.textContent='Enter a title.';return}
      const resources=[]
      for(const line of data.links.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)) {
        const split=line.lastIndexOf('|')
        const url=line.slice(split+1).trim()
        if(!URL.canParse(url) || !url.startsWith('https://')) {error.textContent='Use one complete HTTPS link per line.';return}
        const id=youtubeId(url)
        const label=split<0?'':line.slice(0,split).trim()
        resources.push({url,title:label||(id?'Video '+(resources.length+1):new URL(url).hostname),
          kind:song.resources.find(r=>r.url===url)?.kind||(id?'tutorial':'reference')})
      }
      delete data.links
      const row={...data,resources,id:song.id,version:song.version,capo:data.capo===''?null:Number(data.capo),archived:archive}
      busy=true
      error.textContent='Saving…'
      for(const el of form.elements) el.disabled=true
      try {
        const res=await fetch(api+'owner',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(row)})
        if(!res.ok) {
          error.textContent=res.status===409?'A newer version exists. Copy your changes before reloading.':res.status===400?'Check the field lengths and links. Up to 60 resources are supported.':'Save failed. Check your sign-in and retry.'
          return
        }
        const saved=await res.json()
        entries.set(saved.id,saved)
        editor.close()
        if(fresh) page.querySelector('#reset-songs')?.click()
        render()
        notice.textContent=saved.archived?'Archived.':'Saved.'
        if(!saved.archived) view(saved)
      } catch {error.textContent='Save unconfirmed. Check your connection and sign in again in another tab.'}
      finally {busy=false;for(const el of form.elements) el.disabled=false}
    }
    editor.replaceChildren(form)
    editor.showModal()
    editor.scrollTop=0
    title.focus()
  }

  async function load() {
    const editing=new URLSearchParams(location.search).has('editSongs')
    const res=await fetch(api+(editing?'owner':'songs'),{redirect:'error',cache:'no-store'})
    if(!res.ok) throw Error()
    const result=await res.json()
    owner=editing && result.owner===true
    for(const song of result.songs) entries.set(song.id,song)
    render()
    if(!owner) {bar.append(login);return}
    const add=button('+ Add song',()=>editSong())
    add.classList.add('book-save')
    const exit=node('a','Exit editor','book-login')
    exit.href=location.pathname+location.hash
    bar.append(add,button('Export JSON',()=>{
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify([...entries.values()],null,2)],{type:'application/json'}))
      a.download='private-songbook.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    }),exit)
  }
  load().catch(()=>{
    if(new URLSearchParams(location.search).has('editSongs')) {
      notice.textContent='Editor unavailable. Showing the original songbook. '
      notice.append(login)
    }
  })
}
