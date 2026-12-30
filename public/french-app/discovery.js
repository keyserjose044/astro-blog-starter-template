// Resource directory for the explicitly published French content only.
// The build generates a small section-heading index, not a copy of chapter prose.
import {BANKS,fold} from './encyclopedia.js';
import {chapterGroups} from './reader.js';

export const dictionaryHref=(query='',bank='all')=>'#dictionary'+(query||bank!=='all'?'/'+encodeURIComponent(query)+(bank!=='all'?'/'+encodeURIComponent(bank):''):'');
const docHref=(kind,id,section='')=>'#'+kind+'/'+encodeURIComponent(id)+(section?'/'+encodeURIComponent(section):'');
const cleanHeading=s=>s.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g,'$2').replace(/\[\[([^\]]+)\]\]/g,'$1').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*_`]/g,'').trim();
export function extractHeadings(markdown){
 const headings=[];let fence='';
 for(const line of String(markdown??'').split(/\r?\n/)){
  const s=line.trim(),f=s.match(/^(\x60{3,}|~{3,})/);
  if(f){if(!fence)fence=f[0][0];else if(f[0][0]===fence)fence='';continue;}
  if(fence)continue;
  const h=s.match(/^#{2,3}\s+(.+)$/);
  if(h){const title=cleanHeading(h[1]);if(title)headings.push(title);}
 }
 return [...new Set(headings)];
}
export async function makeDiscoveryIndex(manifest,read){
 const documents=[];
 for(const [kind,items] of [['chapter',manifest.chapters],['reference',manifest.references]]){
  for(const item of items){
   const payload=await read(item.path);
   if(typeof payload?.markdown!=='string')throw Error('Missing discovery source: '+item.path);
   documents.push({kind,id:item.id,headings:extractHeadings(payload.markdown)});
  }
 }
 return {schema:1,edition:manifest.edition,documents};
}
const bankDescriptions={
 vocabulary:'Words, expressions and translations',idioms:'Idiomatic speech, slang and register',falseFriends:'Misleading cognates and translation traps',verbs:'Infinitives and conjugated forms, tense, mood and person',grammar:'Grammar rules and related chapters',constructions:'French sentence patterns and structural bridges',collocations:'Natural word combinations',nuances:'Synonyms, distinctions and subtle meaning',families:'Related roots and word families',familyMembers:'Individual words in each family',patterns:'Prefixes, suffixes and word formation',contrastTriads:'Spanish and English meaning contrasts',phrasebank:'Natural and structural comparative phrases'
};
const kinds={chapter:'Textbook',reference:'Appendix',bank:'Encyclopedia bank',reading:'Trilingual reading',listen:'Listening unit'};
export function catalogResources(manifest,passages,units=[],index=null){
 const rows=[],sections=new Map();
 if(index?.schema===1&&index.edition===manifest.edition&&Array.isArray(index.documents)){
  for(const x of index.documents)if(['chapter','reference'].includes(x.kind)&&Array.isArray(x.headings))sections.set(x.kind+':'+x.id,x.headings.filter(h=>typeof h==='string'));
 }
 for(const [kind,items] of [['chapter',manifest.chapters],['reference',manifest.references]])for(const item of items){
  const group=kind==='chapter'?chapterGroups.find(g=>parseInt(item.id,10)>=g.min&&parseInt(item.id,10)<=g.max)?.name||'Textbook':'Appendix '+(String(item.id).match(/^[A-Z]+/)?.[0]||'');
  rows.push({kind,id:item.id,title:item.title,group,href:docHref(kind,item.id),headings:sections.get(kind+':'+item.id)||[]});
 }
 for(const b of BANKS)if(manifest.preview?b[0]==='vocabulary':manifest.datasets[b[0]]){
  rows.push({kind:'bank',id:b[0],title:b[1],group:bankDescriptions[b[0]],href:dictionaryHref('',b[0]),headings:[]});
 }
 for(const p of passages)rows.push({kind:'reading',id:p.id,title:p.title,group:p.level+' · '+p.genre,aliases:[p.es,p.en],href:docHref('readings',p.id),headings:[]});
 for(const u of units)rows.push({kind:'listen',id:u.id,title:u.title,group:u.level,href:docHref('listen',u.id),headings:[]});
 return rows;
}
export function filterResources(rows,query='',kind='all'){
 const q=fold(query),words=q.split(/\s+/).filter(Boolean),matches=[];
 const hits=s=>words.every(w=>fold(s).includes(w));
 for(const row of rows){
  if(kind!=='all'&&row.kind!==kind)continue;
  const title=[row.title,...(row.aliases||[])].join(' '),meta=[title,row.group,row.id,kinds[row.kind]].join(' ');
  const headings=q?row.headings.filter(h=>hits(h)||(!hits(title)&&hits(title+' '+h))):row.headings;
  if(q&&!hits(meta)&&!headings.length)continue;
  const rank=!q?0:fold(title)===q?4:fold(title).includes(q)?3:hits(title)?2:headings.some(h=>fold(h).includes(q))?1:0;
  matches.push({...row,matchedHeadings:q?headings.slice(0,4):[],rank});
 }
 return matches.sort((a,b)=>b.rank-a.rank);
}
const E=(tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
const link=(text,href,cls='')=>{const a=E('a',text,cls);a.href=href;return a;};
const button=(text,fn)=>{const b=E('button',text);b.type='button';b.addEventListener('click',fn);return b;};
const number=n=>Number(n).toLocaleString();
export function searchForm(initial=''){
 const form=E('form','','discovery-form'),input=E('input');
 input.type='search';input.placeholder='Try “subjunctive”, “pronunciation”, “verb”…';input.setAttribute('aria-label','Search academy resources');input.value=initial;
 const go=E('button','Search resources','primary');go.type='submit';form.append(input,go);
 form.addEventListener('submit',e=>{e.preventDefault();location.hash='#explore'+(input.value.trim()?'/'+encodeURIComponent(input.value.trim()):'');});
 return form;
}
export function createDiscovery({view,manifest,passages,units,index,initial=''}){
 const catalog=catalogResources(manifest,passages,units,index);
 view.append(E('h1','Explore the academy'),E('p',index?'Search chapter and appendix titles and section headings, readings, listening units and encyclopedia banks.':'Search available resource titles, readings, listening units and encyclopedia banks. Full section-heading search is available in the hosted edition.','muted'));
 const controls=E('section','','panel discovery-controls'),input=E('input'),select=E('select'),label=E('label','Resource type','discovery-type');
 input.type='search';input.value=initial;input.placeholder='Search topics, titles, or a level…';input.setAttribute('aria-label','Search resources');select.setAttribute('aria-label','Resource type');
 for(const [k,t] of [['all','All resources'],...Object.entries(kinds)]){
  const count=catalog.filter(x=>k==='all'||x.kind===k).length;if(!count)continue;
  const o=E('option',t+' ('+number(count)+')');o.value=k;select.append(o);
 }
 label.append(select);controls.append(input,label);view.append(controls);
 const dictionary=E('div','','discovery-lookup');view.append(dictionary);
 const count=E('p','','muted');count.setAttribute('role','status');const results=E('div','','discovery-results');view.append(count,results);
 const nav=E('div','','row discovery-pagination'),prev=button('← Previous',()=>{page--;draw();}),next=button('Next →',()=>{page++;draw();});nav.append(prev,next);view.append(nav);
 let page=0;
 function draw(){
  const query=input.value.trim(),rows=filterResources(catalog,query,select.value),pages=Math.max(1,Math.ceil(rows.length/24));
  page=Math.min(Math.max(0,page),pages-1);count.textContent=number(rows.length)+' resources'+(pages>1?' · page '+(page+1)+' of '+pages:'');
  dictionary.replaceChildren(query?link('Look up “'+query+'” in the trilingual encyclopedia →',dictionaryHref(query),'discovery-dictionary'):link('Search individual words and phrases in the encyclopedia →','#dictionary','discovery-dictionary'));
  results.replaceChildren();
  for(const r of rows.slice(page*24,page*24+24)){
   const card=E('article','','discovery-card'),meta=E('p',kinds[r.kind]+' · '+r.group,'muted'),title=E('h2');title.append(link(r.title,r.href));card.append(meta,title);
   if(r.matchedHeadings.length){
    const list=E('ul','','discovery-matches');
    for(const h of r.matchedHeadings){const li=E('li');li.append(link(h,docHref(r.kind,r.id,h)));list.append(li);}
    card.append(list);
   }
   results.append(card);
  }
  if(!rows.length)results.append(E('p','No resource titles or headings match. Try a shorter query, another resource type, or the encyclopedia link above.','panel'));
  prev.disabled=page===0;next.disabled=page>=pages-1;nav.hidden=pages===1;
 }
 const reset=()=>{page=0;draw();};input.addEventListener('input',reset);select.addEventListener('change',reset);draw();
}
export function bankDirectory(manifest){
 const shell=E('div','','discovery-banks');
 for(const b of BANKS)if(manifest.preview?b[0]==='vocabulary':manifest.datasets[b[0]]){
  const a=link('',dictionaryHref('',b[0]),'discovery-bank');
  a.append(E('strong',b[1]),E('span',bankDescriptions[b[0]],'muted'));shell.append(a);
 }
 return shell;
}
