import { movementMiles, type DailyRecord } from '../utils/dailyData';
import { spring2026 } from '../data/spring2026';
import { guitar2024, sleep2023 } from '../data/annualSnapshots';
import { audio2025 } from '../data/audio2025';
import { spring } from '../data/spring2025';
import { may2025GuitarMinutes } from '../data/may2025Practice';

export const labels = { sleep:'Sleep', guitar:'Guitar', miles:'Distance', work:'Work', audio:'Audiobooks', language:'Languages' };
export type Key = keyof typeof labels;
export type Entry = Record<Key, number|null> & { title?:string|null };
export const keys = Object.keys(labels) as Key[];
export const pad = (n:number) => String(n).padStart(2,'0');
export const name = (id:string) => new Date(id+'-01T12:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
export const size = (id:string) => new Date(Date.UTC(+id.slice(0,4),+id.slice(5),0)).getUTCDate();
const num = (v:unknown) => typeof v==='number' && Number.isFinite(v) && v>=0 ? v : null;
export const format = (key:Key,n:number) => {
  if (key==='miles') return +n.toFixed(2)+' mi';
  const min=Math.round(n*(key==='sleep'||key==='work'?60:1));
  return min<60 ? min+'m' : Math.floor(min/60)+'h'+(min%60?' '+min%60+'m':'');
};
export function heatLevel(value:number, min:number, max:number) {
  return value===0 ? 0 : max===min ? 5 : 1+Math.round(4*(value-min)/(max-min));
}
export const savedMonths = [
  ...[2023,2024,2025].flatMap(year => Array.from({length:12},(_, i) => year+'-'+pad(i+1))),
  ...Object.keys(spring2026),
];
export function saved(id:string):Entry[] {
  if (Object.hasOwn(spring2026,id)) {
    const m = spring2026[id as keyof typeof spring2026];
    return m.sleep.map((sleep,i)=>({sleep,guitar:m.guitar[i],audio:null,miles:null,work:null,language:null}));
  }
  if (!savedMonths.includes(id)) return [];
  const index = Number(id.slice(5))-1;
  if (id.startsWith('2023-')) {
    return sleep2023[index].map(sleep => ({sleep,guitar:null,audio:null,miles:null,work:null,language:null}));
  }
  if (id.startsWith('2024-')) {
    return guitar2024[index].map(guitar => ({guitar,sleep:null,audio:null,miles:null,work:null,language:null}));
  }
  const audio = audio2025[index];
  const m = spring[id as keyof typeof spring];
  return audio.map((minutes,i)=>({
    audio:minutes, sleep:m?.sleep[i]??null, work:m?.work[i]??null, miles:m?.miles[i]??null,
    guitar:id==='2025-05'?may2025GuitarMinutes[i]:m?.guitar[i]??null, language:null,
    title:id==='2025-03'&&i===26?'The Courage to Be Disliked':null,
  }));
}
export function records(year:DailyRecord[],id:string,through:string) {
  const out:(Entry|undefined)[]=Array(size(id));
  for(const r of year){
    if(!r.date.startsWith(id+'-')||r.date>through||r.status==='partial') continue;
    const i=+r.date.slice(8)-1;
    if(i>=0 && i<out.length) out[i]={sleep:num(r.sleep.hours),work:num(r.work.hours),guitar:num(r.hobbies.guitarMinutes),
      audio:num(r.audiobook.minutes),miles:num(movementMiles(r)),language:num(r.hobbies.languageMinutes),title:r.audiobook.title};
  }
  return out;
}
export type Days=(Entry|undefined)[];
export const values=(rows:Days,k:Key)=>rows.map(d=>d?.[k]).filter((v):v is number=>v!=null);
export const sum=(vs:number[])=>vs.reduce((a,b)=>a+b,0);
export const average=(vs:number[])=>sum(vs)/vs.length;

export const aggregate=(key:Key,vs:number[])=>key==='sleep'?average(vs):sum(vs);
export function highlight(key:Key,rows:Days){
  const vs=values(rows,key);
  const max=Math.max(...vs);
  return rows.findIndex(d=>d?.[key]===max)+1;
}
export const tileMap=()=>new Map(keys.map(k=>[k,document.querySelector<HTMLButtonElement>('[data-metric-key="'+k+'"]')!] as const));
export function showTotals(tiles:ReturnType<typeof tileMap>,rows:Days,key:Key) {
  for (const [k,tile] of tiles) {
    const data=values(rows,k);
    tile.hidden=!data.length;
    tile.setAttribute('aria-pressed',String(k===key));
    tile.querySelector('strong')!.textContent=data.length?format(k,aggregate(k,data)):'';
    tile.title=data.length?data.length+' recorded days':'';
  }
}
