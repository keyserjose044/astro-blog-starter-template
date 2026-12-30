const sections = {
  summary: ['Plot summary or central argument', 'How would I describe this book to a friend?'],
  reflections: ['Reflections', 'What stayed with me? Did it change anything I do?'],
  moments: ['Memorable moments', 'A scene, a feeling, or where I was listening…'],
  place: ['Place setting', 'Where does it take place?'],
  period: ['Time setting', 'When does it take place?'],
  themes: ['Themes', 'Which ideas recur throughout the book?'],
  keywords: ['Keywords', 'Topics, objects, places or motifs…'],
  analysis: ['Analysis', 'Themes, disagreements and connections to other books…'],
}
const collections = {
  quotes: ['Quotations', 'quote', 'Speaker, chapter, page or timestamp', 'Passage'],
  characters: ['Characters and people', 'person', 'Name', 'Role, relationships or observations'],
  chapters: ['Chapter notes', 'chapter', 'Chapter number or title', 'Notes'],
}
function entries(value) {
  return Array.isArray(value) ? value : value ? [{label:'',text:value}] : []
}
const dialog = document.querySelector('#notebook')
const body = dialog.querySelector('#nb-content')
const status = dialog.querySelector('#nb-status')
const grid = document.querySelector('#grid')
const params = new URLSearchParams(location.search)
const owner = params.get('editBooks') === '1'
let request, dirty = false, saving = false

function add(parent, tag, text = '') {
  const node = document.createElement(tag)
  node.textContent = text
  parent.append(node)
  return node
}
function button(parent, label, action) {
  const b = add(parent, 'button', label)
  b.type = 'button'
  b.onclick = action
  return b
}
function close() {
  if (saving || (dirty && !confirm('Discard unsaved changes?'))) return
  dirty = false
  request?.abort()
  body.replaceChildren()
  dialog.close()
}
dialog.querySelector('button').onclick = close
dialog.oncancel = event => { event.preventDefault(); close() }
dialog.onclick = event => { if (event.target === dialog) close() }
window.addEventListener('beforeunload', event => {
  if (dirty) { event.preventDefault(); event.returnValue = true }
})

function read(entry) {
  body.replaceChildren()
  const {content, id} = entry
  for (const [key, [heading]] of Object.entries(sections)) {
    if (!content[key]) continue
    add(body, 'h3', heading)
    add(body, 'p', content[key])
  }
  for (const [key,[heading]] of Object.entries(collections)) {
    const items = entries(content[key])
    if (!items.length) continue
    add(body,'h3',heading)
    for (const item of items) {
      const row = add(body,'div')
      if (item.label) add(row,'strong',item.label)
      if (item.text) add(row,key === 'quotes' ? 'blockquote' : 'p',item.text)
    }
  }
  if (content.images?.length) {
    const gallery = add(body, 'div')
    gallery.className = 'nb-gallery'
    for (const {src,caption} of content.images) {
      const figure = add(gallery, 'figure')
      const img = add(figure, 'img')
      img.loading = 'lazy'
      img.referrerPolicy = 'no-referrer'
      img.alt = caption || 'Book image'
      img.src = src
      if (caption) add(figure, 'figcaption', caption)
    }
  }
  if (owner && entry.personal) {
    add(body, 'h3', 'Private notes · Only you')
    add(body, 'p', entry.personal)
  }
  if (!body.children.length) add(body, 'p', owner ? 'Start with one idea you remember.' : 'No reading notes published yet.')
  const actions = add(body, 'div')
  actions.className = 'nb-actions'
  if (owner) {
    button(actions, entry.version ? 'Edit notebook' : 'Start notebook', () => edit(entry)).className = 'nb-primary'
    add(actions, 'span', entry.published ? 'Published' : 'Private draft')
    add(actions, 'a', 'Exit editor').href = '/books/'
  } else {
    add(actions, 'a', 'Owner sign-in').href = '/api/songbook/owner?login=1&book=' + id
  }
}

async function compress(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 12000000)
    throw Error('Choose a JPEG, PNG or WebP under 12 MB.')
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 960 / Math.max(bitmap.width,bitmap.height))
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
  bitmap.close()
  const src = canvas.toDataURL('image/webp',0.76)
  if (!src.startsWith('data:image/webp;') || src.length > 400000)
    throw Error('Try a smaller image or use an HTTPS link.')
  return src
}

function edit(entry) {
  body.replaceChildren()
  status.textContent = ''
  dialog.scrollTop = 0
  const form = add(body,'form')
  form.oninput = () => { dirty = true }
  const fields = add(form,'fieldset')
  add(fields,'legend','Leave any section blank to hide it.')
  function area(key, heading, hint, value) {
    const input = add(add(fields,'label',heading),'textarea')
    input.name = key
    input.placeholder = hint
    input.maxLength = 30000
    input.value = value || ''
    input.rows = ['place','period','keywords'].includes(key) ? 1 : 3
  }
  for (const [key,[heading,hint]] of Object.entries(sections))
    area(key,heading,hint,entry.content[key])
  const groups = {}
  for (const [key,[heading,singular,labelTitle,textTitle]] of Object.entries(collections)) {
    add(fields,'h3',heading)
    const list = add(fields,'div')
    groups[key] = list
    function appendItem(item) {
      const row = add(list,'div')
      row.className = 'nb-image'
      const label = add(add(row,'label',labelTitle),'input')
      label.maxLength = 300
      label.value = item?.label || ''
      const text = add(add(row,'label',textTitle),'textarea')
      text.rows = 3
      text.maxLength = 30000
      text.value = item?.text || ''
      text.required = key === 'quotes'
      button(row,'Remove '+singular,()=>{
        if ((label.value || text.value) && !confirm('Remove this '+singular+'?')) return
        row.remove()
        dirty = true
      })
      if (!item) label.focus()
    }
    entries(entry.content[key]).forEach(appendItem)
    button(fields,'Add '+singular,()=>appendItem())
  }
  add(fields,'h3','Images')
  add(fields,'small','Up to six images. Uploads are resized to 960 px. Linked images load from the original site.')
  const gallery = add(fields,'div')
  function imageRow(src='',caption='') {
    if (gallery.childElementCount >= 6) { status.textContent='Remove an image first.'; return }
    const row = add(gallery,'div')
    row.className = 'nb-image'
    if (src.startsWith('data:')) {
      row.dataset.src = src
      add(row,'img').src = src
    } else {
      const url = add(add(row,'label','Image URL'),'input')
      url.type = 'url'
      url.required = true
      url.pattern = 'https://.+'
      url.placeholder = 'https://…'
      url.maxLength = 2048
      url.value = src
    }
    const desc = add(add(row,'label','Caption'),'input')
    desc.maxLength = 300
    desc.value = caption
    button(row,'Remove image',()=>{ row.remove(); dirty = true })
  }
  for (const image of entry.content.images || []) imageRow(image.src,image.caption)
  button(fields,'Add image link',()=>imageRow())
  const file = add(add(fields,'label','Upload image'),'input')
  file.type = 'file'
  file.accept = 'image/png,image/jpeg,image/webp'
  file.onchange = async () => {
    if (!file.files.length) return
    fields.disabled = true
    try { imageRow(await compress(file.files[0])) }
    catch (error) { status.textContent = error.message }
    finally { fields.disabled = false; file.value = '' }
  }
  area('personal','Private notes · Never published','Personal connections, memories or reminders…',entry.personal)
  const publish = add(fields,'label')
  const check = add(publish,'input')
  check.type = 'checkbox'
  check.checked = entry.published
  publish.append(' Publish all sections and images except private notes')
  const actions = add(fields,'div')
  actions.className = 'nb-actions'
  add(actions,'button','Save notebook').className = 'nb-primary'
  button(actions,'Cancel',()=>{
    if (dirty && !confirm('Discard unsaved changes?')) return
    dirty = false
    status.textContent = ''
    read(entry)
  })
  form.onsubmit = async event => {
    event.preventDefault()
    const content = {}
    for (const key of Object.keys(sections)) content[key] = form.elements.namedItem(key).value
    for (const [key,list] of Object.entries(groups)) {
      content[key] = Array.from(list.children,row=>({
        label:row.querySelector('input').value.trim(),
        text:row.querySelector('textarea').value.trim(),
      })).filter(item=>item.label || item.text)
      if (key === 'quotes' && content[key].some(item=>!item.text)) {
        status.textContent = 'Enter a passage or remove the empty quotation.'
        return
      }
    }
    content.images = Array.from(gallery.children,row=>({
      src:row.dataset.src || row.querySelector('input[type=url]').value,
      caption:row.querySelector('input:not([type])').value,
    }))
    const payload = JSON.stringify({content,personal:form.elements.personal.value,version:entry.version,published:check.checked})
    if (payload.length > 600000) { status.textContent='Notebook too large. Replace an upload with a link or shorten the text.'; return }
    saving = fields.disabled = true
    status.textContent = 'Saving…'
    try {
      const result = await fetch('/api/songbook/owner?book='+entry.id,{
        method:'POST',headers:{'Content-Type':'application/json'},body:payload,redirect:'error'
      })
      if (result.status === 409) { status.textContent='Another edit was saved. Copy your changes before reopening this book.'; return }
      if (!result.ok) throw Error()
      const saved = await result.json()
      if (saved.id !== entry.id || saved.version !== entry.version+1) throw Error()
      dirty = false
      read(saved)
      dialog.scrollTop = 0
      status.textContent = saved.published ? 'Published. Private notes are visible only to you.' : 'Saved privately.'
    } catch { status.textContent='Could not save. Check your sign-in and image links. Your edits are still here.' }
    finally { saving = fields.disabled = false }
  }
}

async function openBook(card) {
  const id = card.dataset.bookId
  request?.abort()
  request = new AbortController()
  const {signal} = request
  const cover = card.querySelector('.thumb')
  dialog.querySelector('img').src = cover.src
  dialog.querySelector('h2').textContent = cover.alt
  dialog.querySelector('.nb-meta').replaceChildren(...Array.from(card.querySelectorAll('.card-meta span'),node=>node.cloneNode(true)))
  dialog.querySelector('a').href = card.href
  body.replaceChildren()
  status.textContent = 'Loading notebook…'
  dialog.showModal()
  dialog.scrollTop = 0
  try {
    const response = await fetch('/api/songbook/'+(owner?'owner':'books')+'?book='+id,{signal,redirect:'error',cache:'no-store'})
    // The static site and Worker deploy independently.
    if (response.status === 404 && !owner && !signal.aborted) {
      status.textContent = 'No reading notes published yet.'
      return
    }
    if (!response.ok) throw Error()
    const entry = await response.json()
    if (signal.aborted) return
    if (entry.id !== id || !entry.content || (owner && !Number.isInteger(entry.version))) throw Error()
    status.textContent = ''
    read(entry)
  } catch {
    if (signal.aborted) return
    status.textContent = owner ? 'Editor unavailable. Check your owner session and notebook service.' : 'Reading notes are currently unavailable.'
    button(body,'Retry',()=>openBook(card))
    if (owner) add(body,'a',' Owner sign-in').href='/api/songbook/owner?login=1&book='+id
  }
}
grid?.addEventListener('click',event=>{
  const card = event.target.closest('[data-book-id]')
  if (!card || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  if (grid.dataset.bookView==='quilt' && matchMedia('(max-width: 900px), (hover: none), (pointer: coarse)').matches) return
  event.preventDefault()
  openBook(card)
})
document.addEventListener('book-notebook',event=>openBook(event.detail))
const selected = params.get('book')
if (selected && /^\d+$/.test(selected)) {
  const card = grid?.querySelector('[data-book-id="'+selected+'"]')
  if (card) openBook(card)
}
