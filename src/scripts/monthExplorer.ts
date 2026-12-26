import { getDailyMeta, getYear } from '../utils/dailyData';
import { savedMonths, labels, keys, pad, name, size, format, saved, records, values, average, tileMap, showTotals, type Key, type Days } from './archiveMetrics';

export function mountExplorer(){
  const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
  const btn=(id:string)=>el<HTMLButtonElement>(id);
  const select=el<HTMLSelectElement>('period'), slider=el<HTMLInputElement>('scrub');
  const query=new URLSearchParams(location.search);
  let key=keys.find(k=>k===query.get('metric'))||'sleep';
  let id=query.get('month')||'', day=Number(query.get('day')), rows:Days=[], previous:Days=[];
  let months:string[]=[], through='', version=0;
  const tiles=tileMap();
  function sync(){
    const url=new URL(location.href);
    url.searchParams.set('month',id);
    url.searchParams.set('metric',key);
    url.searchParams.set('day',pad(day));
    history.replaceState(null,'',url);
    el<HTMLAnchorElement>('to-year').href='/years/?year='+id.slice(0,4)+'&month='+id.slice(5)+'&metric='+key+'&day='+pad(day);
    el<HTMLAnchorElement>('to-day').href=rows[day-1]?'/stats/?date='+id+'-'+pad(day)+'#daily':'/stats/#daily';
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
    showTotals(tiles,rows,key);
    const short=name(id).split(' ')[0];
    const active=vs.filter(v=>v>0).length;
    el('headline').textContent=peak===low ? labels[key]+' · '+format(key,peak)+' per recorded day'
      : key==='sleep'? 'Sleep ranged from '+format(key,low)+' to '+format(key,peak)
      : labels[key]+' on '+active+' of '+vs.length+' recorded days';
    el('metric-label').textContent=labels[key]+' by day';
    const before=values(previous,key);
    const delta=before.length?average(vs)-average(before):0;
    const change=format(key,Math.abs(delta));
    const same=change==='0m'||change==='0 mi';
    const compare=before.length?' · '+(same?'About the same as':change+(delta>0?' more':' less')+' per day than')+' in '+name(months[months.indexOf(id)-1]).split(' ')[0]+' ('+before.length+' entries)':'';
    el('compare').textContent= (key==='sleep'&&peak!==low?'Lowest on '+short+' '+lowDay:'Average of '+format(key,average(vs))+' per recorded day')+
      (peak!==low?' · Peak of '+format(key,peak)+' on '+short+' '+peakDay:'')+compare;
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
    el('coverage').textContent=vs.length+' entries · Gray marks show missing values. Short blue ticks show zero.';
    inspect(Number.isInteger(day)&&day>=1&&day<=count?day:peakDay);
  }
  for(const [k,b] of tiles) b.onclick=()=>{key=k;day=0;render()};
  slider.oninput=()=>inspect(+slider.value);
  function showBooks(){
    const titles=new Map<string,number>();
    rows.forEach((row,i)=>{const title=row?.title?.trim();if(title&&!titles.has(title))titles.set(title,i+1)});
    el('books').hidden=!titles.size;
    el('book-count').textContent=String(titles.size);
    el('titles').replaceChildren(...Array.from(titles,([title,d])=>{
      const b=document.createElement('button');
      const stamp=document.createElement('span');
      stamp.textContent=name(id).slice(0,3)+' '+d;
      b.append(stamp,title);
      b.onclick=()=>{day=d;if(values(rows,'audio').length)key='audio';render();slider.focus()};
      return b;
    }));
  }
  async function load(target:string,initialDay=0){
    const seq=++version;
    id=target;day=initialDay;select.value=id;
    el<HTMLAnchorElement>('to-day').href='/stats/#daily';
    const index=months.indexOf(id);
    btn('prev').disabled=index===0;btn('next').disabled=index===months.length-1;
    el('results').hidden=true;btn('retry').hidden=true;
    el<HTMLAnchorElement>('to-year').href='/years/?year='+id.slice(0,4)+'&month='+id.slice(5)+'&metric='+key;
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
      rows=saved(id);
      const priorDate = new Date(id+'-01T00:00:00Z');
      priorDate.setUTCMonth(priorDate.getUTCMonth()-1);
      previous=prior===priorDate.toISOString().slice(0,7)?saved(prior):[];
      fallback=true;
    }
    const available=keys.filter(k=>values(rows,k).length);
    btn('retry').hidden=!fallback&&!!available.length;
    if(!available.length){el('notice').textContent='No completed entries available for '+name(id)+'. Try another month or retry.';return}
    if(!available.includes(key))key=available[0];
    el('notice').textContent=(fallback?'Saved snapshot · ':'')+rows.filter(Boolean).length+' of '+size(id)+' days logged';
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
      through='';months=savedMonths;
    }
    select.replaceChildren(...months.map(m=>new Option(name(m),m)));
    select.disabled=btn('random').disabled=false;
    const last=months[months.length-1];
    const defaultMonth=through&&Number(through.slice(8))<size(last)&&months.length>1?months[months.length-2]:last;
    void load(months.includes(id)?id:through?defaultMonth:'2026-03',day);
  }
  select.onchange=()=>void load(select.value);
  btn('next').onclick=()=>void load(months[months.indexOf(id)+1]);
  btn('prev').onclick=()=>void load(months[months.indexOf(id)-1]);
  btn('random').onclick=()=>{const pool=months.filter(m=>m!==id);if(pool.length)void load(pool[Math.floor(Math.random()*pool.length)])};
  btn('retry').onclick=()=>void init();
  void init();
}
