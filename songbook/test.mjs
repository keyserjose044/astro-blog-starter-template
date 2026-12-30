import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './worker.mjs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
export const env={OWNER_EMAIL:'owner@example.test',SONGBOOK:{
  prepare(sql) {
    const stmt=db.prepare(sql)
    return {run:()=>stmt.run(),first:()=>stmt.get(),all:()=>({results:stmt.all()}),bind:(...args)=>({first:()=>stmt.get(...args)})}
  }
}}
const origin='https://lifeloggerz.com'
const call=(path,data,email=env.OWNER_EMAIL,source=origin)=>worker.fetch(new Request(origin+'/api/songbook/'+path,
  data?{method:'POST',headers:{Origin:source,'Content-Type':'application/json'},body:JSON.stringify(data)}:{}),
  env,{access:email?{getIdentity:()=>({email})}:undefined})
const song={id:'demo',version:0,title:'Test',genre:'Flamenco',status:'Future queue',capo:null,
  learned:'',tuning:'',notes:'',artist:'',chords:'',archived:false,personal:'private text',resources:[]}
assert.equal((await call('owner',song,null)).status,403)
assert.equal((await call('owner',song,'other@example.test')).status,403)
assert.equal((await call('owner',song,env.OWNER_EMAIL,'https://example.test')).status,403)
assert.equal((await call('songs',song)).status,405)
assert.equal((await call('owner',{...song,resources:[{url:'javascript:alert(1)'}]})).status,400)
assert.equal((await call('owner',song)).status,200)
assert.equal((await call('owner',song)).status,409)
assert.equal((await (await call('owner')).json()).songs[0].personal,song.personal)
assert.equal((await (await call('songs')).text()).includes('private text'),false)
assert.equal((await call('owner',{...song,version:1,archived:true})).status,200)
assert.deepEqual((await (await call('songs')).json()).songs,[{id:'demo',archived:true}])
db.exec('DELETE FROM revisions')

const path='owner?book=123'
const book={version:0,published:false,personal:'private diary',content:{summary:'draft',images:[]}}
assert.equal((await call(path,book,null)).status,403)
assert.equal((await call(path,book,'someone@example.test')).status,403)
assert.equal((await call(path,book,env.OWNER_EMAIL,'https://other.example')).status,403)
assert.equal((await call('books?book=123',book)).status,405)
assert.equal((await call(path,book)).status,200)
assert.equal((await call(path,book)).status,409)
assert.deepEqual(await (await call('books?book=123')).json(),{id:'123',content:{}})
assert.equal((await (await call(path)).json()).personal,book.personal)
assert.equal((await call(path,{...book,version:1,published:true})).status,200)
const visible=await (await call('books?book=123')).json()
assert.equal(visible.content.summary,'draft')
assert(!JSON.stringify(visible).includes('private diary'))
assert.equal((await call(path,{...book,version:2,content:{images:[{src:'javascript:alert(1)',caption:''}]}})).status,400)
assert.equal((await call(path,{...book,version:2})).status,200)
assert.deepEqual(await (await call('books?book=123')).json(),{id:'123',content:{}})

const details={images:[],place:'Village',period:'1930s',themes:'Belonging',keywords:'home',
  quotes:[{label:'Chapter 1',text:'First passage'},{label:'12:00',text:'Second passage'}],
  characters:[{label:'Narrator',text:'Witness'}],chapters:[{label:'Prologue',text:'Opens at home'}]}
assert.equal((await call(path,{...book,version:3,content:details})).status,200)
const stored=(await (await call(path)).json()).content
for (const key of Object.keys(details)) assert.deepEqual(stored[key],details[key])
assert.equal((await call(path,{...book,version:4,content:{...details,quotes:[{label:'Missing',text:''}]}})).status,400)
db.exec('DELETE FROM book_notes')
