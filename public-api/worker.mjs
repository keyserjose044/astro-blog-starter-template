import { check, date, project, metadata } from './schema.mjs'
import { read } from './source.mjs'

// One complete, validated replacement per refresh. At current scale this is
// four year reads and roughly 48 monthly writes. No partial batch is visible.
export async function sync(db, source = read, now = Date.now()) {
  const meta = metadata(await source('meta'))
  const months = new Map()
  const seen = new Map()
  for (const year of meta.availableYears) {
    const rows = await source('year',year)
    check(Array.isArray(rows) && rows.length > 0 && rows.length <= 366)
    for (const raw of rows) {
      const row = project(raw,year)
      check(!seen.has(row.date) && row.date <= meta.dataThrough)
      seen.set(row.date,row.status)
      const period = row.date.slice(0,7)
      if (!months.has(period)) months.set(period,[])
      months.get(period).push(row)
    }
  }
  check(seen.size === meta.recordCount && seen.has(meta.dataThrough))
  const complete = [...seen.keys()].filter(d=>seen.get(d)==='complete').sort()
  check((complete.at(-1) ?? null) === meta.latestCompleteDate)
  const words = (await source('lifetime')).diaryWords
  check(typeof words === 'number' || typeof words === 'string' && /^(?:\d+|\d{1,3}(?:,\d{3})+)(?: words)?$/.test(words))
  const total = Number(String(words).replaceAll(',','').replace(/ words$/,''))
  check(Number.isSafeInteger(total) && total >= 0)
  check(JSON.stringify(metadata(await source('meta'))) === JSON.stringify(meta))
  const batch = [db.prepare('DELETE FROM public_months')]
  for (const [period,days] of months) {
    days.sort((a,b)=>a.date.localeCompare(b.date))
    batch.push(db.prepare('INSERT INTO public_months VALUES (?,?)').bind(period,JSON.stringify(days)))
  }
  batch.push(db.prepare('INSERT OR REPLACE INTO public_state VALUES (1,?,?,?)')
    .bind(JSON.stringify(meta),total,now))
  await db.batch(batch)
}

function json(data, status=200) {
  return Response.json(data,{status,headers:{
    'Access-Control-Allow-Origin':'*',
    'Cache-Control':status===200?'public, max-age=60':'no-store',
    'X-Content-Type-Options':'nosniff'
  }})
}
export async function serve(req,db) {
  const url = new URL(req.url)
  if (url.pathname !== '/v1/archive') return json({error:'Unknown path'},404)
  if (req.method !== 'GET') return json({error:'GET only'},405)
  const p = url.searchParams
  const view = p.get('view')
  const args = new Map([['meta',[]],['lifetime',[]],['year',['year']],['day',['date']],['same-date',['month','day']]]).get(view)
  const bad = () => json({error:'Invalid query'},400)
  if (!args || [...p].length !== args.length+1 || !args.every(k=>p.has(k))) return bad()
  const state = await db.prepare('SELECT * FROM public_state WHERE id=1').first()
  if (!state || Date.now()-state.checked > 36*3600000) return json({error:'Archive unavailable'},503)
  const meta = JSON.parse(state.metadata)
  if (view==='meta') return json(meta)
  if (view==='lifetime') return json({diaryWords:state.diary_words})
  let query, match
  if (view==='year') {
    const y = p.get('year')
    if (!/^20\d\d$/.test(y) || !meta.availableYears.includes(+y)) return bad()
    query = db.prepare('SELECT days FROM public_months WHERE period BETWEEN ? AND ? ORDER BY period').bind(y+'-01',y+'-12')
  } else if (view==='day') {
    match = p.get('date')
    if (!date(match)) return bad()
    query = db.prepare('SELECT days FROM public_months WHERE period=?').bind(match.slice(0,7))
  } else {
    if (!args.every(k=>/^\d{1,2}$/.test(p.get(k)))) return bad()
    match = args.map(k=>p.get(k).padStart(2,'0')).join('-')
    if (!date('2000-'+match)) return bad()
    query = db.prepare('SELECT days FROM public_months WHERE substr(period,6)=? ORDER BY period').bind(match.slice(0,2))
  }
  const rows = (await query.all()).results.flatMap(r=>JSON.parse(r.days))
  if (view==='day') {
    const row = rows.find(r=>r.date===match)
    return row ? json(row) : json({error:'Day unavailable'},404)
  }
  return json(match ? rows.filter(r=>r.date.endsWith(match)) : rows)
}
export default {
  async fetch(req,env) {
    try { return await serve(req,env.PUBLIC_DB) }
    catch { return json({error:'Archive unavailable'},503) }
  },
  async scheduled(event,env) {
    try {
      const now = event.scheduledTime
      const last = await env.PUBLIC_DB.prepare('SELECT checked FROM public_state WHERE id=1').first()
      const cycle = t => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',
        year:'numeric',month:'2-digit',day:'2-digit'}).format(t-4*3600000)
      if (!last || cycle(now)!==cycle(last.checked)) await sync(env.PUBLIC_DB,read,now)
    } catch { throw new Error('Public sync failed. Retry on next hourly trigger.') }
  }
}
