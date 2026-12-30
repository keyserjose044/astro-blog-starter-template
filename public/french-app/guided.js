// Guided sessions: stable steps derived from canonical daily assignments.
// Typed comparison is deliberately conservative; semantic alternatives are self-graded.
const arr=x=>Array.isArray(x)?x:[];
const str=x=>String(x??'').trim();
const rid=r=>r?.ID||r?.id||'';
const unique=x=>[...new Set(x.filter(Boolean))];
export function normalizeAnswer(s){
 return str(s).normalize('NFC').toLocaleLowerCase('fr').replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/\s*([?!.,;:])\s*$/,'').trim();
}
export function checkAnswer(input,expected){
 const a=normalizeAnswer(input),b=normalizeAnswer(expected);
 if(!a)return 'empty';
 if(a===b)return 'match';
 const unaccent=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'');
 if(unaccent(a)===unaccent(b))return 'accent';
 return 'compare';
}
const focusBanks={Family:'families',Nuance:'nuances',Collocation:'collocations',Phrasebank:'phrasebank',Grammar:'grammar',FalseFriend:'falseFriends',Idiom:'idioms',ContrastTriad:'contrastTriads',Pattern:'patterns',Construction:'constructions'};
const focusAppendices={Sound:'E3',MorphPractice:'N2',FalsePractice:'G4',IdiomPractice:'D5'};
export function focusResource(day){
 if(!day?.focus_id)return null;
 const bank=focusBanks[day.focus_bank],appendix=focusAppendices[day.focus_bank];
 return {label:day.focus_label||day.focus_id,id:day.focus_id,href:bank?'#entry/'+bank+':'+encodeURIComponent(day.focus_id):appendix?'#reference/'+appendix:'#reference'};
}
export function makePlan(day,resources,mode='full'){
 const vm=new Map(arr(resources.vocabulary).map(r=>[rid(r),r]));
 const wm=new Map(arr(resources.exercises).map(r=>[rid(r),r]));
 const cm=new Map(arr(resources.chapters).map(r=>[rid(r),r]));
 const steps=[], missing=[];
 const add=(kind,id,title,fields={})=>steps.push({key:kind+':'+id,kind,title,...fields});
 const mini=mode==='quick';
 const review=unique(arr(day.review_vocabulary_ids));
 const active=unique(arr(day.vocabulary_ids));
 add('intro','start','Set your intention',{text:mini?'Three minutes of recall, three of listening, four of production.':'Read, retrieve, listen and produce. Use the textbook as a guide, not a translation dependency.'});
 if(!mini){
  const chapters=arr(day.chapter_ids),valid=[];
  for(const id of chapters){const ch=cm.get(id);if(ch)valid.push(ch);else missing.push('chapter '+id);}
  if(valid.length)add('read',rid(valid[0]),'Read one small section',{ref:rid(valid[0]),chapters:valid,text:day.study});
  else if(str(day.study))add('read','study','Study the assigned material',{text:day.study});
  const focus=focusResource(day);
  if(focus)add('focus',focus.id,'Focus resource',{focus,text:'Use this resource within your planned focus block ('+(day.focus_minutes||0)+' min). It is not an additional study session.'});
 }
 const reviews=mini?review.slice(0,3):review;
 const newIds=mini?active.slice(0,Math.max(0,3-reviews.length)):active;
 for(const id of unique([...reviews,...newIds])){
  const r=vm.get(id);if(!r){missing.push('vocabulary '+id);continue;}
  if(!str(r.French)||(!str(r.Spanish)&&!str(r.English))){missing.push('incomplete vocabulary '+id);continue;}
  if(!mini&&!review.includes(id))add('discover',id,'Meet the expression',{record:r,ref:id});
  const preferred=(steps.filter(s=>s.kind==='recall').length%2===0?'es':'en');
  const direction=preferred==='es'&&str(r.Spanish)||preferred==='en'&&str(r.English)?preferred:str(r.Spanish)?'es':'en';
  add('recall',id,review.includes(id)?'Retrieve from memory':'Recall the new expression',{record:r,ref:id,direction});
 }
 if(!mini){
  for(const id of unique(arr(day.exercise_ids))){const ex=wm.get(id);if(ex)add('exercise',id,'Apply what you learned',{record:ex,ref:id});else missing.push('exercise '+id);}
 }
 if(!mini&&day.day_type==='Quarterly diagnostic'&&day.assessment_level)add('diagnostic',day.assessment_level,'Quarterly diagnostic',{level:day.assessment_level,text:day.assessment_note||'Choose one level only.'});
 if(str(day.listening))add('listen','listen','Listen and shadow',{text:day.listening});
 if(str(day.production))add('produce','produce','Speak or write',{text:day.production});
 if(!mini&&arr(day.recognition_vocabulary_ids).length)add('recognize','optional','Optional recognition vocabulary',{records:unique(arr(day.recognition_vocabulary_ids)).map(id=>vm.get(id)).filter(Boolean)});
 add('reflect','finish','Review your session',{text:day.notes});
 return {steps,missing,mode,dayId:day.id};
}
export function reconcileDraft(saved,plan){
 const steps=plan.steps,keys=new Set(steps.map(s=>s.key)),out={index:0,results:{},seconds:0};
 if(!saved||saved.mode!==plan.mode||saved.dayId!==plan.dayId)return out;
 if(saved.results&&typeof saved.results==='object')for(const [k,v] of Object.entries(saved.results))if(keys.has(k)&&['done','match','self','again','skip'].includes(v))out.results[k]=v;
 if(Number.isFinite(saved.seconds))out.seconds=Math.max(0,Math.min(86400,Math.floor(saved.seconds)));
 const i=steps.findIndex(s=>!out.results[s.key]);out.index=i<0?steps.length: i;
 return out;
}
export function sessionSummary(plan,results){
 const graded=plan.steps.filter(s=>s.kind==='recall'||s.kind==='exercise');
 return {done:plan.steps.filter(s=>results[s.key]&&results[s.key]!=='skip').length,total:plan.steps.length,
  recall:graded.filter(s=>results[s.key]==='match'||results[s.key]==='self').length,
  again:graded.filter(s=>results[s.key]==='again').length,
  skipped:plan.steps.filter(s=>results[s.key]==='skip').length,
  requiredSkipped:plan.steps.filter(s=>!['recognize','focus','exercise'].includes(s.kind)&&results[s.key]==='skip').length,
  graded:graded.length,complete:plan.steps.every(s=>!!results[s.key])};
}
const E=(t,s='',c='')=>{const n=document.createElement(t);if(s!==''&&s!=null)n.textContent=String(s);if(c)n.className=c;return n;};
const add=(n,...items)=>{n.append(...items.filter(Boolean));return n;};
const button=(s,fn,c='')=>{const b=E('button',s,c);b.type='button';b.addEventListener('click',fn);return b;};
const link=(s,h)=>{const a=E('a',s);a.href=h;return a;};
const row=(...n)=>add(E('div','','row'),...n);
function lang(label,value,code){
 const t=E('p',value,code);t.lang=code;
 return add(E('div','','guided-language'),E('span',label,'lang-label'),t);
}
function comparison(r){return add(E('div','','guided-comparison'),lang('French',r.French,'fr'),lang('Spanish',r.Spanish,'es'),lang('English',r.English,'en'),r['Usage / frame / trap']?E('p',r['Usage / frame / trap'],'muted'):null);}
const titles={intro:'Start',read:'Read',discover:'Learn',recall:'Recall',exercise:'Apply',listen:'Listen',produce:'Produce',recognize:'Explore',focus:'Focus',diagnostic:'Diagnostic',reflect:'Reflect'};
export function guidedLesson(ctx){
 const {view,day,resources,mode,load,save,finish,grade,markExercise,isCurrent}=ctx;
 const plan=makePlan(day,resources,mode);let draft=reconcileDraft(load(),plan),stepStart=Date.now(),left=false;
 const host=E('section','','guided-session');view.append(host);
 function persist(){save({dayId:plan.dayId,mode:plan.mode,results:draft.results,seconds:draft.seconds});}
 function tick(){const now=Date.now();if(!document.hidden)draft.seconds+=Math.min(300,Math.max(0,Math.floor((now-stepStart)/1000)));stepStart=now;}
 function complete(value,expectedKey){if(!isCurrent()||left||plan.steps[draft.index]?.key!==expectedKey)return;tick();const step=plan.steps[draft.index];if(!step)return;draft.results[step.key]=value;
  if(step.kind==='recall'&&['match','self','again'].includes(value))grade(step.ref,value!=='again');
  if(step.kind==='exercise'&&['self','again'].includes(value))markExercise(step.ref);
  draft.index++;persist();draw();
 }
 function draw(){
  if(!isCurrent())return;host.replaceChildren();
  const done=Object.keys(draft.results).length;
  const bar=E('progress');bar.max=plan.steps.length;bar.value=done;bar.setAttribute('aria-label','Lesson progress');
  const header=add(E('div','','guided-header'),row(link('← Daily plan','#learn/'+encodeURIComponent(day.id)),E('span',mode==='quick'?'10-minute session':'Full session','eyebrow')),E('h1',day.theme),bar,E('p',done+' / '+plan.steps.length+' steps · '+Math.round(draft.seconds/60)+' active minutes (approx.)','muted'));
  host.append(header);
  if(plan.missing.length)host.append(E('p','Some referenced material is missing: '+plan.missing.join(', ')+'. Check the installed content pack.','notice'));
  if(draft.index>=plan.steps.length){
   const result=sessionSummary(plan,draft.results);
   const summary=add(E('section','','guided-card'),E('h2','Session review'),E('p',result.done+' steps practised · '+result.skipped+' skipped'),E('p',result.recall+' recalled / self-assessed successfully; '+result.again+' need another attempt.'),E('p','These are practice outcomes, not a CEFR score.','muted'));
   if(!left){summary.append(button(mode==='quick'?'Save short session':'Save full session',()=>{if(left)return;left=true;tick();finish({mode,seconds:draft.seconds,...result,missing:plan.missing.length});draw();},'primary'));}
   else summary.append(E('p','Session saved.','notice'),link('Return to daily plan →','#learn/'+encodeURIComponent(day.id)));
   summary.append(button('Restart this session',()=>{if(!confirm('Clear this session’s step history? Existing flashcard grades and completed study records remain.'))return;draft={index:0,results:{},seconds:0};left=false;stepStart=Date.now();persist();draw();}));
   host.append(summary);return;
  }
  const s=plan.steps[draft.index],card=add(E('section','','guided-card'),E('div',titles[s.kind]+' · '+(draft.index+1),'eyebrow'),E('h2',s.title));host.append(card);
  const next=(label='Continue')=>card.append(row(button(label,()=>complete('done',s.key),'primary')));
  const skip=()=>card.append(button('Skip this step',()=>complete('skip',s.key),'guided-skip'));
  if(s.kind==='intro'||s.kind==='reflect'){card.append(E('p',s.text));next(s.kind==='intro'?'Begin lesson':'See session review');}
  else if(s.kind==='read'){card.append(E('p',s.text||'Read the chapter, then return here.'));for(const ch of s.chapters||[])card.append(E('p'),link(ch.title+' →','#chapter/'+encodeURIComponent(rid(ch))));next('I studied a section');skip();}
  else if(s.kind==='focus'){card.append(E('p',s.text),link(s.focus.label+' · '+s.focus.id+' →',s.focus.href));next('Reviewed focus resource');skip();}
  else if(s.kind==='diagnostic'){card.append(E('p',s.text),link('Open '+s.level+' diagnostic →','#assessments/'+s.level));next('I completed the planned diagnostic');skip();}
  else if(s.kind==='discover'){card.append(comparison(s.record));next('Try to recall it');}
  else if(s.kind==='recall'){
   const r=s.record;const prompt=s.direction==='es'?r.Spanish:r.English;
   card.append(lang(s.direction==='es'?'Spanish prompt':'English prompt',prompt,s.direction==='es'?'es':'en'));
   const input=E('input');input.type='text';input.lang='fr';input.autocomplete='off';input.setAttribute('aria-label','Your answer in French');input.placeholder='Type the French expression…';
   const feedback=E('div','','guided-feedback');feedback.setAttribute('aria-live','polite');
   let checked=false;
   const check=()=>{if(checked)return;const result=checkAnswer(input.value,r.French);if(result==='empty'){feedback.replaceChildren(E('p','Type an answer, or use Reveal.'));return;}show(result);};
   function show(result){if(checked)return;checked=true;input.disabled=true;submit.disabled=true;reveal.disabled=true;
    const text=result==='match'?'Matches the textbook answer.':result==='accent'?'Close: check the accents.':'Compare your answer with the model. Another natural translation may also be valid.';
    feedback.replaceChildren(E('p',text,result==='match'?'guided-correct':'notice'),comparison(r));
    feedback.append(row(button('Needs practice',()=>complete('again',s.key)),result==='reveal'?null:button(result==='match'?'Continue':'My answer is equivalent',()=>complete(result==='match'?'match':'self',s.key),'primary')));
   }
   const submit=button('Check answer',check,'primary'),reveal=button('Reveal model',()=>show('reveal'));
   input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();check();}});
   card.append(input,row(submit,reveal),feedback);skip();
  }
  else if(s.kind==='exercise'){
   const r=s.record;card.append(E('p','Optional supporting exercise within the existing study budget.','muted'),E('p',r.Prompt||r.prompt||r.question||'Complete the assigned exercise.'));
   const input=E('textarea');input.rows=4;input.setAttribute('aria-label','Your practice answer');input.placeholder='Work out your answer before revealing the model.';
   card.append(input);const reveal=button('Compare with model',()=>{reveal.disabled=true;input.disabled=true;
    card.append(E('h3','Model answer'),E('p',r['Model answer']||r['Model answer or scoring']||r.answer||'Review the assigned reference.'),E('p',r['Explanation / review']||r.explanation||'','muted'),row(button('Needs practice',()=>complete('again',s.key)),button('Practised successfully',()=>complete('self',s.key),'primary')));});card.append(reveal);skip();
  }
  else if(s.kind==='listen'){card.append(E('p',s.text));for(const unit of ctx.listeningUnits||[])card.append(link('Optional assigned listening · '+unit.title,'#listen/'+encodeURIComponent(unit.id)));card.append(link('Open listening laboratory →','#listen'));next('I completed listening');skip();}
  else if(s.kind==='produce'){card.append(E('p',s.text));const area=E('textarea');area.rows=5;area.lang='fr';area.placeholder='Optional practice notes; not saved or transmitted.';area.setAttribute('aria-label','Optional French production notes');card.append(area,E('p','Speak aloud or write independently. Self-assess clarity and accuracy.','muted'));next('I practised production');skip();}
  else if(s.kind==='recognize'){for(const r of s.records)card.append(comparison(r));next('Reviewed optional words');skip();}
  const focus=card.querySelector('h2');if(focus){focus.tabIndex=-1;focus.focus({preventScroll:true});}
 }
 persist();draw();
}
