// Local French activity history. No personal data is transmitted.
export const ACTIVITIES=['reading','guided','review','listening','assessment','reference','manual'];
const DAY=86400000;
const cap=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
export function dayKey(now=new Date()){const d=new Date(now);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
export function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
function offsetDate(s,n){const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function validateActivity(source){
 const out={};if(!source||typeof source!=='object'||Array.isArray(source))return out;
 for(const [date,x] of Object.entries(source).filter(([d])=>validDate(d)).sort(([a],[b])=>a.localeCompare(b)).slice(-3660)){
  if(!x||typeof x!=='object')continue;
  const seconds={};let remaining=86400;for(const k of ACTIVITIES){const v=cap(x.seconds?.[k],remaining);if(v)seconds[k]=v;remaining-=v;}
  const counts={};for(const k of ['reviews','again','hard','good','easy','stages','assessments','sessions']){const n=cap(x.counts?.[k],1000000);if(n)counts[k]=n;}
  if(Object.keys(seconds).length||Object.keys(counts).length)out[date]={seconds,counts};
 }
 return out;
}
export function addActivity(source,date,{kind,seconds=0,counts={}}={}){
 if(!validDate(date))return source;
 const old=source[date]||{seconds:{},counts:{}},next={seconds:{...old.seconds},counts:{...old.counts}};
 if(ACTIVITIES.includes(kind)&&seconds>0){const remaining=Math.max(0,86400-totalSeconds(old));next.seconds[kind]=(next.seconds[kind]||0)+Math.min(remaining,cap(seconds,86400));}
 for(const k of ['reviews','again','hard','good','easy','stages','assessments','sessions'])if(counts[k]>0)next.counts[k]=cap((next.counts[k]||0)+cap(counts[k],1000000),1000000);
 return validateActivity({...source,[date]:next});
}
export const totalSeconds=d=>Object.values(d?.seconds||{}).reduce((n,x)=>n+x,0);
export function hasStudy(d){return totalSeconds(d)>0||Object.values(d?.counts||{}).some(x=>x>0);}
export function summarize(source,today=dayKey()){
 const rows=Object.entries(source).filter(([date,x])=>validDate(date)&&date<=today&&hasStudy(x)).sort(([a],[b])=>a.localeCompare(b));
 const counts={},seconds={};
 for(const [,x] of rows){for(const k of ACTIVITIES)seconds[k]=(seconds[k]||0)+(x.seconds?.[k]||0);for(const [k,v] of Object.entries(x.counts||{}))counts[k]=(counts[k]||0)+v;}
 let current=0,d=hasStudy(source[today])?today:offsetDate(today,-1);while(hasStudy(source[d])){current++;d=offsetDate(d,-1);}
 let longest=0,run=0,previous='';for(const [date] of rows){run=previous&&offsetDate(previous,1)===date?run+1:1;longest=Math.max(longest,run);previous=date;}
 const recent=rows.filter(([d])=>d>=offsetDate(today,-6)).reduce((n,[,x])=>n+totalSeconds(x),0);
 return {days:rows.length,current,longest,seconds,counts,total:Object.values(seconds).reduce((n,v)=>n+v,0),recent};
}
export function calendarCells(year,month){
 const first=new Date(Date.UTC(year,month,1)),n=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 return [...Array(first.getUTCDay()).fill(null),...Array.from({length:n},(_,i)=>new Date(Date.UTC(year,month,i+1)).toISOString().slice(0,10))];
}
export function csvActivity(source){
 const cols=['date','french_minutes_estimated',...ACTIVITIES.map(x=>x+'_minutes'),'review_actions','again','hard','good','easy','listening_stages','assessments','guided_sessions'];
 const lines=[cols.join(',')];
 for(const [date,d] of Object.entries(source).sort(([a],[b])=>a.localeCompare(b))){
  const mins=n=>(n/60).toFixed(2);
  lines.push([date,mins(totalSeconds(d)),...ACTIVITIES.map(k=>mins(d.seconds?.[k]||0)),...['reviews','again','hard','good','easy','stages','assessments','sessions'].map(k=>d.counts?.[k]||0)].join(','));
 }
 return lines.join('\r\n')+'\r\n';
}
// Accumulate visible, recently active time only; cap delayed ticks to avoid
// counting sleep/background time. Time belongs to actual local calendar dates.
export function makeClock({getKind,onTime,now=()=>Date.now(),visible=()=>!document.hidden}){
 let last=now(),lastInput=last,remainder=0,remainderKey='';
 function flush(){
  const t=now(),kind=getKind(),start=Math.max(last,t-15000),end=Math.min(t,lastInput+90000);
  last=t;
  if(!kind||!visible()||end<=start){if(!kind||!visible()){remainder=0;remainderKey='';}return;}
  let cursor=start;
  while(cursor<end){
   const d=new Date(cursor),boundary=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime(),to=Math.min(end,boundary),date=dayKey(cursor),key=date+'|'+kind;
   if(key!==remainderKey){remainder=0;remainderKey=key;}
   const elapsed=to-cursor+remainder,sec=Math.floor(elapsed/1000);remainder=elapsed-sec*1000;
   if(sec>0)onTime(date,kind,sec);cursor=to;
  }
 }
 return {flush,touch(){flush();lastInput=now();},reset(){last=now();lastInput=last;remainder=0;remainderKey='';}};
}
const E=(t,s='',c='')=>{const n=document.createElement(t);if(s!==''&&s!=null)n.textContent=String(s);if(c)n.className=c;return n;};
const add=(n,...children)=>{n.append(...children.filter(Boolean));return n;};
const button=(t,f,c='')=>{const n=E('button',t,c);n.type='button';n.addEventListener('click',f);return n;};
const panel=(...n)=>add(E('section','','panel'),...n);
const row=(...n)=>add(E('div','','row'),...n);
const link=(t,h)=>{const n=E('a',t);n.href=h;return n;};
const min=s=>Math.round(s/60);
const format=s=>s>=3600?(s/3600).toFixed(1)+' h':min(s)+' min';
const label=k=>({reading:'Textbook reading',guided:'Guided lessons',review:'Vocabulary review',listening:'Listening / speaking',assessment:'Assessments',reference:'Dictionary / references',manual:'Manual additional practice'})[k]||k;
export function activityDashboard(ctx){
 const {view,getState,onManual,base,isCurrent,assessmentItems=[],scoreAssessment,vocabularyIds}=ctx;
 const host=E('div','','activity-dashboard');view.append(host);
 let month=new Date();month=new Date(month.getFullYear(),month.getMonth(),1);
 let selected=dayKey();
 function draw(){
  if(!isCurrent())return;
  host.replaceChildren();const state=getState(),data=state.activity||{},today=dayKey(),s=summarize(data,today);
  const stats=E('div','','grid activity-metrics');
  for(const [v,t] of [[format(s.total),'Estimated practice'],[s.days,'Active days'],[s.current+' d','Current streak'],[format(s.recent),'Last 7 days']])stats.append(panel(E('div',v,'stat'),E('p',t,'muted')));
  host.append(stats,E('p','Time is an estimate of visible, recently active academy use; periods without interaction after 90 seconds are excluded. Records begin with v0.8. Earlier completion marks are not backfilled with invented dates or time.','muted'));
  const cal=panel(E('h2','Study calendar'));const nav=row(button('←',()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);draw();}),E('strong',month.toLocaleDateString(undefined,{month:'long',year:'numeric'})),button('→',()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);draw();}));nav.classList.add('activity-calendar-nav');cal.append(nav);
  const grid=E('div','','activity-calendar');for(const t of ['Su','Mo','Tu','We','Th','Fr','Sa'])grid.append(E('small',t,'weekday'));
  for(const date of calendarCells(month.getFullYear(),month.getMonth())){
   if(!date){grid.append(E('span'));continue;}
   const seconds=totalSeconds(data[date]),has=hasStudy(data[date]);const b=button(String(Number(date.slice(-2))),()=>{selected=date;draw();},'activity-day');
   b.dataset.intensity=String(seconds>=2700?4:seconds>=1800?3:seconds>=600?2:has?1:0);b.setAttribute('aria-pressed',String(selected===date));b.setAttribute('aria-label',date+', '+min(seconds)+' estimated minutes'+(has?', activity recorded':''));if(date===today)b.dataset.today='true';grid.append(b);
  }
  cal.append(grid,row(E('small','Less'),...Array.from({length:5},(_,i)=>{const x=E('span','','activity-key');x.dataset.intensity=String(i);return x;}),E('small','More')));
  const detail=data[selected];cal.append(E('h3',selected),E('p',hasStudy(detail)?format(totalSeconds(detail))+' · '+(detail.counts?.reviews||0)+' review actions · '+(detail.counts?.stages||0)+' audio stages':'No activity recorded.'));
  if(detail)for(const k of ACTIVITIES)if(detail.seconds?.[k])cal.append(row(E('span',label(k)),E('strong',format(detail.seconds[k]))));
  cal.append(E('p','Longest recorded streak: '+s.longest+' days.','muted'));host.append(cal);
  const time=panel(E('h2','Where your time goes'));
  if(!s.total)time.append(E('p','Study activity will appear here after you use the academy.','muted'));
  for(const k of ACTIVITIES)if(s.seconds[k]){const bar=E('progress');bar.max=s.total;bar.value=s.seconds[k];bar.setAttribute('aria-label',label(k));time.append(row(E('span',label(k)),E('strong',format(s.seconds[k]))),bar);}host.append(time);
  const reviews=panel(E('h2','Vocabulary review history'));
  const cards=Object.entries(state.cards||{}).filter(([id])=>!vocabularyIds||vocabularyIds.has(id)).map(([,card])=>card),due=cards.filter(c=>c.due<=Date.now()).length;
  reviews.append(E('p',cards.length+' practised vocabulary records · '+due+' scheduled cards due now'),E('p',(s.counts.reviews||0)+' recorded review actions since v0.8'));
  const reviewTotal=['again','hard','good','easy'].reduce((n,k)=>n+(s.counts[k]||0),0);
  if(reviewTotal)for(const k of ['again','hard','good','easy']){const bar=E('progress');bar.max=reviewTotal;bar.value=s.counts[k]||0;bar.setAttribute('aria-label',k+' review actions');reviews.append(row(E('span',k[0].toUpperCase()+k.slice(1)),E('strong',String(s.counts[k]||0))),bar);}
  reviews.append(E('p','Self-ratings describe recall practice, not measured long-term retention.','muted'),link('Practise due cards →','#practice'));host.append(reviews);
  const skill=panel(E('h2','Skill development'),E('p','Saved diagnostic scores, grouped by level. These are self/tutor practice results rather than certified proficiency.','muted'));
  const attempts=state.assessments||[];
  for(const l of ['A1','A2','B1','B2','C1','C2']){
   const rows=attempts.filter(a=>a.level===l&&a.scope==='full').sort((a,b)=>a.date-b.date);
   const scores=rows.map(a=>({a,r:scoreAssessment(assessmentItems.filter(x=>x.Level===l),a.marks)})).filter(x=>x.r.complete);
   if(!scores.length)continue;
   const last=scores.at(-1);skill.append(E('h3',l+' · '+last.r.total+'/100'));
   for(const k of ['Listening','Reading','Writing','Speaking']){const bar=E('progress');bar.max=25;bar.value=last.r.skills[k].points;bar.setAttribute('aria-label',l+' '+k);skill.append(row(E('span',k),E('strong',last.r.skills[k].points+'/25')),bar);}
   const history=E('details');history.append(E('summary',scores.length+' full diagnostic attempt(s)'));for(const x of scores.slice(-20))history.append(E('p',new Date(x.a.date).toLocaleDateString()+' · '+x.r.total+'/100 · '+x.a.method));skill.append(history);
  }
  skill.append(link('Open assessments →','#assessments'));host.append(skill);
  const manual=panel(E('h2','Additional French practice'),E('p','Log only French minutes not already measured here (e.g. a conversation away from the academy). Do not re-add time already in your LLZ daily total.','muted'));
  const date=E('input');date.type='date';date.value=today;date.max=today;date.setAttribute('aria-label','Practice date');
  const duration=E('input');duration.type='number';duration.min='1';duration.max='720';duration.placeholder='Minutes';duration.setAttribute('aria-label','Additional French practice minutes');
  const msg=E('p','','muted');msg.setAttribute('role','status');
  manual.append(row(date,duration,button('Add minutes',()=>{const n=Number(duration.value);if(!validDate(date.value)||date.value>today||!Number.isInteger(n)||n<1||n>720){msg.textContent='Enter a valid date and 1–720 whole minutes.';return;}onManual(date.value,n*60);selected=date.value;const d=new Date(date.value+'T12:00:00');month=new Date(d.getFullYear(),d.getMonth(),1);draw();})),msg);
  host.append(manual);
  const exp=panel(E('h2','LifeLoggerz daily log'),E('p','Export French-only activity grouped by actual local date, ready to reconcile with your existing languageMinutes column. Your public LLZ archive is not changed automatically.','muted'));
  exp.append(button('Download French activity CSV',()=>{const url=URL.createObjectURL(new Blob([csvActivity(getState().activity||{})],{type:'text/csv;charset=utf-8'}));const a=E('a');a.href=url;a.download='llz-french-daily-activity.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'primary'),row(link('View LLZ language statistics →',base+'stats/?metric=languageMinutes#graphs'),link('Languages pursuit →',base+'pursuits/?pursuits=languages#calendar')));
  host.append(exp);
 }
 draw();
}
