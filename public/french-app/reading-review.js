import { migrateCard, schedule, intervalLabel, nextQueue } from './review.js';
import { compareAnswer } from './active-reading.js';
// Reading expressions have their own review state, independent of textbook vocabulary.
export function readingCards(passages,progress){
 const cards=[];
 for(const p of passages){const r=progress[p.id];if(!r)continue;for(const [i,row] of p.rows.entries()){for(const [j,note] of row[3].entries()){
  const key=i+':'+j;if(r.saved?.[key]!==true)continue;
  const at=row[0].indexOf(note[0]);if(at<0)continue;
  cards.push({id:p.id+':'+key,passage:p.id,title:p.title,key,note,context:row[0],cloze:row[0].slice(0,at)+' […] '+row[0].slice(at+note[0].length),review:r.review?.[key]||null});
 }}}
 return cards;
}
export function reviewStats(cards,now=Date.now()){
 return {saved:cards.length,due:cards.filter(c=>!c.review||c.review.due<=now).length,practised:cards.filter(c=>c.review?.reviews>0).length,established:cards.filter(c=>c.review?.interval>=21&&c.review?.streak>=3).length};
}
export function readingQueue(cards,mode='due',now=Date.now()){
 const filtered=cards.filter(c=>mode==='all'||!c.review||c.review.due<=now);
 return [...filtered].sort((a,b)=>(a.review?.due||0)-(b.review?.due||0)).map(c=>c.id);
}
export function reviewPrompt(card,mode,index=0){
 const direction=mode==='mixed'?['es','en','cloze'][index%3]:mode;
 return direction==='es'?{text:card.note[1],lang:'es',label:'Spanish → French'}:direction==='en'?{text:card.note[2],lang:'en',label:'English → French'}:{text:card.cloze,lang:'fr',label:'Complete the French sentence'};
}
export function renderReadingReview({view,passages,getProgress,change}){
 const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 const link=(t,h)=>{const a=el('a',t);a.href=h;return a;};
 const btn=(t,fn)=>{const b=el('button',t);b.type='button';b.addEventListener('click',fn);return b;};
 const select=(choices,label)=>{const s=el('select');s.setAttribute('aria-label',label);for(const [v,t] of choices){const o=el('option',t);o.value=v;s.append(o);}return s;};
 const metrics=el('div','','grid'),controls=el('section','','panel'),area=el('section','','panel');
 view.append(el('h1','Vocabulary retention laboratory'),el('p','Recall saved reading expressions before revealing the answer. Rate your recall to schedule the next review. The scheduler is a simple learning heuristic, not a validated measure of mastery.','muted'),link('← My reading dashboard','#reading-progress'),metrics,controls,area);
 const source=select([['due','Due now'],['all','All saved expressions']],'Reading review deck');
 const direction=select([['mixed','Mixed recall'],['es','Spanish → French'],['en','English → French'],['cloze','French sentence completion']],'Reading recall mode');
 const start=btn('Start reading review',begin);const row=el('div','','row');row.append(source,direction,start);controls.append(row);
 let queue=[],repeats={},done=0,sessionMode='mixed';
 const getCards=()=>readingCards(passages,getProgress());
 function refresh(){
  const m=reviewStats(getCards());metrics.replaceChildren();
  for(const [n,t] of [[m.saved,'Saved expressions'],[m.due,'Due now'],[m.practised,'Practised'],[m.established,'Established (heuristic)']]){const box=el('section','','panel');box.append(el('div',String(n),'stat'),el('p',t,'muted'));metrics.append(box);}
  start.disabled=m.saved===0;
 }
 function begin(){queue=readingQueue(getCards(),source.value);sessionMode=direction.value;repeats={};done=0;draw();}
 function draw(){
  refresh();area.replaceChildren();const cards=getCards(),card=cards.find(c=>c.id===queue[0]);
  if(!card){area.append(el('h2',done?'Review session complete':'No cards in this deck'),el('p',done?done+' ratings recorded. Return when more expressions are due.':'Save expressions from the reading library or select all saved expressions.','muted'));return;}
  const prompt=reviewPrompt(card,sessionMode,done);area.append(el('p',done+' rated · '+queue.length+' remaining','muted'),el('h2',prompt.label));
  const q=el('p',prompt.text,prompt.lang+' flash');q.lang=prompt.lang;area.append(q);
  const input=el('textarea');input.rows=2;input.lang='fr';input.setAttribute('aria-label','Recall answer in French');const label=el('label','Your French answer');label.append(input);area.append(label);
  const feedback=el('div');feedback.setAttribute('role','status');const ratings=el('div','','row');ratings.hidden=true;
  const reveal=btn('Reveal expression',()=>{if(reveal.disabled)return;reveal.disabled=true;input.readOnly=true;feedback.replaceChildren(el('p',input.value.trim()?(compareAnswer(input.value,card.note[0])?'Matches the saved expression.':'Compare your answer with the original expression.'):'Recall silently, then rate your answer.'),el('h3',card.note[0],'fr'),el('p',card.note[1],'es'),el('p',card.note[2],'en'),el('p',card.note[3],'muted'),el('p',card.context,'fr'),link('Read in context: '+card.title,'#readings/'+card.passage));ratings.hidden=false;});
  area.append(reveal,feedback,ratings);
  for(const [rating,label] of [['again','Again'],['hard','Hard'],['good','Good'],['easy','Easy']]){
   const next=schedule(card.review||{},rating);const b=btn(label+' · '+intervalLabel(next),()=>{change(card.passage,'review',card.key,rating);queue=nextQueue(queue,card.id,rating,repeats);done++;draw();});ratings.append(b);
  }
 }
 refresh();area.append(el('p',getCards().length?'Choose a deck and recall mode, then begin.':'Save an expression in a reading to start practising.','muted'),link('Browse readings →','#readings'));
}
