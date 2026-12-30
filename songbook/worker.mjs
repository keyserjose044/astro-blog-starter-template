const site = 'https://lifeloggerz.com'
const base = '/api/songbook/'
const reply = (data,status=200) => Response.json(data,{status,headers:{
  'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"
}})

function check(ok) { if (!ok) throw new TypeError() }
function field(value,max=200) {
  check(typeof value==='string' && value.length<=max)
  return value.trim()
}
function resource(item) {
  const url = new URL(field(item.url,2048))
  check(url.protocol==='https:' && !url.username && !url.password)
  return {url:url.href,title:field(item.title),kind:field(item.kind,32)}
}
function normalize(row) {
  const id=field(row.id,100), title=field(row.title)
  check(/^[a-z0-9-]+$/.test(id) && title && Number.isSafeInteger(row.version) && row.version>=0)
  check(row.capo===null || (Number.isInteger(row.capo) && row.capo>=0 && row.capo<=12))
  check(Array.isArray(row.resources) && row.resources.length<=60 && typeof row.archived==='boolean')
  const song={id,title,artist:field(row.artist),genre:field(row.genre),status:field(row.status),
    capo:row.capo,tuning:field(row.tuning),chords:field(row.chords,2000),notes:field(row.notes,5000),
    learned:field(row.learned,10),resources:row.resources.map(resource),archived:row.archived}
  return {song,personal:field(row.personal,30000),version:row.version}
}
// Separate storage and public projection. Reuse the Access-protected owner path.
async function notebook(req, db, owner, id) {
  if (!/^\d{1,20}$/.test(id)) return reply({},400)
  if (owner) {
    await db.prepare(`CREATE TABLE IF NOT EXISTS book_notes (
      id TEXT PRIMARY KEY, version INTEGER NOT NULL, published INTEGER NOT NULL,
      content TEXT NOT NULL, personal TEXT NOT NULL)`).run()
  }
  if (req.method==='GET') {
    const empty = {id,version:0,content:{},published:false}
    if (!owner && !await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='book_notes'").first())
      return reply({id,content:{}})
    const query = owner ? 'SELECT version,published,content,personal FROM book_notes WHERE id=?'
      : 'SELECT content FROM book_notes WHERE id=? AND published=1'
    const row = await db.prepare(query).bind(id).first()
    if (!row) return reply(owner ? empty : {id,content:{}})
    const content = JSON.parse(row.content)
    return reply(owner ? {id,content,personal:row.personal,published:!!row.published,version:row.version} : {id,content})
  }
  if (!owner || req.method!=='POST') return reply({},405)
  if (req.headers.get('Origin')!==site || req.headers.get('Content-Type')!=='application/json') return reply({},403)
  let entry
  try {
    const raw=await req.text()
    check(raw.length<=600000)
    const {version,published,personal,content}=JSON.parse(raw)
    check(Number.isSafeInteger(version) && version>=0 && typeof published==='boolean')
    const clean={}
    for (const key of ['summary','reflections','moments','place','period','themes','keywords','analysis'])
      clean[key]=field(content[key]??'',30000)
    for (const key of ['quotes','characters','chapters']) {
      const value=content[key]??[]
      if (typeof value==='string') {
        clean[key]=field(value,30000)
        continue
      }
      check(Array.isArray(value))
      clean[key]=value.map(item=>{
        const label=field(item.label,300), text=field(item.text,30000)
        check(text || (key!=='quotes' && label))
        return {label,text}
      })
    }
    check(Array.isArray(content.images) && content.images.length<=6)
    clean.images=content.images.map(item=>{
      const src=field(item.src,400000)
      if (src.startsWith('data:')) check(/^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+={0,2}$/.test(src))
      else {
        const url=new URL(field(src,2048))
        check(url.protocol==='https:' && !url.username && !url.password)
      }
      return {src,caption:field(item.caption,300)}
    })
    entry={id,version:version+1,published,personal:field(personal,30000),content:clean}
  } catch { return reply({},400) }
  const insert=db.prepare(`INSERT INTO book_notes(id,version,published,content,personal)
    VALUES (?,?,?,?,?)
    ON CONFLICT(id) DO NOTHING RETURNING version`)
  const args=[entry.version,Number(entry.published),JSON.stringify(entry.content),entry.personal]
  const row=entry.version===1 ? await insert.bind(id,...args).first()
    : await db.prepare(`UPDATE book_notes SET version=?,published=?,content=?,personal=?
      WHERE id=? AND version=? RETURNING version`).bind(...args,id,entry.version-1).first()
  return row?reply(entry):reply({},409)
}

export default {
  async fetch(req,env,ctx) {
    try {
      const url=new URL(req.url)
      const owner=url.pathname===base+'owner'
      const books=url.pathname===base+'books' || (owner && url.searchParams.has('book'))
      const id=url.searchParams.get('book') || ''
      if(url.origin!==site || (!books && !owner && url.pathname!==base+'songs')) return reply({},404)
      if(owner) {
        const identity=await ctx.access?.getIdentity()
        if(!env.OWNER_EMAIL || identity?.email?.toLowerCase()!==env.OWNER_EMAIL.toLowerCase()) return reply({},403)
        if(req.method==='GET' && url.searchParams.has('login'))
          return Response.redirect(books ? site+'/books/?editBooks=1&book='+encodeURIComponent(id) : site+'/pursuits/?editSongs=1#guitar/song-grid',303)
      }
      const db=env.SONGBOOK
      if (books) return await notebook(req,db,owner,id)
      if(req.method==='GET') {
        const columns=owner?'s.song,s.personal,s.version':'s.song'
        const {results}=await db.prepare('SELECT '+columns+' FROM revisions s JOIN (SELECT id,MAX(version) v FROM revisions GROUP BY id) latest ON latest.id=s.id AND latest.v=s.version ORDER BY s.rowid DESC').all()
        return reply({owner,songs:results.map(row=>{
          const song=JSON.parse(row.song)
          if(owner) return {...song,personal:row.personal,version:row.version}
          return song.archived?{id:song.id,archived:true}:song
        })})
      }
      if(!owner || req.method!=='POST') return reply({},405)
      if(req.headers.get('Origin')!==site || req.headers.get('Content-Type')!=='application/json') return reply({},403)
      let entry
      try {
        const body=await req.text()
        check(body.length<=90000)
        entry=normalize(JSON.parse(body))
      } catch {return reply({},400)}
      const {song,personal,version}=entry
      const saved=await db.prepare(`INSERT INTO revisions(id,version,song,personal)
        SELECT ?,?,?,? WHERE COALESCE((SELECT MAX(version) FROM revisions WHERE id=?),0)=?
        RETURNING version`).bind(song.id,version+1,JSON.stringify(song),personal,song.id,version).first()
      return saved?reply({...song,personal,version:saved.version}):reply({},409)
    } catch { return reply({},503) }
  }
}
