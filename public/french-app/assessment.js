// Assessment runner for original H1/H2 diagnostic tasks. Not an official CEFR exam.
export const LEVELS=['A1','A2','B1','B2','C1','C2'];
export const SKILLS=['Listening','Reading','Writing','Speaking','Grammar','Mediation'];
const core=SKILLS.slice(0,4);
const text=v=>String(v??'').trim();
const maxPoints=item=>Number(item['Raw max points']);
const safeNumber=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;
const round=n=>Math.round(n*100)/100;
export const RUBRICS={
 Writing:[['Task achievement','Requested elements, relevant content, genre and length appropriate to level'],['Organization','Logical sequence, cohesive links, appropriate paragraphing'],['Vocabulary','Range, precision, collocation and word choice'],['Grammar and spelling','Structures, agreement, spelling and punctuation'],['Register and communicative effectiveness','Audience, tone, clarity and nuance']],
 Speaking:[['Task achievement','Answers prompt and responds to unplanned follow-ups'],['Fluency and organization','Sustained speech and coherent sequencing'],['Vocabulary','Range, precision, circumlocution and idiomatic choices'],['Grammar','Control of structures and recovery from errors'],['Pronunciation and interaction','Intelligibility, turn-taking, repairs and register; do not penalize accent alone']],
 Mediation:[['Preservation of key facts','Keep relevant facts and figures'],['Preservation of uncertainty/stance','Keep conditions, reservations and source viewpoint'],['Clarity for the audience','Explain clearly for the intended audience'],['Appropriate register','Match audience and situation'],['Avoidance of invented information','Do not add unsupported claims']]
};
const scale=['No usable evidence / not attempted','Isolated evidence; repeated breakdowns','Frequent gaps; considerable support needed','Adequate overall; noticeable gaps','Mostly effective; occasional limitations','Consistent, effective and independent'];
export function parsePassages(markdown,kind){
 const map=new Map();let level='',current=null;
 function flush(){if(current){const body=current.lines.join('\n').trim();if(body)map.set(current.id,{...current,text:body});}current=null;}
 for(const line of String(markdown??'').split(/\r?\n/)){
  const l=line.match(/^# (A1|A2|B1|B2|C1|C2) [—–-]/);if(l){flush();level=l[1];continue;}
  if(/^#{1,3} /.test(line)){flush();const h=line.match(/^### (Listening|Reading) ([12]): (.+)$/);if(h&&h[1]===kind&&level)current={id:level+'-'+kind[0]+h[2],level,title:h[3],lines:[]};continue;}
  if(current){if(/^\s*1\.\s/.test(line)){flush();continue;}current.lines.push(line);}
 }
 flush();return map;
}
export function makeAssessment(items,h1,h2){
 const passages=new Map([...parsePassages(h1,'Reading'),...parsePassages(h2,'Listening')]);
 const errors=[],seen=new Set();
 for(const l of LEVELS)for(const skill of SKILLS){const rows=items.filter(x=>x.Level===l&&x.Skill===skill);const expected=['Listening','Reading','Grammar'].includes(skill)?10:skill==='Mediation'?1:2;if(rows.length!==expected)errors.push(l+' '+skill+' count');}
 for(const x of items){
  if(seen.has(x.ID))errors.push('Duplicate '+x.ID);seen.add(x.ID);
  if(!LEVELS.includes(x.Level)||!SKILLS.includes(x.Skill)||!text(x.Prompt)||!text(x['Model answer or scoring']))errors.push('Invalid '+x.ID);
  const expected={Listening:2,Reading:2,Writing:25,Speaking:25,Grammar:1,Mediation:10}[x.Skill];if(maxPoints(x)!==expected)errors.push('Points '+x.ID);
  if(['Listening','Reading'].includes(x.Skill)){const p=passages.get(x.ID.split('-').slice(0,2).join('-'));if(!p||p.title!==x['Source title'])errors.push('Passage '+x.ID);}
 }
 if(passages.size!==24)errors.push('Expected 24 source passages');
 return {items,passages,errors};
}
export function sourcesFor(item,passages){
 let ids=[];
 const l=item.Level;
 if(['Reading','Listening'].includes(item.Skill))ids=[item.ID.split('-').slice(0,2).join('-')];
 else if(item.Skill==='Mediation')ids=({A1:['A1-R1'],A2:['A2-R1'],B1:['B1-R1'],B2:['B2-R2'],C1:['C1-L2'],C2:['C2-R1','C2-R2']})[l]||[];
 else if(['C1-W1','C1-S1','C2-W1'].includes(item.ID))ids=[l+'-R1',l+'-R2'];
 else if(item.ID==='C2-S1')ids=['C2-L1','C2-L2'];
 return ids.map(k=>passages.get(k)).filter(Boolean);
}
export function scoreAssessment(items,marks){
 const result={skills:{},total:null,grammar:null,mediation:null,complete:false};
 for(const skill of SKILLS){
  const rows=items.filter(x=>x.Skill===skill);if(!rows.length)continue;
  const scored=rows.filter(x=>Number.isFinite(marks[x.ID]));
  if(!scored.length)continue;
  const raw=scored.reduce((n,x)=>n+safeNumber(marks[x.ID],maxPoints(x)),0);
  const max=scored.reduce((n,x)=>n+maxPoints(x),0),expected=rows.reduce((n,x)=>n+maxPoints(x),0);
  if(core.includes(skill)){
   // Receptive skills are reported only once all ten questions have been scored.
   const productive=skill==='Writing'||skill==='Speaking';
   const points=productive?round(raw/scored.length):scored.length===rows.length?round(raw*25/expected):null;
   result.skills[skill]={points,raw,max,scored:scored.length,items:rows.length,provisional:scored.length!==rows.length};
  }else result[skill.toLowerCase()]={points:round(raw),max:expected,scored:scored.length,items:rows.length,provisional:scored.length!==rows.length};
 }
 result.complete=core.every(k=>result.skills[k]&&result.skills[k].points!==null&&!result.skills[k].provisional);
 if(result.complete)result.total=round(core.reduce((n,k)=>n+result.skills[k].points,0));
 return result;
}
export function remediation(result,level){
 const out=[],p=k=>result.skills[k]?.provisional?null:result.skills[k]?.points;
 const gap=(a,b)=>Number.isFinite(p(a))&&Number.isFinite(p(b))&&p(a)-p(b)>=5;
 if(gap('Reading','Listening'))out.push(['Reading leads listening by 5+ points. Try short dictations, native audio and sound-confusion review.','59']);
 if(gap('Reading','Speaking'))out.push(['Reading leads speaking by 5+ points. Retell without a script and practise with an interrupting conversation partner.','60']);
 if(gap('Speaking','Writing'))out.push(['Speaking leads writing by 5+ points. Transcribe speech, correct agreement and rewrite in a formal register.','61']);
 if(result.grammar&&!result.grammar.provisional&&result.grammar.points<7)out.push(['Grammar below 7/10. Review the target construction and make ten fresh examples.','10']);
 if(result.mediation&&!result.mediation.provisional&&result.mediation.points<7)out.push(['Mediation below 7/10. Check lost qualifications, figures and invented implications.','63']);
 if(result.complete){
  if(result.total<50||core.some(k=>p(k)<10))out.push(['Remediate this level before escalating.','']);
  else if(result.total>=75&&core.every(k=>p(k)>=15))out.push(['On fresh material, this pattern suggests readiness to try the next level, subject to tutor confirmation for productive skills. It is not a certification.','']);
  else out.push(['Use targeted practice and reassess with fresh material.','']);
 }
 if(['C1','C2'].includes(level))out.push(['Advanced proficiency requires longer authentic sources and independent examiner feedback.','58']);
 return out;
}
export function validateAssessmentHistory(source){
 if(!Array.isArray(source))return [];
 return source.slice(-200).filter(v=>v&&LEVELS.includes(v.level)&&['full',...SKILLS].includes(v.scope)&&Number.isFinite(v.date)&&v.date>=0&&v.date<=8640000000000000).map(v=>{
  const marks={};if(v.marks&&typeof v.marks==='object')for(const [id,val] of Object.entries(v.marks)){
   if(!new RegExp('^'+v.level+'-(?:[LR][12]-0[1-5]|[WS][12]|G(?:0[1-9]|10)|M1)$').test(id)||!Number.isFinite(val))continue;
   const max=id.includes('-G')?1:id.includes('-M')?10:/-[WS]/.test(id)?25:2;
   if(val>=0&&val<=max)marks[id]=val;
  }
  return {level:v.level,scope:v.scope,date:v.date,marks,method:v.method==='partner'?'partner':'self',listeningMode:v.listeningMode==='partner'?'partner':v.listeningMode==='tts'?'tts':'none'};
 });
}
const E=(tag,v='',c='')=>{const n=document.createElement(tag);if(v!==''&&v!=null)n.textContent=String(v);if(c)n.className=c;return n;};
const add=(n,...children)=>{n.append(...children.filter(Boolean));return n;};
const btn=(t,fn,c='')=>{const b=E('button',t,c);b.type='button';b.addEventListener('click',fn);return b;};
const link=(t,h)=>{const a=E('a',t);a.href=h;return a;};
const panel=(...n)=>add(E('section','','panel'),...n);
const row=(...n)=>add(E('div','','row'),...n);
const field=(t,n)=>add(E('label'),E('span',t,'lang-label'),n);
function options(list,label){const s=E('select');s.setAttribute('aria-label',label);for(const [v,t] of list){const o=E('option',t);o.value=v;s.append(o);}return s;}
function scoreCard(result,level){
 const p=panel(E('h2','Diagnostic profile'));
 for(const k of core){const s=result.skills[k];const b=E('progress');b.max=25;b.value=s?.points??0;b.setAttribute('aria-label',k+' score');p.append(row(E('strong',k),E('span',s?.points!=null?s.points+' / 25'+(s.provisional?' (provisional)':''):'Not fully assessed','muted')),b);}
 p.append(E('h3',result.total!==null?result.total+' / 100 · four-skill total':'No four-skill total until all core tasks are rated'));
 for(const k of ['grammar','mediation'])if(result[k])p.append(E('p',k[0].toUpperCase()+k.slice(1)+': '+result[k].points+' / '+result[k].max+(result[k].provisional?' (partial)':'')));
 for(const [msg,ch] of remediation(result,level))p.append(row(E('span',msg),ch?link('Chapter '+ch,'#chapter/'+ch):null));
 return p;
}
export function assessmentLab(ctx){
 const {view,bank,history,onSave,isCurrent,registerCleanup,initialLevel}=ctx;
 view.append(E('h1','Assessments'),E('p','Original A1–C2 home diagnostics. These are not official DELF/DALF exams, validated placement tests or proof of a CEFR level.','notice'));
 if(bank.errors.length){view.append(panel(E('h2','Assessment assets incomplete'),E('p',bank.errors.slice(0,12).join('; '))));return;}
 const host=E('div','','assessment-lab');view.append(host);
 let current=0,closed=false,ttsUsed=false,partnerUsed=false;
 const stop=()=>{if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();};
 registerCleanup(()=>{closed=true;stop();});
 const active=()=>!closed&&isCurrent();
 function menu(){
  host.replaceChildren();const level=options(LEVELS.map(l=>[l,l]),'Assessment level'),scope=options([['full','Complete diagnostic'],...SKILLS.map(s=>[s,s])],'Assessment scope');
  if(LEVELS.includes(initialLevel))level.value=initialLevel;
  const method=options([['self','Self-assessment'],['partner','Partner / tutor assessment']],'Assessment method');
  host.append(panel(E('h2','Choose a diagnostic'),E('p','35 items per level. Start with A2 or B1 if uncertain. Work without translation aids; score the original material after attempting it.'),row(field('Level',level),field('Scope',scope),field('Scorer',method)),btn('Start assessment',()=>start(level.value,scope.value,method.value),'primary')));
  const h=panel(E('h2','Saved assessment history'),E('p','Scores stay on this browser and in progress backups. Retesting the same paper measures practice as well as ability.','muted'));
  for(const a of history().slice().reverse()){
   const r=scoreAssessment(bank.items.filter(x=>x.Level===a.level&&(a.scope==='full'||a.scope===x.Skill)),a.marks);
   const date=new Date(a.date).toLocaleDateString();const d=E('details');d.append(E('summary',a.level+' · '+a.scope+' · '+date+(r.total!==null?' · '+r.total+'/100':'')),scoreCard(r,a.level),E('p','Scorer: '+a.method+' · Listening: '+a.listeningMode,'muted'));h.append(d);
  }
  if(!history().length)h.append(E('p','No saved attempts yet.','muted'));host.append(h);
 }
 function start(level,scope,method){
  ttsUsed=false;partnerUsed=false;let index=0,review=false,marks={},responses={},saved=false;
  const rows=bank.items.filter(x=>x.Level===level&&(scope==='full'||x.Skill===scope));
  const sections=SKILLS.map(s=>({skill:s,items:rows.filter(x=>x.Skill===s)})).filter(x=>x.items.length);
  function draw(){
   if(!active())return;stop();const token=++current;host.replaceChildren();
   if(index>=sections.length){
    const result=scoreAssessment(rows,marks);host.append(scoreCard(result,level));
    const save=btn('Save attempt',()=>{if(saved||!active())return;saved=true;onSave({level,scope,method,date:Date.now(),marks,listeningMode:ttsUsed?'tts':partnerUsed?'partner':'none'});save.disabled=true;host.append(E('p','Attempt saved. Your response text and audio were not stored.','notice'));},'primary');
    host.append(row(save,btn('Back to assessment library',()=>{if(!saved&&!confirm('Discard this unsaved attempt?'))return;menu();})));return;
   }
   const section=sections[index],skill=section.skill;
   host.append(row(btn('Exit assessment',()=>{if(confirm('Discard this unsaved attempt?')){stop();menu();}}),E('span',level+' · '+(index+1)+' / '+sections.length+' sections','muted')),E('h2',skill+(review?' · Score your work':' · Attempt')));
   const form=panel();host.append(form);
   const sourceSeen=new Set();const sourceBox=item=>{
    for(const p of sourcesFor(item,bank.passages)){
     if(sourceSeen.has(p.id))continue;sourceSeen.add(p.id);
     const box=panel(E('h3',p.title));
     if(p.id.includes('-L')&&!review){
      const msg=E('p','Listen twice, or ask a partner to read the script.','muted');
      const read=btn('Play French TTS',()=>{
       if(!active()||token!==current)return;
       if(typeof speechSynthesis==='undefined'||typeof SpeechSynthesisUtterance==='undefined'){msg.textContent='Browser TTS unavailable. Use a partner reader.';return;}
       const voices=speechSynthesis.getVoices(),voice=voices.find(v=>/^fr(?:-|_)/i.test(v.lang)&&v.localService);
       if(!voice){msg.textContent='No local French voice found. Use a partner reader; install a French system voice if desired.';return;}
       stop();const utter=new SpeechSynthesisUtterance(p.text);utter.lang='fr-FR';utter.voice=voice;utter.rate=1;ttsUsed=true;speechSynthesis.speak(utter);msg.textContent='Synthetic browser voice · practice alternative.';
      });const d=E('details');d.append(E('summary','Partner-only script (do not open as candidate)'),E('p',p.text,'assessment-source'));d.addEventListener('toggle',()=>{if(d.open)partnerUsed=true;});
      box.append(row(read,btn('Stop audio',stop)),msg,d);
     }else box.append(E('p',p.text,'assessment-source'));
     form.append(box);
    }
   };
   const scoring=[];
   for(const item of section.items){
    sourceBox(item);
    const q=panel(E('span',item.ID+' · /'+maxPoints(item),'eyebrow'),E('p',item.Prompt));
    if(!review){
     const input=E('textarea');input.rows=RUBRICS[skill]?6:2;input.maxLength=16000;input.value=responses[item.ID]||'';input.setAttribute('aria-label',item.ID+' response');input.placeholder=skill==='Speaking'?'Speak aloud with a partner; optional notes…':'Your response…';
     input.addEventListener('input',()=>{responses[item.ID]=input.value;});q.append(input);
    }else{
     q.append(E('span','Your response / notes','lang-label'),E('p',responses[item.ID]||'(No written response recorded)','assessment-source'));
     if(RUBRICS[skill]){
      const max=skill==='Mediation'?2:5;
      const controls=RUBRICS[skill].map(([title,description])=>{
       const labels=Array.from({length:max+1},(_,i)=>[String(i),i+' · '+(max===2?['Absent / misleading','Partial','Complete'][i]:scale[i])]);
       const s=options([['','Select rating'],...labels],title);q.append(E('p',description,'muted'),field(title,s));return s;
      });
      scoring.push({item,get:()=>controls.every(s=>s.value!=='')?controls.reduce((n,s)=>n+Number(s.value),0):null});
     }else{
      q.append(E('span','Model answer / expected meaning','lang-label'),E('p',item['Model answer or scoring'],'fr'));
      const values=skill==='Grammar'?[['0','0 · Incorrect'],['0.5','0.5 · Minor error'],['1','1 · Correct']]:[['0','0 · Wrong / missing'],['1','1 · Partial'],['2','2 · Complete correct meaning']];
      const s=options([['','Select score'],...values],item.ID+' score');q.append(field('Award points',s));scoring.push({item,get:()=>s.value===''?null:Number(s.value)});
     }
    }
    form.append(q);
   }
   if(!review){
    form.append(E('p','Submitting this section reveals its scripts and answers. Complete every prompt first. Speaking can be performed aloud without written notes.','muted'),btn('Finish section and reveal scoring',()=>{if(token!==current||!confirm('Finish this section and reveal the scoring material?'))return;review=true;draw();},'primary'));
   }else{
    const msg=E('p','','muted');msg.setAttribute('role','status');
    form.append(btn('Save section and continue',()=>{if(token!==current)return;const values=scoring.map(x=>[x.item.ID,x.get()]);if(values.some(x=>x[1]===null)){msg.textContent='Assign a score to each question or criterion first.';return;}for(const [id,v] of values)marks[id]=v;index++;review=false;draw();},'primary'),msg);
   }
  }
  draw();
 }
 menu();
}
