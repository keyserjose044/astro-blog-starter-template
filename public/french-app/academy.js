import { guidedLesson } from './guided.js';
import { createEncyclopedia } from './encyclopedia.js';
import { openPack, savedPack, persistPack, removePack } from './course-pack.js';
import { readingLayout, chapterGroups, lastRead } from './reader.js';
// French Through Two Languages: static, ID-driven, browser-local learning lab.
// No private Archive reads or writes; no learner data is transmitted.
const root = document.querySelector('#academy');
const view = document.querySelector('#view');
const status = document.querySelector('#course-status');
const base = root.dataset.base;
const dataRoot = base + 'french-data/';
const storageKey = 'llz.french.progress.v1';
const blank = () => ({schema:1, days:{}, chapters:{}, cards:{}, exercises:{}, listening:{}, bookmarks:{}, sessions:{}});
let state = blank(), persistent = true, generation = 0;
try {
  const saved = localStorage.getItem(storageKey);
  if(saved) state = validated(JSON.parse(saved));
} catch { persistent=false; }
function validated(obj) {
  if(!obj || obj.schema!==1) throw Error('Unsupported progress format.');
  const out=blank();
  for(const key of ['days','chapters','cards','exercises','listening','bookmarks']){
    const source=obj[key];
    if(!source || typeof source!=='object' || Array.isArray(source)) continue;
    for(const [id,val] of Object.entries(source)){
      if(!/^[\w.-]{1,100}$/.test(id) || ['__proto__','constructor','prototype'].includes(id)) continue;
      if(key==='cards'){
        if(val && typeof val==='object' && Number.isFinite(val.due) && val.due>=0 && Number.isInteger(val.interval) && val.interval>=0 && val.interval<=365) out.cards[id]={due:val.due,interval:val.interval};
      } else if(val===true) out[key][id]=true;
    }
  }
  if(obj.sessions&&typeof obj.sessions==='object'&&!Array.isArray(obj.sessions)){
    for(const [id,r] of Object.entries(obj.sessions)){
      if(!/^[\w.-]{1,100}$/.test(id)||['__proto__','constructor','prototype'].includes(id)||!r||typeof r!=='object')continue;
      const outRecord={};
      for(const mode of ['full','quick']){
        const x=r[mode];if(!x||typeof x!=='object')continue;
        const n=k=>Number.isFinite(x[k])?Math.max(0,Math.min(86400,Math.floor(x[k]))):0;
        outRecord[mode]={seconds:n('seconds'),done:n('done'),total:n('total'),recall:n('recall'),again:n('again'),skipped:n('skipped'),requiredSkipped:n('requiredSkipped'),graded:n('graded'),missing:n('missing'),complete:x.complete===true};
      }
      out.sessions[id]=outRecord;
    }
  }
  return out;
}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(state));persistent=true;}catch{persistent=false;}}
function el(tag, text='', cls=''){const n=document.createElement(tag); if(text!==''&&text!=null)n.textContent=String(text);if(cls)n.className=cls;return n;}
function add(parent,...nodes){parent.append(...nodes.filter(Boolean));return parent;}
function link(text,href,cls=''){const n=el('a',text,cls);n.href=href;return n;}
function btn(text,fn,cls=''){const n=el('button',text,cls);n.type='button';n.addEventListener('click',fn);return n;}
function panel(...nodes){return add(el('section','','panel'),...nodes);}
function row(...nodes){return add(el('div','','row'),...nodes);}
function field(label,control){const n=el('label');n.append(el('span',label,'lang-label'),control);return n;}
function heading(title,desc){add(view,el('h1',title),desc?el('p',desc,'muted'):null);}
function notice(t){return el('p',t,'notice');}
function stat(n,label){return panel(el('div',n,'stat'),el('div',label,'muted'));}
function language(label,code,value,bridge=false){const n=el('div','','result');const t=el('div',value,code+(bridge?' bridge':''));t.lang=code==='fr'?'fr':code==='es'?'es':'en';add(n,el('span',label,'lang-label'),t);return n;}
function comparison(fr,es,en){return panel(language('French','fr',fr),language('Spanish','es',es),language('English','en',en));}
function details(label,...content){return add(el('details'),el('summary',label),...content);}
function mark(key,id,text){const b=btn(state[key][id]?'✓ '+text:text,()=>{if(state[key][id])delete state[key][id];else state[key][id]=true;save();b.textContent=state[key][id]?'✓ '+text:text;b.setAttribute('aria-pressed',String(!!state[key][id]));});b.setAttribute('aria-pressed',String(!!state[key][id]));return b;}
const demoV=[
 {ID:'demo-v1',French:'Je tiens à toi.',Spanish:'Me importas.',English:'I care about you.',Category:'Expressions','Usage / frame / trap':'tenir à + person'},
 {ID:'demo-v2',French:'à cet égard',Spanish:'a este respecto',English:'in this regard',Category:'Connectors'},
 {ID:'demo-v3',French:'avoir la pêche',Spanish:'estar lleno de energía',English:'to feel full of energy',Category:'Idioms'},
 {ID:'demo-v4',French:'le béton',Spanish:'el concreto',English:'concrete',Category:'Engineering'},
 {ID:'demo-v5',French:'Tu me manques.',Spanish:'Me haces falta.',English:'I miss you.',Category:'Constructions'}
];
const demoDay={id:'demo-day',date:'2027-01-01',week:1,level_band:'A1/A2',theme:'Baseline and introductions',minutes:45,busy_day_minimum_minutes:10,chapter_ids:['demo-chapter'],study:'Read a short lesson, then recall three French expressions from Spanish and English.',listening:'Listen to a level-appropriate authentic clip and shadow a short segment.',production:'Introduce yourself in French for 60–120 seconds.',vocabulary_ids:['demo-v1','demo-v2','demo-v5'],recognition_vocabulary_ids:['demo-v3'],exercise_ids:['demo-w1'],notes:'For a busy day: recall, listen and speak for 10 minutes.'};
const demoManifest={edition:'Preview',chapters:[{id:'demo-chapter',title:'Three languages, one starting point',demo:true}],references:[],datasets:{},counts:{chapters:66,appendices:50,vocabulary:11957,days:730,audio:72},preview:true};
const demoText='# Three languages, one starting point\n\nEnglish and Spanish offer different bridges into French. Start with the French construction, compare the meanings, then practise retrieving it without translating.\n\n## Example\n\n**French:** Tu me manques.\n\n**Natural Spanish:** Me haces falta.\n\n**Natural English:** I miss you.\n\n**Structural English:** ≈ You are missing to me.\n\nThe Spanish pattern helps reveal the grammatical roles. The structural approximation is not a model of idiomatic English.';
const demoExercises=[{ID:'demo-w1',Prompt:'Translate naturally into French: I miss you.','Model answer':'Tu me manques.','Explanation / review':'The person missed is the French subject.'}];
let manifest=demoManifest, localPack=null;
const cache=new Map();
let audioUrls=[];
async function getJson(path){
 if(typeof path!=='string'||!path||path.includes('..')||path.startsWith('/')||/^[a-z]+:/i.test(path))throw Error('Invalid course asset.');
 if(!cache.has(path))cache.set(path,(localPack?localPack.json(path):fetch(dataRoot+path,{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Course asset unavailable: '+path);return r.json();})).catch(e=>{cache.delete(path);throw e;}));
 return cache.get(path);
}
async function data(name){
 if(manifest.preview){
  if(name==='vocabulary')return demoV;
  if(name==='curriculum')return {days:[demoDay]};
  if(name==='exercises')return demoExercises;
  return [];
 }
 const p=manifest.datasets[name]; if(!p)return [];
 return getJson(p);
}
function validManifest(m){return m&&m.schema===1&&Array.isArray(m.chapters)&&Array.isArray(m.references)&&m.datasets&&m.counts;}
function updateStatus(){
 status.textContent=manifest.preview?'Foundation preview · sample data only. Install the full course ZIP to unlock the textbook.':'Course '+manifest.edition+' · '+(localPack?'Local content pack':'Hosted content')+' · Personal-learning edition; independent proofreading pending.';
 if(!persistent)status.textContent+=' Local progress storage may be unavailable.';
}
async function boot(){
 try{const blob=await savedPack();if(blob){localPack=await openPack(blob);manifest=localPack.manifest;}}catch{}
 if(!localPack){try{const m=await getJson('manifest.json');if(validManifest(m))manifest=m;}catch{}}
 updateStatus();
 await render();
}
function installation(){
 heading('Course content','Install the complete French learning package on this device. Your file is read locally; it is not uploaded.');
 const input=el('input');input.type='file';input.accept='.zip,application/zip,application/x-zip-compressed';input.setAttribute('aria-label','Select French academy content ZIP');
 const message=el('p','','muted');message.setAttribute('role','status');
 const install=btn('Install course',async()=>{
  const file=input.files?.[0];if(!file){message.textContent='Choose the LLZ French Academy content ZIP first.';return;}
  install.disabled=true;message.textContent='Checking the content pack…';
  try{const pack=await openPack(file);await persistPack(file);localPack=pack;manifest=pack.manifest;cache.clear();updateStatus();location.hash='#learn';}
  catch(e){message.textContent='Unable to install: '+e.message;install.disabled=false;}
 },'primary');
 view.append(panel(el('h2',localPack?'Full course installed on this device':manifest.preview?'Full course not installed':'Hosted course available'),el('p','Choose LLZ_French_Academy_v1.0_Content_Pack.zip from your Downloads. This installs the original chapters, vocabulary, curriculum, reference data and audio. It does not change your progress.'),field('Course content ZIP',input),row(install),message));
 if(localPack)view.append(panel(el('h2','Manage local course'),btn('Remove local content',async()=>{if(!confirm('Remove the downloaded textbook from this browser? Study progress will be retained.'))return;try{await removePack();location.reload();}catch(e){message.textContent=e.message;}}),el('p','Browser storage may be cleared by the device. Keep the original ZIP and export your study progress regularly.','muted')));
}
const normalize=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[’]/g,"'");
const dateLocal=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const idOf=r=>r.ID||r.id||r['Rule ID']||'';
function byId(rows){return new Map(rows.map(r=>[idOf(r),r]));}
function chooseDay(days,id){return days.find(d=>d.id===id)||days.find(d=>d.date===dateLocal())||days.find(d=>!state.days[d.id])||days[0];}
function langFor(s){const a=normalize(s);return /french|francais/.test(a)?'fr':/spanish|espanol/.test(a)?'es':/english|anglais/.test(a)?'en':'';}
function tagLang(n,l){if(l){n.classList.add(l);n.lang=l;}return n;}
function dayHref(id){return '#learn/'+encodeURIComponent(id);}
function readerHref(type,id){return '#'+type+'/'+encodeURIComponent(id);}
function exerciseCard(x){
 const id=idOf(x), a=el('div','','question');add(a,el('p',x.Prompt||x.prompt||x.question||'Exercise'),details('Reveal model answer',el('p',x['Model answer']||x['Model answer or scoring']||x.answer||'See reference.'),el('p',x['Explanation / review']||x.explanation||'','muted')),mark('exercises',id,'Practised'));return a;
}
const draftKey=(id,mode)=>'llz.french.guided.v1.'+mode+'.'+id;
function getDraft(id,mode){try{return JSON.parse(localStorage.getItem(draftKey(id,mode)));}catch{return null;}}
function putDraft(id,mode,value){try{localStorage.setItem(draftKey(id,mode),JSON.stringify(value));}catch{}}
async function session(id,mode,token){
 const [c,v,w]=await Promise.all([data('curriculum'),data('vocabulary'),data('exercises')]);if(token!==generation)return;
 const day=chooseDay(c.days||[],id);if(!day){heading('Guided lesson');view.append(notice('No daily assignments are installed.'));return;}
 guidedLesson({view,day,resources:{vocabulary:v,exercises:w,chapters:manifest.chapters},mode,load:()=>getDraft(day.id,mode),save:value=>putDraft(day.id,mode,value),grade,markExercise:id=>{state.exercises[id]=true;save();},isCurrent:()=>token===generation,
 finish:result=>{state.sessions[day.id]??={};state.sessions[day.id][mode]=result;if(mode==='full'&&result.complete&&!result.requiredSkipped&&!result.missing)state.days[day.id]=true;save();}});
}
async function learn(id,token){
 const [c,v,w]=await Promise.all([data('curriculum'),data('vocabulary'),data('exercises')]);if(token!==generation)return;
 const days=c.days||[], day=chooseDay(days,id); if(!day){heading('Today');view.append(notice('No daily assignments installed.'));return;}
 const index=days.indexOf(day), vm=byId(v), wm=byId(w), cm=new Map(manifest.chapters.map(x=>[x.id,x]));
 const hero=add(el('section','','hero'),el('div','YOUR LEARNING PLAN · '+day.level_band,'eyebrow'),el('h1',day.theme),el('p','Day '+(index+1)+' · '+day.date+' · '+day.minutes+' min'),row(index>0?link('← Previous',dayHref(days[index-1].id)):null,index<days.length-1?link('Next →',dayHref(days[index+1].id)):null,mark('days',day.id,'Mark day complete')));
 const select=el('select');days.forEach((d,i)=>{const o=el('option','Day '+(i+1)+' · '+d.theme+' · '+d.date);o.value=d.id;o.selected=d.id===day.id;select.append(o);});select.addEventListener('change',()=>location.hash=dayHref(select.value));hero.append(field('Jump to an assignment',select));view.append(hero);
 const sessionLinks=panel(el('h2','Study in guided mode'),el('p','Work through today’s assignment in small steps. Return at any time to resume.'));
 for(const [mode,label] of [['full','Start full lesson'],['quick','10-minute quick session']]){
   const saved=getDraft(day.id,mode);const a=link(saved&&Object.keys(saved.results||{}).length?'Resume '+(mode==='full'?'full lesson':'quick session'):label,'#session/'+encodeURIComponent(day.id)+'/'+mode,'guided-start '+(mode==='full'?'guided-primary':''));
   sessionLinks.append(a);
 }
 if(state.sessions[day.id]?.quick)sessionLinks.append(el('p','Short session saved. Full-day completion remains separate.','muted'));
 view.append(sessionLinks);

 const summary=panel(el('h2','Today’s session'),el('p',day.study),el('h3','Listening'),el('p',day.listening),el('h3','Speaking / writing'),el('p',day.production),el('p',day.notes,'muted'));view.append(summary);
 const chapters=panel(el('h2','Read'));const list=el('div','','list');for(const id of day.chapter_ids||[]){const ch=cm.get(id);if(ch)list.append(link(ch.title,readerHref('chapter',id)));}chapters.append(list);view.append(chapters);
 const active=panel(el('h2','Active vocabulary'));for(const id of day.vocabulary_ids||[]){const r=vm.get(id);if(r)active.append(comparison(r.French,r.Spanish,r.English),row(mark('bookmarks',id,'Save for review')));}active.append(link('Practise these words →','#practice/'+encodeURIComponent(day.id)));view.append(active);
 const optional=panel(el('h2','Optional recognition'));for(const id of day.recognition_vocabulary_ids||[]){const r=vm.get(id);if(r)optional.append(comparison(r.French,r.Spanish,r.English));}view.append(optional);
 const exercises=panel(el('h2','Assigned workbook'));for(const id of day.exercise_ids||[]){const x=wm.get(id);if(x)exercises.append(exerciseCard(x));}view.append(exercises);
 view.append(panel(el('h2','10-minute fallback'),el('p','Recall for 3 minutes, listen for 3, produce for 4. Defer optional tasks.'),link('Open listening laboratory →','#listen')));
}
function listView(items,route,title,description){
 heading(title,description);
 const search=el('input');search.type='search';search.placeholder='Find a title or chapter…';search.setAttribute('aria-label','Search titles');
 const list=el('div','','reader-index'),count=el('p','','muted');
 const remembered=lastRead();
 if(remembered?.type===route&&items.some(x=>x.id===remembered.id)){
   const item=items.find(x=>x.id===remembered.id);
   view.append(panel(el('span','CONTINUE READING','eyebrow'),el('h2',item.title),el('p',remembered.title||'Last selected section','muted'),link('Resume chapter →',readerHref(route,item.id))));
 }
 if(route==='chapter'){
  const done=items.filter(x=>state.chapters[x.id]).length;const track=el('div','','progress-track');const fill=el('span');fill.style.width=(items.length?100*done/items.length:0)+'%';track.append(fill);view.append(panel(el('p',done+' of '+items.length+' chapters marked read'),track));
 }
 view.append(row(search),count,list);
 function draw(){
  list.replaceChildren();const q=normalize(search.value.trim()),matches=items.filter(x=>normalize(x.title+' '+x.id).includes(q));
  count.textContent=matches.length+' of '+items.length+' '+(route==='chapter'?'chapters':'appendices');
  if(!matches.length){list.append(el('p','No matches.','muted'));return;}
  const groups=route==='chapter'?chapterGroups.map(g=>({name:g.name,items:matches.filter(x=>{const n=parseInt(x.id,10);return n>=g.min&&n<=g.max;})})):Array.from(new Set(matches.map(x=>x.id.match(/^[A-Z]+/)?.[0]||'Other'))).map(prefix=>({name:'Appendix '+prefix,items:matches.filter(x=>(x.id.match(/^[A-Z]+/)?.[0]||'Other')===prefix)}));
  const used=new Set();for(const g of groups){
    if(!g.items.length)continue;
    const d=el('details','','reader-index-group');d.open=!!q||groups.length===1||g===groups[0];d.append(el('summary',g.name+' · '+g.items.length));
    const entries=el('div','','list');for(const x of g.items){used.add(x.id);entries.append(link((route==='chapter'&&state.chapters[x.id]?'✓ ':'')+x.title,readerHref(route,x.id)));}d.append(entries);list.append(d);
  }
  const other=matches.filter(x=>!used.has(x.id));if(other.length){const entries=el('div','','list');for(const x of other)entries.append(link(x.title,readerHref(route,x.id)));list.append(entries);}
 }
 search.addEventListener('input',draw);draw();
}
async function readItem(type,id,token){
 const items=type==='chapter'?manifest.chapters:manifest.references,item=items.find(x=>x.id===id);
 if(!item){heading('Not found');return;}
 const payload=item.demo?{markdown:demoText}:await getJson(item.path);if(token!==generation)return;
 const idx=items.indexOf(item);
 view.append(row(link('← '+(type==='chapter'?'Textbook':'Reference library'),type==='chapter'?'#textbook':'#reference'),type==='chapter'?mark('chapters',id,'Mark chapter read'):null,el('span',(idx+1)+' / '+items.length,'muted')));
 view.append(readingLayout(payload,manifest,type,id));
 view.append(row(idx>0?link('← '+items[idx-1].title,readerHref(type,items[idx-1].id)):null,idx<items.length-1?link(items[idx+1].title+' →',readerHref(type,items[idx+1].id)):null));
}
function encyclopedia(token){return createEncyclopedia({data,available:key=>manifest.preview?key==='vocabulary':!!manifest.datasets[key],saveWord:id=>mark('bookmarks',id,'Save for review'),view,isCurrent:()=>token===generation});}
function grade(id,good){const old=state.cards[id]||{interval:0};const interval=good?Math.min(365,old.interval?old.interval*2:1):0;state.cards[id]={interval,due:Date.now()+(good?interval*86400000:10*60000)};save();}
async function practice(dayId,token){
 const [v,c,w]=await Promise.all([data('vocabulary'),data('curriculum'),data('exercises')]);if(token!==generation)return;
 heading('Practice & review','Retrieve first. Reveal the answer only after attempting it. This is a self-graded review, not an automatic language assessment.');
 const day=chooseDay(c.days||[],dayId),vm=byId(v),wm=byId(w);let mode='daily',direction='es',queue=[],position=0,revealed=false;
 const modeSel=el('select');for(const [value,label] of [['daily','Daily assignment'],['due','Due saved / studied cards'],['saved','All saved cards']]){const o=el('option',label);o.value=value;modeSel.append(o);}
 const dirSel=el('select');for(const [value,label] of [['es','Spanish → French'],['en','English → French'],['fr','French → meaning']]){const o=el('option',label);o.value=value;dirSel.append(o);}
 const card=panel(), counter=el('p','','muted');
 view.append(row(field('Deck',modeSel),field('Direction',dirSel)),counter,card);
 function reset(){mode=modeSel.value;direction=dirSel.value;const ids=mode==='daily'?[...(day?.review_vocabulary_ids||[]),...(day?.vocabulary_ids||[])]:mode==='saved'?Object.keys(state.bookmarks):[...Object.keys(state.bookmarks),...Object.keys(state.cards)].filter(id=>!state.cards[id]||state.cards[id].due<=Date.now());queue=[...new Set(ids)].map(id=>vm.get(id)).filter(Boolean);position=0;revealed=false;draw();}
 function draw(){card.replaceChildren();counter.textContent=queue.length?Math.min(position+1,queue.length)+' / '+queue.length:'0 cards';if(position>=queue.length){card.append(el('h2',queue.length?'Session complete':'No cards in this deck'),btn('Restart deck',reset));return;}
  const r=queue[position],id=idOf(r);card.append(el('span',direction==='fr'?'French':direction==='es'?'Spanish':'English','lang-label'),tagLang(el('div',direction==='fr'?r.French:direction==='es'?r.Spanish:r.English,'flash'),direction));
  if(!revealed){card.append(btn('Reveal answer',()=>{revealed=true;draw();},'primary'));return;}
  card.append(comparison(r.French,r.Spanish,r.English),row(btn('Again',()=>{grade(id,false);position++;revealed=false;draw();}),btn('Got it',()=>{grade(id,true);position++;revealed=false;draw();},'primary')));
 }
 modeSel.addEventListener('change',reset);dirSel.addEventListener('change',reset);reset();
 const ex=panel(el('h2','Workbook practice'));const select=el('select');const opts=[['daily','Assigned exercises'],['all','All workbook exercises']];for(const [val,label] of opts){const o=el('option',label);o.value=val;select.append(o);}
 const area=el('div'),more=btn('Next 15',()=>{offset+=15;drawEx();});let offset=0;function drawEx(){const rows=select.value==='daily'?(day?.exercise_ids||[]).map(id=>wm.get(id)).filter(Boolean):w;area.replaceChildren();for(const r of rows.slice(offset,offset+15))area.append(exerciseCard(r));if(!area.childElementCount)area.append(el('p','No exercises in this selection.'));more.disabled=offset+15>=rows.length;back.disabled=offset===0;}const back=btn('Previous 15',()=>{offset=Math.max(0,offset-15);drawEx();});select.addEventListener('change',()=>{offset=0;drawEx();});ex.append(select,area,row(back,more));view.append(ex);drawEx();
}
async function listen(id,token){
 const units=await data('listening');if(token!==generation)return;
 heading('Listening & speaking','Controlled listening, dictation, shadowing and oral production. Included audio is synthetic practice, not independently reviewed native speech.');
 if(!units.length){view.append(notice('The full v1.0 content pack supplies 24 units and 72 MP3s. No audio is bundled in this preview.'));return;}
 const list=el('div','','list');for(const u of units)list.append(link(u.level+' · '+u.title+(state.listening[u.id]?' ✓':''),'#listen/'+encodeURIComponent(u.id)));
 const u=units.find(x=>x.id===id);if(!u){view.append(list);return;}
 const p=panel(el('div',u.level,'eyebrow'),el('h2',u.title));for(const kind of ['standard','slow','dictation']){const path=u.audio?.[kind];if(!path||!/^[\w.-]+\/[\w.-]+\.mp3$/i.test(path))continue;const a=el('audio');a.controls=true;a.preload='none';if(localPack){try{const blob=await localPack.blob(path,'audio/mpeg');if(token!==generation)return;const url=URL.createObjectURL(blob);audioUrls.push(url);a.src=url;}catch(e){p.append(notice(e.message));continue;}}else a.src=dataRoot+path;add(p,el('h3',kind[0].toUpperCase()+kind.slice(1)),a);}
 for(const q of u.questions||[])p.append(add(el('div','','question'),el('p',q.question),details('Reveal answer',el('p',q.answer))));
 p.append(details('Transcript',tagLang(el('p',u.script),'fr')),details('Dictation text',tagLang(el('p',u.dictation),'fr')),el('h3','Speak'),tagLang(el('p',u.oral_prompt),'fr'),details('Model response',tagLang(el('p',u.oral_model),'fr')),el('p',u.partner_followup||''),mark('listening',u.id,'Mark unit practised'));view.append(row(link('← All listening units','#listen')),p);
}
async function progress(token){
 const [c,v,w,l]=await Promise.all([data('curriculum'),data('vocabulary'),data('exercises'),data('listening')]);if(token!==generation)return;
 heading('My progress','Stored on this browser only. It is not uploaded to LifeLoggerz or connected to the private Archive.');
 const count=(rows,key)=>rows.filter(x=>state[key][idOf(x)]).length;
 const grid=el('div','','grid');grid.append(stat(count(c.days||[],'days')+' / '+(c.days||[]).length,'Study days completed'),stat(count(manifest.chapters,'chapters')+' / '+manifest.chapters.length,'Chapters marked read'),stat(count(v,'cards'),'Vocabulary cards practised'),stat(count(w,'exercises')+' / '+w.length,'Workbook items practised'),stat(count(l,'listening')+' / '+l.length,'Listening units practised'));view.append(grid);
 const sessions=Object.values(state.sessions);view.append(panel(el('h2','Guided study'),el('p',sessions.filter(x=>x.full).length+' full sessions saved · '+sessions.filter(x=>x.quick).length+' short sessions saved'),el('p','Session outcomes are self-reported practice, not a proficiency score.','muted')));
 const upload=el('input');upload.type='file';upload.accept='.json,application/json';upload.setAttribute('aria-label','Import a progress backup');const feedback=el('p','','muted');
 upload.addEventListener('change',async()=>{try{const file=upload.files?.[0];if(!file||file.size>2e6)throw Error('Choose a JSON backup under 2 MB.');const imported=validated(JSON.parse(await file.text()));if(!confirm('Replace this browser’s progress with the selected backup?'))return;state=imported;save();render();}catch(e){feedback.textContent=e.message;}});
 view.append(panel(el('h2','Back up your learning'),btn('Download progress JSON',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='llz-french-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}),field('Restore a backup',upload),feedback,el('p','Import replaces local progress only after confirmation.','muted')));
}
async function render(){
 const token=++generation;for(const url of audioUrls)URL.revokeObjectURL(url);audioUrls=[];let [route,id,mode]=(location.hash.slice(1)||'learn').split('/');try{id=decodeURIComponent(id||'');}catch{id='';}
 const active=route==='chapter'?'textbook':route==='entry'?'dictionary':route==='session'?'learn':route;
 document.querySelectorAll('[data-route]').forEach(a=>{if(a.dataset.route===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});view.replaceChildren(el('p','Loading…','muted'));
 try{
  view.replaceChildren();
  if(manifest.preview&&route!=='install')view.append(panel(el('p','Using a small demonstration. Install the course ZIP to study the complete textbook.','muted'),link('Install full course →','#install')));
  switch(route){
   case 'learn':await learn(id,token);break;
   case 'session':await session(id,mode==='quick'?'quick':'full',token);break;
   case 'textbook':listView(manifest.chapters,'chapter','The textbook','Read the chapters at your own pace. The daily plan links directly to assigned material.');break;
   case 'chapter':await readItem('chapter',id,token);break;
   case 'dictionary':await encyclopedia(token).search(id);break;
   case 'entry':{const sep=id.indexOf(':');await encyclopedia(token).entry(id.slice(0,sep),id.slice(sep+1));break;}
   case 'install':installation();break;
   case 'practice':await practice(id,token);break;
   case 'listen':await listen(id,token);break;
   case 'reference':if(id)await readItem('reference',id,token);else listView(manifest.references,'reference','Reference library','Browse appendices, guides, answer keys and specialized learning resources.');break;
   case 'progress':await progress(token);break;
   default:heading('Page not found');view.append(link('Return to today','#learn'));
  }
 }catch(e){if(token===generation)view.replaceChildren(notice('Unable to load this section: '+e.message),btn('Retry',render));}
}
window.addEventListener('hashchange',()=>{render();document.querySelector('#academy-main').focus({preventScroll:true});window.scrollTo({top:0});});
boot();
