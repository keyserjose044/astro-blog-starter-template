import { migrateCard, schedule } from './review.js';
// Browser-local reading history. Only known reading IDs and valid prompt IDs are accepted.
export function validateReadingProgress(input,passages){
 const out={};if(!input||typeof input!=='object'||Array.isArray(input))return out;
 for(const p of passages){
  const r=Object.hasOwn(input,p.id)?input[p.id]:null;if(!r||typeof r!=='object'||Array.isArray(r))continue;
  const validDate=t=>typeof t==='number'&&Number.isSafeInteger(t)&&t>0&&t<=8640000000000000?t:0;
  const x={lastVisit:validDate(r.lastVisit),bookmarked:r.bookmarked===true,completed:r.completed===true,saved:{},quiz:{},dictation:{},translation:{},review:{}};
  for(let i=0;i<p.rows.length;i++){
   for(let j=0;j<p.rows[i][3].length;j++){const k=i+':'+j;if(r.saved?.[k]===true){x.saved[k]=true;const card=r.review?.[k];if(card&&typeof card==='object'&&Number.isFinite(card.due)&&card.due>=0&&Number.isInteger(card.interval)&&card.interval>=0&&card.interval<=365)x.review[k]=migrateCard(card);}}
   if(typeof r.dictation?.[i]==='boolean')x.dictation[i]=r.dictation[i];
   for(const lang of ['1','2']){const k=lang+':'+i;if(typeof r.translation?.[k]==='boolean')x.translation[k]=r.translation[k];}
  }
  for(let i=0;i<2;i++)if(typeof r.quiz?.[i]==='boolean')x.quiz[i]=r.quiz[i];
  out[p.id]=x;
 }
 return out;
}
export function changeReading(progress,passages,id,action,key,value){
 if(!passages.some(p=>p.id===id))return progress;
 const next=validateReadingProgress(progress,passages);
 const r=next[id]||{lastVisit:0,bookmarked:false,completed:false,saved:{},quiz:{},dictation:{},translation:{},review:{}};
 if(action==='visit')r.lastVisit=Date.now();
 else if(action==='bookmarked'||action==='completed')r[action]=value===true;
 else if(action==='saved'){if(value===true)r.saved[key]=true;else {delete r.saved[key];delete r.review[key];}}
 else if(action==='review'&&r.saved[key]===true&&['again','hard','good','easy'].includes(value))r.review[key]=schedule(r.review[key]||{},value);
 else if(['quiz','dictation','translation'].includes(action)&&typeof value==='boolean')r[action][key]=value;
 next[id]=r;return validateReadingProgress(next,passages);
}
export function readingTotals(progress){
 const records=Object.values(progress);
 const count=k=>records.reduce((n,r)=>n+Object.keys(r[k]).length,0);
 const matches=k=>records.reduce((n,r)=>n+Object.values(r[k]).filter(Boolean).length,0);
 return {visited:records.filter(r=>r.lastVisit).length,completed:records.filter(r=>r.completed).length,bookmarked:records.filter(r=>r.bookmarked).length,saved:count('saved'),quiz:count('quiz'),correct:matches('quiz'),dictation:count('dictation'),dictationMatches:matches('dictation'),translation:count('translation'),translationMatches:matches('translation')};
}
export function renderReadingDashboard({view,passages,getProgress,change}){
 const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 const link=(text,href)=>{const a=el('a',text);a.href=href;return a;};
 const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.addEventListener('click',fn);return b;};
 const panel=()=>el('section','','panel');
 const area=el('div');view.append(el('h1','My reading dashboard'),el('p','Reading progress stays in this browser and is included in the academy progress JSON backup. Results reflect the latest checked attempt per prompt, not a proficiency score.','muted'),link('← Reading library','#readings'),link('Practise saved expressions →','#reading-review'),area);
 const draw=()=>{
  area.replaceChildren();const state=getProgress(),totals=readingTotals(state),grid=el('div','','grid');
  for(const [n,t] of [[totals.completed+' / '+passages.length,'Readings marked complete'],[totals.visited,'Readings opened'],[totals.bookmarked,'Bookmarked readings'],[totals.saved,'Saved expressions'],[totals.correct+' / '+totals.quiz,'Latest comprehension answers correct'],[totals.dictation,'Distinct dictation prompts checked'],[totals.translation,'Distinct translation prompts checked']]){
   const box=panel();box.append(el('div',String(n),'stat'),el('div',t,'muted'));grid.append(box);
  }area.append(grid);
  const recent=panel();recent.append(el('h2','Recent reading history'));const items=el('div','','list');
  for(const p of [...passages].filter(p=>state[p.id]?.lastVisit).sort((a,b)=>state[b.id].lastVisit-state[a.id].lastVisit)){
   const r=state[p.id],a=link(p.title,'#readings/'+p.id);a.append(el('small',p.level+' · '+new Date(r.lastVisit).toLocaleDateString()+' · '+(r.completed?'Completed':'Opened')));items.append(a);
  }if(!items.childElementCount)items.append(el('p','Open a reading to begin your history.','muted'));recent.append(items);area.append(recent);
  const bookmarks=panel();bookmarks.append(el('h2','Bookmarks'));for(const p of passages.filter(p=>state[p.id]?.bookmarked)){const row=el('div','','row');row.append(link(p.title,'#readings/'+p.id),btn('Remove bookmark',()=>{change(p.id,'bookmarked',null,false);draw();}));bookmarks.append(row);}if(bookmarks.childElementCount===1)bookmarks.append(el('p','No bookmarked readings yet.','muted'));area.append(bookmarks);
  const saved=panel();saved.append(el('h2','Saved vocabulary'));for(const p of passages){const r=state[p.id];if(!r)continue;for(const k of Object.keys(r.saved)){const [i,j]=k.split(':').map(Number),note=p.rows[i][3][j],entry=el('div','','result');entry.append(el('strong',note[0],'fr'),el('p',note[1],'es'),el('p',note[2],'en'),el('p',note[3],'muted'));const controls=el('div','','row');controls.append(link('Read in context: '+p.title,'#readings/'+p.id),btn('Remove expression',()=>{change(p.id,'saved',k,false);draw();}));entry.append(controls);saved.append(entry);}}
  if(saved.childElementCount===1)saved.append(el('p','Save an expression from its contextual note to build your vocabulary list.','muted'));area.append(saved);
 };draw();
}
