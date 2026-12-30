import { getDailyMeta, getYear } from '../utils/dailyData';
import {
  heatLevel, savedMonths, keys, labels, pad, name, size, format, saved, records, values, aggregate,
  tileMap, showTotals, highlight, type Days,
} from './archiveMetrics';

interface Month { id: string; days: Days; }

export function mountYear() {
  const el = <T extends HTMLElement=HTMLElement>(id:string) => document.getElementById(id) as T;
  const btn = (id:string) => el<HTMLButtonElement>(id);
  const select = el<HTMLSelectElement>('period');
  const query = new URLSearchParams(location.search);
  const tiles = tileMap();
  let key = keys.find(k=>k===query.get('metric')) || 'guitar';
  let year = Number(query.get('year'));
  let focusMonth = Number(query.get('month'));
  let focusDay = Number(query.get('day'));
  let years:number[] = [];
  let through = '';
  let months:Month[] = [];
  let version = 0;

  function render() {
    const rows = months.flatMap(m=>m.days);
    const vs = values(rows,key);
    showTotals(tiles,rows,key);
    const totals = months.map(m=>{
      const v = values(m.days,key);
      return v.length ? aggregate(key,v) : null;
    });
    const best = totals.indexOf(Math.max(...totals.filter((v):v is number=>v!==null)));
    const peak = months[best];
    const active = vs.filter(v=>v>0).length;
    const peakValue = totals[best]!;
    const peakName = name(peak.id).split(' ')[0];
    const positive = vs.filter(v=>v>0);
    const min = positive.length?Math.min(...positive):0;
    const max = Math.max(...vs);
    const monthLink = (id:string) => '/months/?month='+id+'&metric='+key;
    const chosen = months[focusMonth-1]?.days.some(Boolean)?months[focusMonth-1]:peak;
    const day = chosen.days[focusDay-1]?focusDay:highlight(key,chosen.days)||chosen.days.findIndex(Boolean)+1;
    el<HTMLAnchorElement>('to-month').href=monthLink(chosen.id)+'&day='+pad(day);
    el<HTMLAnchorElement>('to-day').href='/stats/?date='+chosen.id+'-'+pad(day)+'#daily';
    const url = new URL(location.href);
    url.searchParams.set('year',String(year));
    url.searchParams.set('metric',key);
    if(!focusMonth)url.searchParams.delete('month');
    if(!focusDay)url.searchParams.delete('day');
    history.replaceState(null,'',url);
    el('metric-label').textContent=labels[key]+' · '+year;
    const same = totals.every(v=>v===null||v===peakValue);
    const peakText=format(key,peakValue);
    const story={
      sleep:'I averaged the most sleep in '+peakName+' at '+peakText+' a night',
      guitar:'I played the most guitar in '+peakName+' ('+peakText+')',
      miles:'I covered the most ground in '+peakName+' ('+peakText+')',
      work:'I logged the most work in '+peakName+' ('+peakText+')',
      audio:'I spent the most time listening in '+peakName+' ('+peakText+')',
      language:'I studied languages most in '+peakName+' ('+peakText+')',
    };
    el('headline').textContent = !max ? 'No '+labels[key].toLowerCase()+' logged on the recorded days'
      : same ? labels[key]+' across '+vs.length+' recorded days'
      : story[key];
    let streak=0, longest=0;
    // Count consecutive calendar days. Missing entries break a run.
    for(const month of months)for(const row of month.days){
      streak=(row?.[key]??0)>0 ? streak+1 : 0;
      longest=Math.max(longest,streak);
    }
    el('compare').textContent = (key==='sleep'
      ? vs.length+' entries · Daily range of '+format(key,Math.min(...vs))+' to '+format(key,max)
      : active+' active days in '+vs.length+' entries · Longest streak of '+longest+(longest===1?' day':' days'))+
      ' · Select a month or a day to explore it.';
    const map=el('year-map');
    const axis=document.createElement('div');
    axis.className='map-line axis';
    const ticks=document.createElement('div');
    ticks.className='dots';
    for(const n of [1,5,10,15,20,25,31]){
      const tick=document.createElement('span');
      tick.style.gridColumn=String(n);
      tick.textContent=String(n);
      ticks.append(tick);
    }
    const unit=document.createElement('span');
    unit.textContent=key==='sleep'?'Avg.':'Total';
    axis.append('Day',ticks,unit);
    map.replaceChildren(axis);
    months.forEach(({id,days},i)=>{
      const hasData=days.some(Boolean);
      const line=document.createElement(hasData?'a':'div');
      line.className='map-line'+(i===best&&max&&!same?' best':'');
      if(i===focusMonth-1)line.classList.add('selected-month');
      const month=name(id).split(' ')[0];
      const amount=totals[i];
      const total=document.createElement('strong');
      total.textContent=amount===null?'—':format(key,amount);
      const dots=document.createElement('span');
      dots.className='dots';
      dots.setAttribute('aria-hidden','true');
      if(line instanceof HTMLAnchorElement){
        line.href=monthLink(id);
        line.setAttribute('aria-description','Open '+name(id)+', '+labels[key]+', '+(amount===null?'no entries':total.textContent));
        line.addEventListener('click',event=>{
          const n=event.target instanceof HTMLElement?Number(event.target.dataset.day):0;
          if(n&&days[n-1]&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){
            event.preventDefault();
            location.assign(monthLink(id)+'&day='+pad(n));
          }
        });
      }
      for(let j=0;j<size(id);j++){
        const value=days[j]?.[key];
        const dot=document.createElement('i');
        dot.dataset.day=String(j+1);
        dot.dataset.level=value==null?'missing':String(heatLevel(value,min,max));
        dot.title=month+' '+(j+1)+' · '+(value==null?'No entry':format(key,value));
        dots.append(dot);
      }
      line.append(month.slice(0,3),dots,total);
      map.append(line);
    });
    el('min').parentElement!.hidden=!max;
    el('min').textContent=format(key,min);
    el('max').textContent=format(key,max);
    el('coverage').textContent='Each square represents a day. Darker shades mean higher values. Sleep is averaged across recorded days. Other metrics are summed.';
  }

  async function load(y:number) {
    const seq=++version;
    year=y;
    select.value=String(y);
    const index=years.indexOf(y);
    btn('prev').disabled=index===0;
    btn('next').disabled=index===years.length-1;
    btn('random').disabled=years.length<2;
    btn('retry').hidden=true;
    el('results').hidden=true;
    el<HTMLAnchorElement>('to-day').href='/stats/#daily';
    el<HTMLAnchorElement>('to-month').href='/months/';
    el('notice').textContent='Opening '+y+'…';
    let offline=false;
    const ids=Array.from({length:12},(_,i)=>y+'-'+pad(i+1));
    try {
      if(!through)throw Error();
      const data=await getYear(y);
      if(seq!==version)return;
      months=ids.map(id=>({id,days:records(data,id,through)}));
      if(!months.some(m=>m.days.some(Boolean)))throw Error();
    }catch{
      if(seq!==version)return;
      offline=true;
      months=ids.map(id=>({id,days:saved(id)}));
    }
    const rows=months.flatMap(m=>m.days);
    const available=keys.filter(k=>values(rows,k).length);
    btn('retry').hidden=!offline;
    if(!available.length){
      el('notice').textContent='No records available for '+y+'. Choose another year or retry.';
      return;
    }
    if(!available.includes(key))key=available[0];
    const count=rows.filter(Boolean).length;
    const length=ids.reduce((n,id)=>n+size(id),0);
    const coverage: Record<number,string> = {
      2023:'Sleep only', 2024:'Guitar only',
      2025:'Full year of audiobooks, other metrics partial', 2026:'Feb–Apr sleep and guitar',
    };
    el('notice').textContent=offline?'Saved data · '+coverage[y]:count+' of '+length+' days logged';
    el('results').hidden=false;
    render();
  }
  async function init(){
    btn('prev').disabled=btn('next').disabled=btn('random').disabled=select.disabled=true;
    btn('retry').hidden=true;
    el('results').hidden=true;
    el('notice').textContent='Opening the archive…';
    try {
      const meta=await getDailyMeta({force:!!years.length});
      through=meta.latestCompleteDate||meta.dataThrough||'';
      years=meta.availableYears.map(Number).filter(n=>n<=+through.slice(0,4)).sort((a,b)=>a-b);
      if(!years.length)throw Error();
    }catch{
      through='';
      years=[...new Set(savedMonths.map(id=>Number(id.slice(0,4))))];
    }
    select.replaceChildren(...years.map(y=>new Option(String(y),String(y))));
    select.disabled=false;
    void load(years.includes(year)?year:years[years.length-1]);
  }
  function switchYear(y:number){
    focusDay=focusMonth=0;
    void load(y);
  }
  for(const [k,b] of tiles)b.onclick=()=>{key=k;render()};
  select.onchange=()=>switchYear(+select.value);
  btn('prev').onclick=()=>switchYear(years[years.indexOf(year)-1]);
  btn('next').onclick=()=>switchYear(years[years.indexOf(year)+1]);
  btn('random').onclick=()=>{
    const other=years.filter(y=>y!==year);
    if(other.length)switchYear(other[Math.floor(Math.random()*other.length)]);
  };
  btn('retry').onclick=()=>void init();
  void init();
}
