// Read the supplied LLZ content ZIP locally. No upload or external dependency.
const PREFIX='public/french-data/';
const DB='llz-french-course-v1';
const MAX_ZIP=30*1024*1024, MAX_RAW=96*1024*1024, MAX_ENTRY=16*1024*1024;
const decoder=new TextDecoder('utf-8',{fatal:true});
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function verifyBytes(bytes,item,path){if(bytes.length!==item.size||crc32(bytes)!==item.crc)throw Error('Corrupt course asset: '+path);return bytes;}
const safePath=p=>typeof p==='string'&&p.length<300&&/^[\w.-]+(?:\/[\w.-]+)*$/.test(p)&&!p.split('/').some(s=>s==='.'||s==='..');
function openDB(){
 return new Promise((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('pack'))request.result.createObjectStore('pack');};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
}
async function storage(mode,fn){
 const db=await openDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('pack',mode),req=fn(tx.objectStore('pack'));tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||new Error('Course storage interrupted.'));});}finally{db.close();}
}
export const savedPack=()=>storage('readonly',s=>s.get('current'));
export const persistPack=blob=>storage('readwrite',s=>s.put(blob,'current'));
export const removePack=()=>storage('readwrite',s=>s.delete('current'));
export async function openPack(blob){
 if(!(blob instanceof Blob)||blob.size>MAX_ZIP||blob.size<22)throw Error('Select the LLZ French Academy content ZIP (under 30 MB).');
 const bytes=new Uint8Array(await blob.arrayBuffer()),v=new DataView(bytes.buffer),end=bytes.length;
 const u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 let e=-1;for(let i=end-22;i>=Math.max(0,end-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===end){e=i;break;}
 if(e<0||u16(e+4)!==0||u16(e+6)!==0||u16(e+8)!==u16(e+10))throw Error('Unsupported or invalid ZIP directory.');
 const count=u16(e+10),centralSize=u32(e+12),start=u32(e+16);if(count>1000||start+centralSize>e)throw Error('Invalid course ZIP index.');
 const map=new Map();let rawTotal=0,i=start;
 for(let k=0;k<count;k++){
  if(i+46>e||u32(i)!==0x02014b50)throw Error('Invalid ZIP entry.');
  const flags=u16(i+8),method=u16(i+10),crc=u32(i+16),compressed=u32(i+20),size=u32(i+24),nl=u16(i+28),xl=u16(i+30),cl=u16(i+32),offset=u32(i+42);
  if(i+46+nl+xl+cl>e)throw Error('Invalid ZIP name.');
  const name=decoder.decode(bytes.subarray(i+46,i+46+nl));i+=46+nl+xl+cl;
  if(name.endsWith('/')||!name.startsWith(PREFIX))continue;
  const path=name.slice(PREFIX.length);if(!safePath(path)||map.has(path)||flags&1||![0,8].includes(method)||size>MAX_ENTRY)throw Error('Unsupported course ZIP asset: '+name);
  rawTotal+=size;if(rawTotal>MAX_RAW||offset+30>start||u32(offset)!==0x04034b50)throw Error('Course ZIP exceeds limits or is invalid.');
  const pos=offset+30+u16(offset+26)+u16(offset+28);if(pos+compressed>start)throw Error('Invalid ZIP asset offset.');
  map.set(path,{pos,compressed,size,method,crc});
 }
 async function read(path){
  const item=map.get(path);if(!item)throw Error('Missing course asset: '+path);
  const input=bytes.subarray(item.pos,item.pos+item.compressed);if(item.method===0)return verifyBytes(input,item,path);
  let stream;try{stream=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate-raw'));}catch{throw Error('ZIP extraction is not supported in this browser. Try an updated Chrome, Edge or Firefox.');}
  const reader=stream.getReader(),chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>item.size||size>MAX_ENTRY){await reader.cancel();throw Error('Course asset expands beyond declared size.');}chunks.push(value);}}finally{reader.releaseLock();}
  if(size!==item.size)throw Error('Course asset size mismatch.');
  const result=new Uint8Array(size);let at=0;for(const c of chunks){result.set(c,at);at+=c.length;}return verifyBytes(result,item,path);
 }
 const json=async path=>JSON.parse(decoder.decode(await read(path)));
 const manifest=await json('manifest.json');
 if(manifest.schema!==1||!Array.isArray(manifest.chapters)||!Array.isArray(manifest.references)||!manifest.datasets||!manifest.counts)throw Error('This ZIP is not an LLZ French course content pack.');
 const expected={chapters:66,appendices:50,vocabulary:11957,days:730,audio:72,exercises:2371,verbs:26983,listening:24,assessments:210,idioms:2016,falseFriends:888};
 for(const [k,n] of Object.entries(expected))if(manifest.counts[k]!==n)throw Error('Unexpected v1.0 count: '+k);
 if(manifest.chapters.length!==66||manifest.references.length!==50||[...map.keys()].filter(k=>/^Audio\/.+\.mp3$/.test(k)).length!==72)throw Error('Course asset inventory is incomplete.');
 for(const p of [...manifest.chapters.map(x=>x.path),...manifest.references.map(x=>x.path),...Object.values(manifest.datasets),...Object.values(manifest.additionalDatasets||{})])if(!safePath(p)||!map.has(p))throw Error('Missing or invalid course asset: '+p);
 return {manifest,json,paths:[...map.keys()],blob:async(path,type)=>new Blob([await read(path)],{type})};
}

export async function verifyPack(pack,notify=()=>{}){
 const m=pack.manifest,paths=pack.paths||[];
 const expected={vocabulary:11957,curriculum:730,exercises:2371,listening:24,assessments:210,verbs:26983,idioms:2016,falseFriends:888};
 // Validate the real rows, not just the manifest's claimed counts.
 for(const [bank,count] of Object.entries(expected)){
  notify('Checking '+bank+'…');
  const value=await pack.json(m.datasets[bank]),rows=bank==='curriculum'?value.days:value;
  if(!Array.isArray(rows)||rows.length!==count)throw Error('Unexpected '+bank+' record count.');
  const ids=new Set(rows.map(r=>r.ID||r.id));
  if(ids.size!==count||ids.has(undefined)||ids.has(''))throw Error('Duplicate or missing '+bank+' IDs.');
  if(bank==='listening')for(const unit of rows)for(const type of ['standard','slow','dictation'])if(!paths.includes(unit.audio?.[type]))throw Error('Missing recording '+unit.id+' / '+type);
 }
 // Check every packaged course asset, including content not opened during initial use.
 for(let i=0;i<paths.length;i++){
  const path=paths[i];if(i%10===0)notify('Verifying assets '+(i+1)+' / '+paths.length+'…');
  await pack.blob(path,'application/octet-stream');
 }
 return {assets:paths.length,edition:m.edition};
}
