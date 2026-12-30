// Listening laboratory. Recorded audio stays in memory; nothing is sent to a server.
const levels=['A1','A2','B1','B2','C1','C2'];
const kinds=['listen','dictation','shadow','speak'];
const arr=x=>Array.isArray(x)?x:[];
const str=x=>String(x??'').trim();
const cap=(n,max)=>Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
export function tokens(text){
 return str(text).normalize('NFC').toLocaleLowerCase('fr').replace(/[’‘]/g,"'").match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu)||[];
}
const loose=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'');
// Levenshtein alignment with accent-only edits separated from spelling differences.
// Not a semantic assessment; punctuation/case are ignored.
export function compareDictation(input,model){
 const a=tokens(input).slice(0,500),b=tokens(model).slice(0,500);
 const d=Array.from({length:b.length+1},()=>new Uint16Array(a.length+1));
 for(let i=0;i<=b.length;i++)d[i][0]=i;
 for(let j=0;j<=a.length;j++)d[0][j]=j;
 for(let i=1;i<=b.length;i++)for(let j=1;j<=a.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(b[i-1]===a[j-1]?0:1));
 let i=b.length,j=a.length;const changes=[];
 while(i||j){
  if(i&&j&&d[i][j]===d[i-1][j-1]+(b[i-1]===a[j-1]?0:1)){
   const expected=b[--i],actual=a[--j];changes.push({expected,actual,type:expected===actual?'match':loose(expected)===loose(actual)?'accent':'replace'});
  }else if(i&&d[i][j]===d[i-1][j]+1){changes.push({expected:b[--i],actual:'',type:'missing'});}
  else{changes.push({expected:'',actual:a[--j],type:'extra'});}
 }
 changes.reverse();const count=t=>changes.filter(x=>x.type===t).length;
 const errors=d[b.length][a.length];return {changes,errors,words:b.length,exact:count('match'),accents:count('accent'),missing:count('missing'),extra:count('extra'),replaced:count('replace'),accuracy:b.length?Math.max(0,Math.round(100*(1-errors/b.length))):0};
}
export function validateListening(source){
 const out={};if(!source||typeof source!=='object'||Array.isArray(source))return out;
 for(const [id,v] of Object.entries(source)){
  if(!/^LS-(A1|A2|B1|B2|C1|C2)-\d{2}$/.test(id)||!v||typeof v!=='object')continue;
  const steps={};for(const k of kinds)if(v.steps?.[k]===true)steps[k]=true;
  const entry={steps,attempts:cap(v.attempts,100000),last:Number.isFinite(v.last)?Math.max(0,Math.min(v.last,8640000000000000)):0};
  if(v.dictation&&typeof v.dictation==='object')entry.dictation={accuracy:cap(v.dictation.accuracy,100),errors:cap(v.dictation.errors,1000),words:cap(v.dictation.words,500)};
  if(v.comprehension&&typeof v.comprehension==='object'){const total=cap(v.comprehension.total,100);entry.comprehension={total,self:cap(v.comprehension.self,total)};}
  if(v.speaking&&typeof v.speaking==='object'){entry.speaking={};for(const key of ['clarity','accuracy','fluency'])if(Number.isFinite(v.speaking[key]))entry.speaking[key]=cap(v.speaking[key],4);}
  out[id]=entry;
 }
 return out;
}
export function recordStage(old,stage,result={},now=Date.now()){
 if(!kinds.includes(stage))throw Error('Unknown listening stage');
 const v=old||{steps:{},attempts:0,last:0};
 return {...v,steps:{...v.steps,[stage]:true},attempts:cap(v.attempts+1,100000),last:now,...(stage==='dictation'?{dictation:{accuracy:result.accuracy,errors:result.errors,words:result.words}}:stage==='listen'?{comprehension:{total:result.total,self:result.self}}:stage==='speak'?{speaking:result.speaking||{}}:{})};
}
export const unitComplete=v=>kinds.every(k=>v?.steps?.[k]===true);
export function linkedUnits(links,units,dayId){
 const valid=new Set(units.map(x=>x.id));return [...new Set(links.filter(x=>x.assignment_id===dayId&&valid.has(x.unit_id)).map(x=>x.unit_id))];
}
const E=(t,s='',c='')=>{const n=document.createElement(t);if(s!==''&&s!=null)n.textContent=String(s);if(c)n.className=c;return n;};
const add=(n,...children)=>{n.append(...children.filter(Boolean));return n;};
const button=(s,f,c='')=>{const b=E('button',s,c);b.type='button';b.addEventListener('click',f);return b;};
const link=(s,h)=>{const a=E('a',s);a.href=h;return a;};
const row=(...n)=>add(E('div','','row'),...n);
const panel=(...n)=>add(E('section','','panel'),...n);
const fr=(t,s)=>{const n=E(t,s,'fr');n.lang='fr';return n;};
function field(t,n){return add(E('label'),E('span',t,'lang-label'),n);}
function detail(t,...n){return add(E('details'),E('summary',t),...n);}
function model(u){
 const p=panel(E('h3','Comparative language bridge'));
 for(const [label,key,code] of [['French','french','fr'],['Natural Spanish','spanish','es'],['Natural English','english','en'],['Structural Spanish','spanish_bridge','es'],['Structural English','english_bridge','en']])if(u[key]){
  const t=E('p',u[key],code+(key.endsWith('bridge')?' bridge':''));t.lang=code;p.append(E('span',label,'lang-label'),t);
 }
 return p;
}
export function renderListening(ctx){
 const {view,units,unitId,getState,saveStage,loadAudio,isCurrent,registerCleanup}=ctx;
 const u=units.find(x=>x.id===unitId);
 view.append(E('h1','Listening & speaking'),E('p','Practise comprehension, dictation, shadowing and oral production. The supplied recordings are synthetic training speech, not independently reviewed native-speaker recordings.','muted'));
 if(!units.length){view.append(panel(E('p','Install the full v1.0 course to unlock 24 listening units and 72 MP3 recordings.'),link('Install course →','#install')));return;}
 if(!u){
  const filter=E('select');filter.setAttribute('aria-label','Listening level');
  for(const l of ['All levels',...levels]){const o=E('option',l);o.value=l;filter.append(o);}
  const list=E('div','','list');view.append(row(field('Level',filter)),list);
  function draw(){const state=getState();list.replaceChildren();for(const x of units.filter(x=>filter.value==='All levels'||filter.value===x.level)){
   const progress=Object.keys(state.details[x.id]?.steps||{}).length;list.append(link(x.level+' · '+x.title+' · '+progress+'/4'+(state.done[x.id]?' ✓':''),'#listen/'+encodeURIComponent(x.id)));
  }}
  filter.addEventListener('change',draw);draw();return;
 }
 const header=panel(row(link('← All units','#listen'),E('span',u.level,'eyebrow')),fr('h2',u.title));view.append(header);
 const nav=E('div','','listening-stages');nav.setAttribute('role','group');nav.setAttribute('aria-label','Listening exercise stages');
 const body=E('section','','panel listening-body');view.append(nav,body);
 let stage='listen',serial=0,disposed=false,saved=false,cleanupStage=()=>{};
 const active=()=>isCurrent()&&!disposed;
 registerCleanup(()=>{disposed=true;cleanupStage();});
 const names={listen:'1. Listen',dictation:'2. Dictation',shadow:'3. Shadow',speak:'4. Speak'};
 function tabs(){
  nav.replaceChildren();const progress=getState().details[u.id]?.steps||{};
  for(const k of kinds){const b=button(names[k]+(progress[k]?' ✓':''),()=>{stage=k;draw();});b.setAttribute('aria-pressed',String(k===stage));nav.append(b);}
 }
 function finish(result={}){
  if(!active()||saved)return;saved=true;saveStage(u.id,stage,result);tabs();
  const n=kinds.indexOf(stage);const msg=E('p',n===3?'Speaking practice saved.':'Stage saved.','notice');body.append(msg);
  if(n<3)body.append(button('Next stage →',()=>{stage=kinds[n+1];draw();},'primary'));
  else body.append(link('Back to all units →','#listen'));
 }
 async function player(kind,container,token,playback=.95){
  const path=u.audio?.[kind];if(!/^Audio\/[\w.-]+\.mp3$/.test(path||'')){container.append(E('p','Audio is unavailable for this unit.','notice'));return;}
  const a=E('audio');a.controls=true;a.preload='metadata';a.setAttribute('aria-label',kind+' French recording');
  const speed=E('select');speed.setAttribute('aria-label','Playback speed');for(const value of [.65,.8,.95,1,1.15,1.3]){const o=E('option',value+'×');o.value=String(value);o.selected=value===playback;speed.append(o);}
  a.playbackRate=playback;speed.addEventListener('change',()=>a.playbackRate=Number(speed.value));a.addEventListener('loadedmetadata',()=>a.playbackRate=Number(speed.value));
  const message=E('p','Loading recording…','muted');container.append(a,row(field('Speed',speed),button('Replay from start',()=>{a.currentTime=0;a.play().catch(()=>{});})),message);
  const previous=cleanupStage;let url='',release=false;cleanupStage=()=>{release=true;a.pause();a.removeAttribute('src');a.load();if(url.startsWith('blob:'))URL.revokeObjectURL(url);previous();};
  try{url=await loadAudio(path);if(release||!active()||token!==serial){if(url.startsWith('blob:'))URL.revokeObjectURL(url);return;}a.src=url;message.textContent='Synthetic recording · '+kind; a.addEventListener('error',()=>{message.textContent='Audio could not be played on this device.';});}
  catch(e){if(!release&&active())message.textContent='Unable to load audio: '+e.message;}
 }
 function recordWidget(container,token){
  const box=panel(E('h3','Optional: record yourself'),E('p','Record up to 90 seconds and listen back. Your microphone is used only after you press Record. The audio is not saved to progress or uploaded.','muted'));
  container.append(box);
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){box.append(E('p','Microphone recording is unavailable in this browser. Practise aloud instead.','muted'));return;}
  let stream=null,recorder=null,url='',timer=null,disposed=false,chunks=[],size=0;
  const msg=E('p','','muted');msg.setAttribute('role','status');const output=E('audio');output.controls=true;output.hidden=true;
  function releaseStream(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}}
  function stop(){clearTimeout(timer);if(recorder&&recorder.state!=='inactive')recorder.stop();releaseStream();stopButton.disabled=true;}
  const record=button('Record',async()=>{
   if(disposed||!active()||token!==serial)return;record.disabled=true;msg.textContent='Requesting microphone permission…';
   try{stream=await navigator.mediaDevices.getUserMedia({audio:true});if(disposed||!active()||token!==serial){releaseStream();return;}
    if(url){URL.revokeObjectURL(url);url='';}output.hidden=true;output.removeAttribute('src');chunks=[];size=0;
    recorder=new MediaRecorder(stream);recorder.addEventListener('dataavailable',e=>{if(disposed)return;size+=e.data.size;if(size>12*1024*1024){chunks=[];stop();return;}if(e.data.size)chunks.push(e.data);});
    recorder.addEventListener('stop',()=>{clearTimeout(timer);releaseStream();if(disposed)return;record.disabled=false;stopButton.disabled=true;if(!chunks.length){msg.textContent='No audio was recorded.';return;}url=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType||'audio/webm'}));output.src=url;output.hidden=false;msg.textContent='Recording ready for local playback.';chunks=[];});
    recorder.addEventListener('error',()=>{stop();record.disabled=false;msg.textContent='Recording failed. Try again or practise aloud.';});
    recorder.start(1000);stopButton.disabled=false;msg.textContent='Recording… (90-second maximum)';timer=setTimeout(stop,90000);
   }catch(e){releaseStream();if(!disposed){record.disabled=false;msg.textContent='Microphone unavailable: '+e.message;}}
  },'primary');
  const stopButton=button('Stop',stop);stopButton.disabled=true;box.append(row(record,stopButton),msg,output);
  const previous=cleanupStage;cleanupStage=()=>{disposed=true;stop();output.pause();output.removeAttribute('src');output.load();if(url)URL.revokeObjectURL(url);chunks=[];previous();};
 }
 function draw(){
  cleanupStage();cleanupStage=()=>{};const token=++serial;saved=false;tabs();body.replaceChildren();if(!active())return;
  const old=getState().details[u.id];if(old?.steps?.[stage])body.append(E('p','Previously practised. You can repeat this stage.','muted'));
  if(stage==='listen'){
   body.append(E('h2','Listen without the transcript'),E('p','Play the recording and answer the questions before comparing with the model.'));
   const chooser=E('select');chooser.setAttribute('aria-label','Recording type');for(const [v,t] of [['standard','Standard recording'],['slow','Slow recording']]){const o=E('option',t);o.value=v;chooser.append(o);}
   const area=E('div');body.append(field('Recording',chooser),area);const baseline=cleanupStage;
   const choose=()=>{cleanupStage();cleanupStage=baseline;area.replaceChildren();player(chooser.value,area,token,1);};chooser.addEventListener('change',choose);choose();
   const checks=[];for(const [i,q] of arr(u.questions).entries()){
    const section=E('div','','question');const input=E('textarea');input.rows=2;input.lang='fr';input.setAttribute('aria-label','Question '+(i+1)+' answer');input.placeholder='Your answer…';
    const check=E('input');check.type='checkbox';check.disabled=true;checks.push(check);
    const label=add(E('label'),check,document.createTextNode(' My answer was substantially correct'));
    const reveal=button('Compare with model',()=>{reveal.disabled=true;input.disabled=true;check.disabled=false;section.append(fr('p',q.answer),label);});
    section.append(fr('p',q.question),input,reveal);body.append(section);
   }
   body.append(detail('Reveal transcript after listening',fr('p',u.script)));
   const save=button('Save comprehension practice',()=>{if(checks.some(c=>c.disabled)){notice.textContent='Reveal and assess each model answer first.';return;}save.disabled=true;finish({total:checks.length,self:checks.filter(c=>c.checked).length});},'primary');
   const notice=E('p','','muted');notice.setAttribute('role','status');body.append(save,notice);
  }else if(stage==='dictation'){
   body.append(E('h2','Write what you hear'),E('p','Listen to the short excerpt, replay as needed, then compare your transcription.'));
   const area=E('div');body.append(area);player('dictation',area,token,1);
   const input=E('textarea');input.rows=4;input.lang='fr';input.maxLength=4000;input.spellcheck=false;input.autocomplete='off';input.setAttribute('aria-label','French dictation response');input.placeholder='Écrivez ce que vous entendez…';body.append(input);
   const feedback=E('div','','dictation-feedback');feedback.setAttribute('aria-live','polite');
   const check=button('Compare dictation',()=>{if(!str(input.value)){feedback.replaceChildren(E('p','Write a transcription before comparing.'));return;}const result=compareDictation(input.value,u.dictation);check.disabled=true;input.disabled=true;
    feedback.replaceChildren(E('h3','Text comparison · '+result.accuracy+'%'),E('p',result.errors+' word edits · '+result.accents+' accent-only difference(s). Case and punctuation ignored. This is not a proficiency score.','muted'),fr('p',u.dictation));
    const list=E('div','','dictation-diff');for(const x of result.changes){const n=E('span',x.type==='match'?x.expected:x.type==='missing'?'[missing: '+x.expected+']':x.type==='extra'?'[extra: '+x.actual+']':x.actual+' → '+x.expected,'diff-'+x.type);n.lang='fr';list.append(n);}feedback.append(list,button('Save dictation practice',()=>{finish(result);},'primary'));
   },'primary');body.append(check,feedback);
  }else if(stage==='shadow'){
   body.append(E('h2','Shadow the speaker'),E('p','Listen to a short segment, pause, and repeat aloud. Try slower playback first, then natural pace.'),fr('p',u.script));
   const area=E('div');body.append(area);player('standard',area,token,.8);recordWidget(body,token);
   body.append(button('Save shadowing practice',()=>finish(),'primary'));
  }else{
   body.append(E('h2','Speak spontaneously'),fr('p',u.oral_prompt),E('p','Respond aloud before opening the model. Then answer the follow-up as if speaking to a partner.','muted'));
   recordWidget(body,token);body.append(detail('Reveal model response',fr('p',u.oral_model)),fr('p',u.partner_followup),model(u));
   const ratings={};for(const [key,label] of [['clarity','Clarity'],['accuracy','Grammatical accuracy'],['fluency','Fluency']]){
    const s=E('select');s.setAttribute('aria-label',label);for(const [v,t] of [['','Not rated'],['1','1 · Difficult'],['2','2 · Developing'],['3','3 · Mostly comfortable'],['4','4 · Comfortable']]){const o=E('option',t);o.value=v;s.append(o);}
    s.addEventListener('change',()=>{if(s.value)ratings[key]=Number(s.value);else delete ratings[key];});body.append(field(label,s));
   }
   body.append(E('p','Optional self-ratings only. No automated pronunciation, CEFR or speech recognition score is generated.','muted'),button('Save speaking practice',()=>finish({speaking:ratings}),'primary'));
  }
 }
 draw();
}
