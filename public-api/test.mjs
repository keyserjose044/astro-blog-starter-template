import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import worker, { sync } from './worker.mjs'

const sql = new DatabaseSync(':memory:')
sql.exec(readFileSync(new URL('./migrations/0001_public_archive.sql',import.meta.url),'utf8'))
const db = {
  prepare(statement) {
    const q = sql.prepare(statement)
    let args = []
    return {
      bind(...values) { args=values; return this },
      first:()=>q.get(...args), all:()=>({results:q.all(...args)}), run:()=>q.run(...args)
    }
  },
  batch(statements) {
    sql.exec('BEGIN')
    try { statements.forEach(s=>s.run()); sql.exec('COMMIT') }
    catch(e) { sql.exec('ROLLBACK'); throw e }
  }
}
const api = (query,method='GET')=>worker.fetch(new Request('https://example.org/v1/archive?view='+query,{method}),{PUBLIC_DB:db})
const row = (date,status='complete')=>({
  date,status,day:'Th',schemaVersion:1,dayEvent:'unclassified',
  sleep:{hours:7,napHours:null,category:null}, weather:{highF:null,lowF:null,flags:[]},
  food:{breakfastType:null,lunchType:null,dinnerType:null},diary:{words:100},
  work:{hours:0,category:null},hobbies:{bibleChapter:null,dictionaryPage:30,
    languageMinutes:null,runningMiles:null,treadmillMinutes:null,treadmillMiles:null,
    totalDistanceMiles:null,guitarMinutes:0,danceMinutes:null},
  audiobook:{title:null,started:false,timestamp:null,minutes:null},
  public:{summary:'OMIT',sleepTime:'OMIT'}
})
const meta = {schemaVersion:1,availableYears:[2024,2025],updatedAt:null,
  latestCompleteDate:'2024-02-29',dataThrough:'2025-02-28',timeZone:'America/Chicago',
  recordCount:3,supportedMetrics:['sleepHours']}
const source = (view,y)=>view==='meta'?meta:view==='lifetime'?{diaryWords:'1,234',other:'OMIT'}:
  y===2024?[row('2024-02-29'),row('2024-02-28')]:[row('2025-02-28','partial')]
test('before initial sync and after expiry, fail closed',async()=>{
  assert.equal((await api('meta')).status,503)
  await sync(db,source,1)
  assert.equal((await api('meta')).status,503)
})
test('idempotent refresh, calendar views, earlier diary totals and omitted prose',async()=>{
  await sync(db,source)
  await sync(db,source)
  assert.equal((await (await api('meta')).json()).recordCount,3)
  assert.deepEqual(await (await api('lifetime')).json(),{diaryWords:1234})
  const rows=await (await api('year&year=2024')).json()
  assert.equal(rows[0].date,'2024-02-28')
  assert.equal(rows[0].work.hours,0)
  assert.equal(rows[0].sleep.napHours,null)
  assert(!sql.prepare('SELECT days FROM public_months').all().some(m=>m.days.includes('OMIT')))
  assert.equal((await (await api('day&date=2025-02-28')).json()).status,'partial')
  assert.equal((await (await api('same-date&month=2&day=28')).json()).length,2)
  assert.equal((await (await api('same-date&month=2&day=29')).json()).length,1)
})
test('invalid and write requests',async()=>{
  for (const q of ['day&date=2025-02-29','meta&view=meta','year&year=abc','meta&x=y','same-date&month=4&day=31','unknown'])
    assert.equal((await api(q)).status,400)
  assert.equal((await api('meta','POST')).status,405)
})
test('schema drift and incomplete feeds preserve prior data',async()=>{
  for (const alter of [rows=>rows.pop(),rows=>rows[0].diary.text='OMIT',rows=>rows[0].date=rows[1].date]) {
    await assert.rejects(sync(db,(v,y)=>{
      const value=source(v,y)
      if(y===2024) alter(value)
      return value
    }))
  }
  assert.equal((await (await api('year&year=2024')).json()).length,2)
})
test('transaction rollback on failed insert',async()=>{
  sql.exec("CREATE TRIGGER fail BEFORE INSERT ON public_months BEGIN SELECT RAISE(ABORT,'test'); END")
  await assert.rejects(sync(db,source))
  assert.equal((await api('day&date=2024-02-29')).status,200)
})
