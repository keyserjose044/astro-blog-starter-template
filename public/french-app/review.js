// Transparent spaced-repetition heuristic; not Anki/FSRS or a validated memory model.
export const DAY=86400000;
const minute=60000;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const integer=(v,max=1000000)=>Number.isFinite(v)?clamp(Math.floor(v),0,max):0;
const text=v=>String(v??'').trim();
const validId=s=>typeof s==='string'&&/^[\w.-]{1,100}$/.test(s)&&!['__proto__','constructor','prototype'].includes(s);
const array=x=>Array.isArray(x)?x:[];
const unique=a=>[...new Set(a.filter(validId))];
export function migrateCard(card={}){
 const interval=integer(card.interval,365);
 const reviews=integer(card.reviews);
 const lapses=Math.min(reviews,integer(card.lapses));
 return {due:Number.isFinite(card.due)?clamp(card.due,0,8640000000000000):0,
  interval,ease:Number.isFinite(card.ease)?clamp(card.ease,1.3,3.2):2.5,
  reviews,lapses,streak:Math.min(reviews,integer(card.streak)),
  lastReview:Number.isFinite(card.lastReview)?clamp(card.lastReview,0,8640000000000000):0,
  lastRating:['again','hard','good','easy'].includes(card.lastRating)?card.lastRating:'',
  phase:['learning','review'].includes(card.phase)?card.phase:interval?'review':'learning'};
}
export function schedule(card,rating,now=Date.now()){
 if(!['again','hard','good','easy'].includes(rating))throw Error('Unknown review rating');
 const old=migrateCard(card),next={...old,reviews:Math.min(1000000,old.reviews+1),lastRating:rating,lastReview:now};
 let days=0;
 if(rating==='again'){
  next.ease=clamp(old.ease-.2,1.3,3.2);next.lapses=Math.min(next.reviews,old.lapses+1);next.streak=0;next.phase='learning';next.interval=0;next.due=now+10*minute;return next;
 }
 next.streak=Math.min(next.reviews,old.streak+1);
 if(rating==='hard'){
  next.ease=clamp(old.ease-.15,1.3,3.2);
  if(!old.interval){next.phase='learning';next.interval=0;next.due=now+30*minute;return next;}
  days=Math.max(old.interval+1,Math.round(old.interval*1.2));
 }else if(rating==='good'){
  days=old.interval?Math.max(old.interval+1,Math.round(old.interval*old.ease)):1;
 }else{
  next.ease=clamp(old.ease+.15,1.3,3.2);
  days=old.interval?Math.max(old.interval+2,Math.round(old.interval*old.ease*1.3)):4;
 }
 next.interval=clamp(days,1,365);next.phase='review';next.due=now+next.interval*DAY;return next;
}
export function difficulty(card){
 if(!card)return 0;const c=migrateCard(card);
 return c.lapses*3+(c.lastRating==='again'?3:c.lastRating==='hard'?2:0)+Math.max(0,2.5-c.ease)*2;
}
export function selectQueue({mode='due',day={},records=[],cards={},bookmarks={},deck=[],now=Date.now(),limit=20}){
 const vm=new Map(records.filter(r=>validId(r.ID||r.id)&&text(r.French)&&(text(r.Spanish)||text(r.English))).map(r=>[r.ID||r.id,r]));
 let ids=[];
 const tracked=unique([...Object.keys(cards),...Object.keys(bookmarks)]);
 if(mode==='daily')ids=unique([...array(day.review_vocabulary_ids),...array(day.vocabulary_ids)]);
 else if(mode==='saved')ids=unique(Object.keys(bookmarks));
 else if(mode==='difficult')ids=tracked.filter(id=>difficulty(cards[id])>=2);
 else if(mode==='new')ids=records.map(r=>r.ID||r.id).filter(id=>!cards[id]);
 else if(mode==='custom')ids=unique(array(deck));
 else ids=tracked.filter(id=>!cards[id]||migrateCard(cards[id]).due<=now);
 ids=ids.filter(id=>vm.has(id));
 if(mode==='due')ids.sort((a,b)=>(cards[a]?.due||0)-(cards[b]?.due||0)||difficulty(cards[b])-difficulty(cards[a]));
 if(mode==='difficult')ids.sort((a,b)=>difficulty(cards[b])-difficulty(cards[a]));
 return {total:ids.length,ids:ids.slice(0,clamp(integer(limit,200),1,200))};
}
export function validateDecks(source){
 const out={};if(!source||typeof source!=='object'||Array.isArray(source))return out;
 for(const [key,val] of Object.entries(source).slice(0,50)){
  if(!validId(key)||!val||typeof val!=='object')continue;
  const name=text(val.name).slice(0,80);if(!name)continue;
  out[key]={name,ids:unique(array(val.ids)).slice(0,12000)};
 }
 return out;
}
export function nextQueue(queue,id,rating,repeatCounts,maxRepeats=2){
 const rest=queue.slice(1),count=repeatCounts[id]||0;
 if(rating==='again'&&count<maxRepeats){
  repeatCounts[id]=count+1;
  // Insert after up to three intervening cards; never loop without a cap.
  rest.splice(Math.min(3,rest.length),0,id);
 }
 return rest;
}
export function intervalLabel(card,now=Date.now()){
 const seconds=Math.max(0,Math.round((card.due-now)/1000));
 if(seconds<3600)return Math.max(1,Math.round(seconds/60))+' min';
 if(seconds<DAY/1000)return Math.round(seconds/3600)+' hr';
 const d=Math.round(seconds/(DAY/1000));return d+' day'+(d===1?'':'s');
}
const E=(tag,value='',cls='')=>{const n=document.createElement(tag);if(value!==''&&value!=null)n.textContent=String(value);if(cls)n.className=cls;return n;};
const append=(n,...children)=>{n.append(...children.filter(Boolean));return n;};
const button=(t,fn,cls='')=>{const b=E('button',t,cls);b.type='button';b.addEventListener('click',fn);return b;};
const field=(label,control)=>append(E('label'),E('span',label,'lang-label'),control);
const row=(...items)=>append(E('div','','row'),...items);
const panel=(...items)=>append(E('section','','panel'),...items);
const link=(t,h)=>{const a=E('a',t);a.href=h;return a;};
const opts=(values,label)=>{const s=E('select');s.setAttribute('aria-label',label);for(const [v,t] of values){const o=E('option',t);o.value=v;s.append(o);}return s;};
function comparison(r){const c=E('div','','review-comparison');for(const [label,k,lang] of [['French','French','fr'],['Spanish','Spanish','es'],['English','English','en']]){const p=E('p',r[k],lang);p.lang=lang;c.append(E('span',label,'lang-label'),p);}if(r['Usage / frame / trap'])c.append(E('p',r['Usage / frame / trap'],'muted'));return c;}
export function reviewLab(ctx){
 const {view,records,day,getState,rate,updateDecks,isCurrent,checkAnswer}=ctx;
 const vm=new Map(records.map(r=>[r.ID||r.id,r]));const host=E('section','','review-lab');view.append(host);
 const metrics=E('div','','grid review-metrics');
 function refreshMetrics(){
  const s=getState(),now=Date.now(),tracked=Object.keys(s.cards).filter(id=>vm.has(id));
  const due=selectQueue({records,cards:s.cards,bookmarks:s.bookmarks,now}).total;
  const difficult=tracked.filter(id=>difficulty(s.cards[id])>=2).length;
  metrics.replaceChildren(...[[due,'Due now'],[tracked.length,'Practised'],[difficult,'Difficult']].map(([n,t])=>panel(E('div',n,'stat'),E('p',t,'muted'))));
 }
 refreshMetrics();host.append(metrics);
 const deck=opts([['daily','Daily curriculum'],['due','Due cards'],['saved','Saved words'],['difficult','Difficult words'],['new','New vocabulary'],['custom','Custom deck']],'Review deck');
 const direction=opts([['mixed','Alternate Spanish / English → French'],['es','Spanish → French'],['en','English → French'],['fr','French → meaning']],'Prompt language');
 const limit=opts([['10','10 cards'],['20','20 cards'],['50','50 cards'],['100','100 cards']],'Session size');limit.value='20';
 const custom=opts([],'Custom deck');const customField=field('Choose your deck',custom);customField.hidden=true;
 function refreshCustom(){const previous=custom.value;custom.replaceChildren();for(const [id,d] of Object.entries(getState().decks||{})){const o=E('option',d.name+' · '+d.ids.length);o.value=id;custom.append(o);}if([...custom.options].some(o=>o.value===previous))custom.value=previous;}
 refreshCustom();
 const start=button('Start review',reset,'primary');
 host.append(panel(E('h2','Choose a review session'),row(field('Deck',deck),field('Prompt',direction),field('Maximum cards',limit)),customField,start));
 const status=E('p','','muted');status.setAttribute('aria-live','polite');const card=panel();host.append(status,card);
 let queue=[],repeats={},rated={},attempts=0,initial=0,total=0,revealed=false,epoch=0;
 function reset(){
  if(!isCurrent())return;
  const s=getState();const result=selectQueue({mode:deck.value,day,records,cards:s.cards,bookmarks:s.bookmarks,deck:s.decks?.[custom.value]?.ids,limit:Number(limit.value)});
  queue=result.ids;initial=queue.length;total=result.total;repeats={};rated={};attempts=0;revealed=false;draw();
 }
 function draw(){
  if(!isCurrent())return;const current=++epoch;card.replaceChildren();status.textContent=Object.keys(rated).length+' / '+initial+' distinct cards · '+attempts+' review actions · '+queue.length+' remaining';
  if(!queue.length){card.append(E('h2',initial?'Review finished':'No matching cards'),E('p',initial?'Your ratings and next due dates have been saved.':'Try another deck, or save more words from the encyclopedia.','muted'));if(initial){const again=Object.values(rated).filter(x=>x==='again').length;card.append(E('p',again+' card'+(again===1?' still needs':'s still need')+' practice.'));if(total>initial)card.append(E('p','Additional cards remain outside this session.','muted'));}card.append(button('Start another session',reset),link('Browse dictionary →','#dictionary'));return;}
  const id=queue[0],r=vm.get(id),s=getState(),old=s.cards[id];
  let dir=direction.value;if(dir==='mixed')dir=attempts%2?'en':'es';
  if(dir==='es'&&!text(r.Spanish))dir='en';if(dir==='en'&&!text(r.English))dir='es';
  const label=dir==='es'?'Spanish → French':dir==='en'?'English → French':'French → meaning';
  const prompt=E('p',dir==='es'?r.Spanish:dir==='en'?r.English:r.French,'review-prompt '+dir);prompt.lang=dir;
  card.append(E('div',label,'eyebrow'),prompt,E('p',old?'Reviews: '+migrateCard(old).reviews+' · Lapses: '+migrateCard(old).lapses:'New card','muted'));
  if(!revealed){
   const input=E('input');input.type='text';input.lang=dir==='fr'?'en':'fr';input.autocomplete='off';input.placeholder=dir==='fr'?'Recall the meaning (optional)':'Try the French expression…';input.setAttribute('aria-label','Your recall attempt');
   const feedback=E('p','','muted');const reveal=button('Reveal answer',()=>{if(current!==epoch||revealed)return;revealed=true;drawReveal(input.value,dir);},'primary');
   input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();reveal.click();}});
   card.append(input,row(reveal),feedback);
  }else drawReveal('',dir);
  function drawReveal(answer,dir){
   if(current!==epoch||!isCurrent())return;
   const input=card.querySelector('input');if(input)input.disabled=true;
   const oldReveal=card.querySelector('button');if(oldReveal)oldReveal.disabled=true;
   if(dir!=='fr'&&text(answer)){const checked=checkAnswer(answer,r.French);card.append(E('p',checked==='match'?'Matches the textbook.':checked==='accent'?'Check the accents against the model.':'Compare your answer; a different natural translation may be valid.',checked==='match'?'guided-correct':'notice'));}
   card.append(comparison(r),E('p','How well did you remember it? Rate your recall, not your recognition after seeing the model.','muted'));
   const ratings=E('div','','review-ratings');
   for(const [value,label] of [['again','Again'],['hard','Hard'],['good','Good'],['easy','Easy']]){
    const b=button(label,()=>{if(current!==epoch||!isCurrent())return;rate(id,value);rated[id]=value;attempts++;queue=nextQueue(queue,id,value,repeats);revealed=false;refreshMetrics();draw();},'review-rate '+value);
    b.append(E('small',intervalLabel(schedule(old,value))));ratings.append(b);
   }
   card.append(ratings,link('Open word entry →','#entry/vocabulary:'+encodeURIComponent(id)));
  }
 }
 deck.addEventListener('change',()=>{customField.hidden=deck.value!=='custom';reset();});custom.addEventListener('change',reset);direction.addEventListener('change',reset);limit.addEventListener('change',reset);
 const editor=panel(E('h2','Custom decks'),E('p','Collect specific vocabulary for focused study. Deck membership is independent of your review schedule.','muted'));
 const name=E('input');name.type='text';name.maxLength=80;name.placeholder='e.g. Cement chemistry';name.setAttribute('aria-label','New deck name');
 const message=E('p','','muted');message.setAttribute('role','status');
 const list=E('div');
 function renderDecks(){
  list.replaceChildren();const all=getState().decks||{};
  if(!Object.keys(all).length)list.append(E('p','No custom decks yet.','muted'));
  for(const [id,d] of Object.entries(all)){
   const detail=E('details');detail.append(E('summary',d.name+' · '+d.ids.length+' words'));
   const search=E('input');search.type='search';search.placeholder='Find French, Spanish or English…';search.setAttribute('aria-label','Find words for '+d.name);
   const results=E('div','','review-deck-results');
   const drawResults=()=>{
    const currentDeck=getState().decks[id];if(!currentDeck)return;
    const q=text(search.value).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
    const candidates=q?records.filter(r=>[r.French,r.Spanish,r.English].some(v=>text(v).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().includes(q))).slice(0,25):currentDeck.ids.map(x=>vm.get(x)).filter(Boolean).slice(0,50);
    results.replaceChildren();for(const r of candidates){const key=r.ID||r.id;const b=button(currentDeck.ids.includes(key)?'Remove':'Add',()=>{const decks=validateDecks(getState().decks),target=decks[id];if(!target)return;if(target.ids.includes(key))target.ids=target.ids.filter(x=>x!==key);else if(target.ids.length<12000)target.ids.push(key);updateDecks(decks);detail.querySelector('summary').textContent=target.name+' · '+target.ids.length+' words';refreshCustom();drawResults();});
     results.append(row(E('span',r.French+' · '+(r.Spanish||r.English),'review-deck-word'),b));}
    if(!candidates.length)results.append(E('p',q?'No matches.':'Search to add words.','muted'));else if(!q&&currentDeck.ids.length>50)results.append(E('p','Showing the first 50 deck words. Search by word to find and remove others.','muted'));
   };
   search.addEventListener('input',drawResults);detail.append(search,results,button('Delete deck',()=>{if(!confirm('Delete this deck? Vocabulary review history will remain.'))return;const decks=validateDecks(getState().decks);delete decks[id];updateDecks(decks);refreshCustom();renderDecks();}));
   list.append(detail);drawResults();
  }
 }
 editor.append(row(name,button('Create deck',()=>{const value=text(name.value);if(!value){message.textContent='Enter a deck name.';return;}const decks=validateDecks(getState().decks);if(Object.keys(decks).length>=50){message.textContent='The limit is 50 decks.';return;}const id='deck-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);decks[id]={name:value.slice(0,80),ids:[]};updateDecks(decks);name.value='';message.textContent='Deck created.';refreshCustom();renderDecks();})),message,list);host.append(editor);renderDecks();reset();
}
