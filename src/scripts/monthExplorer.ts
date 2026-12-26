import { getDailyMeta, getYear, movementMiles, type DailyRecord } from '../utils/dailyData';
import { spring } from '../data/spring2025';
import { may2025GuitarMinutes } from '../data/may2025Practice';

const labels = { sleep:'Sleep', guitar:'Guitar', miles:'Distance', work:'Work', audio:'Audiobooks', language:'Languages' };
type Key = keyof typeof labels;
type Entry = Record<Key, number|null> & { title?:string|null };
const keys = Object.keys(labels) as Key[];
const pad = (n:number) => String(n).padStart(2,'0');
const name = (id:string) => new Date(id+'-01T12:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
const size = (id:string) => new Date(Date.UTC(+id.slice(0,4),+id.slice(5),0)).getUTCDate();
const num = (v:unknown) => typeof v==='number' && Number.isFinite(v) && v>=0 ? v : null;
const format = (key:Key,n:number) => {
  if (key==='miles') return +n.toFixed(2)+' mi';
  const min=Math.round(n*(key==='sleep'||key==='work'?60:1));
  return min<60 ? min+'m' : Math.floor(min/60)+'h'+(min%60?' '+min%60+'m':'');
};
function saved(id:string):Entry[] {
  if(id==='2025-05') return may2025GuitarMinutes.map(guitar=>({guitar,work:null,sleep:null,miles:null,audio:null,language:null}));
  if(!Object.hasOwn(spring,id)) return [];
  const m=spring[id as keyof typeof spring];
  return m.sleep.map((sleep,i)=>({sleep,guitar:m.guitar[i],audio:m.audio[i],miles:m.miles[i],work:m.work[i],language:null,
    title:id==='2025-03'&&i===26?'The Courage to Be Disliked':null}));
}
function records(year:DailyRecord[],id:string,through:string) {
  const out:(Entry|undefined)[]=Array(size(id));
  for(const r of year){
    if(!r.date.startsWith(id+'-')||r.date>through||r.status==='partial') continue;
    const i=+r.date.slice(8)-1;
    if(i>=0 && i<out.length) out[i]={sleep:num(r.sleep.hours),work:num(r.work.hours),guitar:num(r.hobbies.guitarMinutes),
      audio:num(r.audiobook.minutes),miles:num(movementMiles(r)),language:num(r.hobbies.languageMinutes),title:r.audiobook.title};
  }
  return out;
}
type Days=(Entry|undefined)[];
const values=(rows:Days,k:Key)=>rows.map(d=>d?.[k]).filter((v):v is number=>v!=null);
const sum=(vs:number[])=>vs.reduce((a,b)=>a+b,0);
const average=(vs:number[])=>sum(vs)/vs.length;
export function mountExplorer(){
  const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
  const btn=(id:string)=>el<HTMLButtonElement>(id);
  const select=el<HTMLSelectElement>('period'), slider=el<HTMLInputElement>('scrub');
  const query=new URLSearchParams(location.search);
  let key=keys.find(k=>k===query.get('metric'))||'sleep';
  let id=query.get('month')||'', day=Number(query.get('day')), rows:Days=[], previous:Days=[];
  let months:string[]=[], through='', version=0;
  const tiles=new Map<Key,HTMLButtonElement>();
  function sync(){
    const url=new URL(location.href);
    url.searchParams.set('month',id);
    url.searchParams.set('metric',key);
    url.searchParams.set('day',pad(day));
    history.replaceState(null,'',url);
  }
  function inspect(n:number){
    day=n;
    slider.value=String(day);
    const date=id+'-'+pad(n), item=rows[n-1], v=item?.[key];
    const short=name(id).split(' ')[0]+' '+n;
    const detail=short+' · '+(v==null?'No '+labels[key].toLowerCase()+' entry':format(key,v)+' '+labels[key].toLowerCase());
    slider.setAttribute('aria-valuetext',detail);
    el('day-label').textContent=detail;
    el('bars').querySelector('.chosen')?.classList.remove('chosen');
    el('bars').children[n-1]?.classList.add('chosen');
    const link=el<HTMLAnchorElement>('open');
    link.hidden=!item;
    link.href='/stats/?date='+date+'#daily';
    el('details').textContent=item?keys.filter(k=>k!==key&&item[k]!=null).map(k=>labels[k]+' '+format(k,item[k]!)).join(' · '):'No completed log for this date.';
    el('listening').textContent=item?.title?'Listening to '+item.title:'';
    sync();
  }
  function render(){
    const vs=values(rows,key);
    const peak=Math.max(...vs), low=Math.min(...vs);
    const peakDay=rows.findIndex(r=>r?.[key]===peak)+1;
    const lowDay=rows.findIndex(r=>r?.[key]===low)+1;
    for(const [k,tile] of tiles){
      const data=values(rows,k);
      tile.hidden=!data.length;
      tile.setAttribute('aria-pressed',String(k===key));
      tile.querySelector('strong')!.textContent=data.length?format(k,k==='sleep'?average(data):sum(data)):'';
    }
    const short=name(id).split(' ')[0];
    const active=vs.filter(v=>v>0).length;
    el('headline').textContent=peak===low ? labels[key]+' · '+format(key,peak)+' on every recorded day'
      : key==='sleep'? 'Sleep ranged from '+format(key,low)+' on '+short+' '+lowDay+' to '+format(key,peak)+' on '+short+' '+peakDay
      : labels[key]+' on '+active+' of '+vs.length+' logged days. Peak of '+format(key,peak)+' on '+short+' '+peakDay+'.';
    const before=values(previous,key);
    const delta=average(vs)-average(before);
    const change=format(key,Math.abs(delta));
    const same=change==='0m'||change==='0 mi';
    const compare=before.length?' · '+(same?'About the same as':change+(delta>0?' more':' less')+' per day than')+' in '+name(months[months.indexOf(id)-1]).split(' ')[0]+' ('+before.length+' entries)':'';
    el('compare').textContent= format(key,average(vs))+' per recorded day · '+vs.length+' entries'+compare;
    const count=rows.length;
    slider.max=String(count);
    el('first').textContent=short.slice(0,3)+' 1';
    el('last').textContent=short.slice(0,3)+' '+count;
    el('bars').replaceChildren(...Array.from({length:count},(_,i)=>{
      const v=rows[i]?.[key],bar=document.createElement('span'),fill=document.createElement('i');
      bar.title=short+' '+(i+1)+' · '+(v==null?'No entry':format(key,v));
      if(v==null)bar.className='missing';
      else fill.style.height=v===0?'2px':Math.max(3,100*v/peak)+'%';
      bar.append(fill);
      bar.onclick=()=>inspect(i+1);
      return bar;
    }));
    el('coverage').textContent='Sleep is a daily average. Other tiles show totals. Gray marks indicate missing data. Blue ticks count as zero.';
    inspect(Number.isInteger(day)&&day>=1&&day<=count?day:peakDay);
  }
  for(const k of keys){
    const b=document.createElement('button');
    b.append(k==='sleep'?'Avg. sleep':labels[k],document.createElement('strong'));
    b.onclick=()=>{key=k;day=0;render()};
    tiles.set(k,b);el('tiles').append(b);
  }
  slider.oninput=()=>inspect(+slider.value);
  function showBooks(){
    const titles=new Map<string,number>();
    rows.forEach((row,i)=>{const title=row?.title?.trim();if(title&&!titles.has(title))titles.set(title,i+1)});
    el('books').hidden=!titles.size;
    el('titles').replaceChildren(...Array.from(titles,([title,d])=>{
      const b=document.createElement('button');
      b.textContent=name(id).slice(0,3)+' '+d+' · '+title;
      b.onclick=()=>{day=d;if(values(rows,'audio').length)key='audio';render();slider.focus()};
      return b;
    }));
  }
  async function load(target:string,initialDay=0){
    const seq=++version;
    id=target;day=initialDay;select.value=id;
    const index=months.indexOf(id);
    btn('prev').disabled=index===0;btn('next').disabled=index===months.length-1;
    el('results').hidden=true;btn('retry').hidden=true;
    el('notice').textContent='Loading '+name(id)+'…';
    const year=+id.slice(0,4), prior=months[index-1];
    previous=[];rows=[];
    let fallback=false;
    try {
      if(!through) throw Error();
      const data=await getYear(year);
      if(seq!==version)return;
      rows=records(data,id,through);
      if(prior&&+prior.slice(0,4)===year)previous=records(data,prior,through);
      if(!rows.some(Boolean))throw Error();
    }catch{
      if(seq!==version)return;
      rows=saved(id);previous=prior?saved(prior):[];fallback=true;
    }
    const available=keys.filter(k=>values(rows,k).length);
    btn('retry').hidden=!fallback&&!!available.length;
    if(!available.length){el('notice').textContent='No completed entries available for '+name(id)+'. Try another month or retry.';return}
    if(!available.includes(key))key=available[0];
    el('notice').textContent=(fallback?'Saved snapshot · ':'')+rows.filter(Boolean).length+' of '+size(id)+' days · Choose a stat to see its daily values.';
    el('may').hidden=id!=='2025-05';
    el('results').hidden=false;showBooks();render();
    if(!fallback&&prior&&+prior.slice(0,4)!==year){
      try{
        const earlier=await getYear(+prior.slice(0,4));
        if(seq===version){previous=records(earlier,prior,through);render()}
      }catch{ /* The selected month remains usable without the comparison. */ }
    }
  }
  async function init(){
    const seq=++version;
    btn('random').disabled=btn('prev').disabled=btn('next').disabled=select.disabled=true;
    try {
      const meta=await getDailyMeta({force:!!months.length});
      if(seq!==version)return;
      through=meta.latestCompleteDate||meta.dataThrough||'';
      months=meta.availableYears.slice().sort().flatMap(y=>Array.from({length:12},(_,i)=>y+'-'+pad(i+1))).filter(m=>m<=through.slice(0,7));
      if(!months.length)throw Error();
    }catch{
      through='';months=[...Object.keys(spring),'2025-05'];
    }
    select.replaceChildren(...months.map(m=>new Option(name(m),m)));
    select.disabled=btn('random').disabled=false;
    const last=months[months.length-1];
    const defaultMonth=through&&Number(through.slice(8))<size(last)&&months.length>1?months[months.length-2]:last;
    void load(months.includes(id)?id:through?defaultMonth:'2025-03',day);
  }
  select.onchange=()=>void load(select.value);
  btn('next').onclick=()=>void load(months[months.indexOf(id)+1]);
  btn('prev').onclick=()=>void load(months[months.indexOf(id)-1]);
  btn('random').onclick=()=>{const pool=months.filter(m=>m!==id);if(pool.length)void load(pool[Math.floor(Math.random()*pool.length)])};
  btn('retry').onclick=()=>void init();
  void init();
}
