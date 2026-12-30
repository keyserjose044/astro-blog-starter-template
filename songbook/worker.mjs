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
export default {
  async fetch(req,env,ctx) {
    try {
      const url=new URL(req.url)
      const owner=url.pathname===base+'owner'
      if(url.origin!==site || (!owner && url.pathname!==base+'songs')) return reply({},404)
      if(owner) {
        const identity=await ctx.access?.getIdentity()
        if(!env.OWNER_EMAIL || identity?.email?.toLowerCase()!==env.OWNER_EMAIL.toLowerCase()) return reply({},403)
        if(req.method==='GET' && url.searchParams.has('login'))
          return Response.redirect(site+'/pursuits/?editSongs=1#guitar/song-grid',303)
      }
      const db=env.SONGBOOK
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
