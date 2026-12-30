import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './worker.mjs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
export const env={OWNER_EMAIL:'owner@example.test',SONGBOOK:{
  prepare(sql) {
    const stmt=db.prepare(sql)
    return {all:()=>({results:stmt.all()}),bind:(...args)=>({first:()=>stmt.get(...args)})}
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
