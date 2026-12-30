// Trilingual encyclopedia. All text is rendered via DOM textContent, never raw HTML.
export const BANKS=[
 ['vocabulary','Vocabulary',['French','Spanish','English'],['Part of speech','Category','Register','Study priority','Usage / frame / trap']],
 ['idioms','Idioms & slang',['French','Spanish','English'],['Category','Register','Region','Mental bridge / usage note']],
 ['falseFriends','False friends',['French','Spanish meaning','English meaning'],['Trap language','Misleading association','French for the intended meaning','Usage note']],
 ['verbs','Verb conjugations',['Infinitive','Spanish','English','French form'],['Tense or form','Person','Auxiliary in model']],
 ['grammar','Grammar rules',['Topic','French','Spanish natural or bridge','English'],['Domain','Rule','Watch for','Related chapters']],
 ['constructions','French constructions',['construction','french','spanish_natural','english_natural'],['spanish_structural','english_structural','category','register','mechanism','trap']],
 ['collocations','Collocations',['French','Spanish','English'],['Category','Note']],
 ['nuances','Synonyms & nuance',['Terms','French example','Spanish example','English example'],['Category','Distinctions','Usage note']],
 ['families','Word families',['Family anchor'],['Domain','Member count','Family note / usage frame','Relationship scope']],
 ['familyMembers','Family members',['French','Spanish','English'],['Family anchor','Part of speech','Role','Domain']],
 ['patterns','Word formation',['French pattern','Spanish meaning cue','English meaning cue','French examples','Spanish examples (aligned order)','English examples (aligned order)'],['Pattern type','Limits and exceptions']],
 ['contrastTriads','Spanish–English contrasts',['Spanish','English','French for Spanish meaning','French for English meaning'],['Spanish meaning (English)','English meaning (Spanish)','Contrast type','Usage note']],
 ['phrasebank','Comparative phrasebank',['French','Spanish','English','French phrase','Natural Spanish','Natural English','Spanish natural','English natural'],['Category','Topic','Register','Structural Spanish','Structural English','Spanish structural','English structural','Spanish structural bridge','English structural bridge','Note','Usage','Mental bridge']]
];
const bankMap=new Map(BANKS.map(x=>[x[0],x]));
const sourceMap={Vocabulary:'vocabulary',Idiom:'idioms',FalseFriend:'falseFriends',Construction:'constructions',Collocation:'collocations',Nuance:'nuances',Phrasebank:'phrasebank',ContrastTriad:'contrastTriads'};
export const fold=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[’‘]/g,"'").replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/\s+/g,' ').trim();
const id=r=>String(r.ID||r.id||r['Rule ID']||'');
const label=r=>r.French||r.Infinitive||r.Topic||r.construction||r.Terms||r['Family anchor']||r['French pattern']||r['French for Spanish meaning']||r['French phrase']||r.french||id(r);
const lang=k=>{if(k==='Infinitive'||k==='construction'||k==='Terms'||k==='Family anchor')return 'fr';if(k==='Spanish meaning (English)')return 'en';if(k==='English meaning (Spanish)')return 'es';if(/^French|^french/.test(k))return 'fr';if(/Spanish|spanish/.test(k))return 'es';if(/English|english/.test(k))return 'en';return '';};
const stripArticle=s=>s.replace(/^(?:le|la|les|un|une|des|du|de la|de l')\s+|^l'/,'');
const accented=s=>String(s??'').normalize('NFC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
export function scoreText(value,q,rawQuery=q){const t=fold(value),raw=accented(value),exact=accented(rawQuery);if(!t||!q)return 0;if(raw===exact)return 160;if(stripArticle(raw)===exact)return 145;if(t===q)return 120;if(stripArticle(t)===q)return 105;if(t.startsWith(q+' ')||t.startsWith(q+"'"))return 85;if(t.startsWith(q))return 70;const parts=t.split(/[^\p{L}\p{N}]+/u);if(parts.includes(q))return 65;if(t.includes(q))return 35;return 0;}
export function makeIndex(bank,rows){
 const spec=bankMap.get(bank);if(!spec)return [];
 return rows.map((r,i)=>{
  const primary=spec[2].filter(k=>r[k]!=null&&r[k]!=='').map(k=>({key:k,lang:lang(k),value:String(r[k])}));
  const extras=spec[3].filter(k=>r[k]!=null&&r[k]!=='').map(k=>String(r[k]));
  // Some historical phrasebank records have nonstandard names. Include remaining values as searchable context.
  if(bank==='phrasebank')for(const [k,v] of Object.entries(r))if(!spec[2].includes(k)&&!spec[3].includes(k)&&v&&typeof v==='string'&&!/review|source|^id$/i.test(k))extras.push(v);
  return {bank,row:r,id:id(r),ordinal:i,primary,extra:fold(extras.join(' ')),context:fold([r.Category,r.Domain,r.Register,r['Part of speech'],r['Study priority'],r['Pattern type'],r.category,r.register].filter(Boolean).join(' '))};
 });
}
export function ranked(index,query,language='all',category=''){
 const q=fold(query);const categoryKey=fold(category);const out=[];
 for(const rec of index){
  if(categoryKey&&!rec.context.includes(categoryKey))continue;
  const fields=language==='all'?rec.primary:rec.primary.filter(f=>f.lang===language);
  let score=q?Math.max(0,...fields.map(f=>scoreText(f.value,q,query))):1;
  if(q&&language==='all'&&!score&&rec.extra.includes(q))score=12;
  if(!score)continue;out.push({...rec,score});
 }
 return out.sort((a,b)=>b.score-a.score||a.ordinal-b.ordinal);
}
export function groupVerbs(rows){const m=new Map();for(const r of rows){const key=r.Infinitive;if(!key)continue;if(!m.has(key))m.set(key,[]);m.get(key).push(r);}return m;}
export function edgeIndex(edges){
 const m=new Map();for(const e of edges){const a=sourceMap[e['Source bank']],b=sourceMap[e['Target bank']];if(!a||!b)continue;for(const [bank,key,other,otherKey] of [[a,e['Source ID'],b,e['Target ID']],[b,e['Target ID'],a,e['Source ID']]]){const k=bank+':'+key;if(!m.has(k))m.set(k,[]);m.get(k).push({bank:other,id:otherKey,type:e['Match type'],matched:e['Matched French'],status:e['Review status']});}}return m;
}
const ids=s=>String(s||'').split(/;\s*|,\s*/).filter(Boolean);
const E=(tag,t='',cls='')=>{const n=document.createElement(tag);if(t!==''&&t!=null)n.textContent=String(t);if(cls)n.className=cls;return n;};
const append=(n,...children)=>{n.append(...children.filter(Boolean));return n;};
const btn=(t,fn,cls='')=>{const n=E('button',t,cls);n.type='button';n.addEventListener('click',fn);return n;};
const link=(t,h)=>{const n=E('a',t);n.href=h;return n;};
const panel=(...children)=>append(E('section','','panel'),...children);
const row=(...children)=>append(E('div','','row'),...children);
const field=(title,control)=>append(E('label'),E('span',title,'lang-label'),control);
const route=(bank,recordId)=>'#entry/'+encodeURIComponent(bank)+':'+encodeURIComponent(recordId);
function line(k,v){if(v==null||v==='')return null;const code=lang(k);const t=E('p',v,code+( /structural/i.test(k)?' bridge':''));if(code)t.lang=code;return append(E('div','','dict-field'),E('span',k.replaceAll('_',' '),'lang-label'),t);}
function selectOptions(options,label){const s=E('select');s.setAttribute('aria-label',label);for(const [v,t] of options){const o=E('option',t);o.value=v;s.append(o);}return s;}
export function createEncyclopedia(ctx){
 const {data,available,saveWord,view,isCurrent}=ctx;
 const cache=new Map(),indexes=new Map();
 async function bankRows(key){if(!cache.has(key))cache.set(key,Promise.resolve(data(key)).then(r=>Array.isArray(r)?r:[]).catch(e=>{cache.delete(key);throw e;}));return cache.get(key);}
 async function index(key){if(!indexes.has(key))indexes.set(key,bankRows(key).then(r=>makeIndex(key,r)).catch(e=>{indexes.delete(key);throw e;}));return indexes.get(key);}
 let edgePromise;
 const getEdges=()=>edgePromise??=(bankRows('lexicalEdges').then(edgeIndex).catch(e=>{edgePromise=null;throw e;}));
 const availableBanks=()=>BANKS.filter(b=>available(b[0]));
 function detailLink(bank,r){return link(label(r),route(bank,id(r)));}
 function resultCard(rec,query=''){
  const b=bankMap.get(rec.bank),r=rec.row;const box=E('article','','dict-result');
  const name=detailLink(rec.bank,r);name.className='dict-headword '+(rec.bank==='grammar'?'':'fr');
  box.append(row(name,E('span',b[1]+' · '+rec.id,'muted')));
  if(rec.bank==='verbs'){box.append(line('French form',r['French form']),line('Tense or form',[r['Tense or form'],r.Person].filter(Boolean).join(' · ')));}
  for(const f of b[2].slice(1,4))if(r[f]&&f!=='French form')box.append(line(f,r[f]));
  const meta=[r['Part of speech'],r.Category||r.Domain,r.Register||r.register].filter(Boolean).join(' · ');if(meta)box.append(E('p',meta,'muted'));
  if(rec.bank==='vocabulary')box.append(saveWord(id(r)));
  return box;
 }
 async function search(initial='',initialBank='all'){
  view.append(E('h1','Linguistic encyclopedia'),E('p','Find a word in any of the three languages, then explore its usage, conjugations and related forms.','muted'),link('Browse all resource types →','#explore'));
  const choices=availableBanks(),bank=selectOptions([['all','All reference banks'],...choices.map(b=>[b[0],b[1]])],'Reference bank'),language=selectOptions([['all','All languages'],['fr','French'],['es','Spanish'],['en','English']],'Search language');
  if(choices.some(b=>b[0]===initialBank))bank.value=initialBank;
  const query=E('input');query.type='search';query.placeholder='Search a word or expression…';query.value=initial;query.setAttribute('aria-label','Search dictionary');
  const category=E('input');category.type='search';category.placeholder='Optional domain or register…';category.setAttribute('aria-label','Filter by domain or register');
  const count=E('p','','muted');count.setAttribute('aria-live','polite');const results=panel();const prev=btn('← Previous',()=>{page--;draw();}),next=btn('Next →',()=>{page++;draw();});
  view.append(panel(query,row(field('Reference bank',bank),field('Search language',language)),field('Domain / register filter',category)),count,results,row(prev,next));
  let page=0,rows=[],request=0,timer;
  function draw(){if(!isCurrent())return;const total=Math.max(1,Math.ceil(rows.length/20));page=Math.max(0,Math.min(page,total-1));count.textContent=rows.length.toLocaleString()+' results · page '+(page+1)+' of '+total;results.replaceChildren();for(const r of rows.slice(page*20,page*20+20))results.append(resultCard(r,query.value));if(!rows.length)results.append(E('p','No matches. Try another language or remove the filter.'));prev.disabled=page===0;next.disabled=page>=total-1;}
  async function run(){
   const token=++request;page=0;count.textContent='Searching…';
   try{
    // On an empty query, show vocabulary only rather than downloading every reference bank.
    const selected=bank.value==='all'?(query.value.trim()||category.value.trim()?choices.map(x=>x[0]):['vocabulary']):[bank.value];
    const groups=await Promise.all(selected.map(index));if(token!==request||!isCurrent())return;
    rows=groups.flatMap(g=>ranked(g,query.value,language.value,category.value)).sort((a,b)=>b.score-a.score||a.bank.localeCompare(b.bank)||a.ordinal-b.ordinal);
    // Collapse conjugation-form hits to one result per infinitive.
    const seen=new Set();rows=rows.filter(r=>{if(r.bank!=='verbs')return true;const k=r.row.Infinitive;if(seen.has(k))return false;seen.add(k);return true;});draw();
   }catch(e){if(token===request&&isCurrent())count.textContent='Unable to search: '+e.message;}
  }
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(run,180);};query.addEventListener('input',schedule);category.addEventListener('input',schedule);bank.addEventListener('change',run);language.addEventListener('change',run);await run();
 }
 async function entry(bank,key){
  if(!bankMap.has(bank)||!available(bank)){view.append(E('h1','Entry unavailable'),link('← Dictionary','#dictionary'));return;}
  const b=bankMap.get(bank),rows=await bankRows(bank),r=rows.find(x=>id(x)===key);if(!isCurrent())return;
  view.append(row(link('← Encyclopedia','#dictionary//'+encodeURIComponent(bank)),link('Explore resources','#explore')));
  if(!r){view.append(E('h1','Entry not found'));return;}
  const main=panel(E('div',b[1]+' · '+key,'eyebrow'),E('h1',label(r),bank==='grammar'?'':'fr'));
  const displayed=new Set();for(const k of [...b[2],...b[3]]){displayed.add(k);if(r[k])main.append(line(k,r[k]));}
  for(const [k,v] of Object.entries(r))if(!displayed.has(k)&&v&&typeof v==='string'&&!/^(ID|id|Rule ID|Source URL|Origin|Review status|review_status|Editorial status)/i.test(k))main.append(line(k,v));
  if(bank==='vocabulary')main.append(saveWord(key));const review=r['Review status']||r.review_status||r['Editorial status'];if(review)main.append(E('p',review,'muted'));
  if(bank==='grammar'){const links=ids(r['Related chapters']).filter(x=>/^\d+[A-Z]?$/.test(x));if(links.length)main.append(row(...links.map(x=>link('Chapter '+x,'#chapter/'+x))));}
  view.append(main);
  if(bank==='verbs'||bank==='vocabulary'||bank==='familyMembers'){
   if(available('verbs')){const verbs=await bankRows('verbs');if(!isCurrent())return;const query=fold(r.Infinitive||r.French),forms=verbs.filter(x=>fold(x.Infinitive)===query);if(forms.length){
    const group=panel(E('h2','Conjugation · '+forms[0].Infinitive),E('p',forms[0].Spanish+' · '+forms[0].English,'muted'));const groups=new Map();for(const f of forms){const t=f['Tense or form'];if(!groups.has(t))groups.set(t,[]);groups.get(t).push(f);}
    for(const [tense,list] of groups){const d=E('details');d.open=/Indicatif présent/i.test(tense);d.append(E('summary',tense));const table=E('table','','dict-conjugation');for(const f of list){const tr=E('tr');const a=E('th',f.Person);a.scope='row';const c=E('td',f['French form'],'fr');c.lang='fr';tr.append(a,c);table.append(tr);}d.append(table);group.append(d);}view.append(group);
   }}
  }
  if(available('familyMembers')&&available('families')&&['vocabulary','families','familyMembers'].includes(bank)){
   const [members,families]=await Promise.all([bankRows('familyMembers'),bankRows('families')]);if(!isCurrent())return;
   const familyIds=new Set(bank==='families'?[key]:bank==='familyMembers'?[r['Family ID']]:members.filter(m=>ids(m['Vocabulary surface-match IDs']).includes(key)||ids(m['Vocabulary noun article-normalized candidates']).includes(key)||fold(m.French)===fold(r.French)).map(m=>m['Family ID']));
   for(const f of families.filter(x=>familyIds.has(id(x)))){const p=panel(E('h2','Word family · '+f['Family anchor']),E('p',f['Family note / usage frame']||''),E('p','Editorial word-formation cluster, not a verified etymological tree.','muted'));for(const m of members.filter(x=>x['Family ID']===id(f))){p.append(row(detailLink('familyMembers',m),E('span',m.Spanish+' · '+m.English,'muted')));}view.append(p);}
  }
  if(available('lexicalEdges')){
   const edges=(await getEdges()).get(bank+':'+key)||[];if(!isCurrent())return;
   if(edges.length){const p=panel(E('h2','Related reference entries'),E('p','Candidate associations by written form or context. They are not necessarily synonyms or verified sense matches.','notice'));const grouped=new Map();for(const e of edges){const k=e.bank+':'+e.id;if(!grouped.has(k))grouped.set(k,e);}const all=[...grouped.values()],banks=[...new Set(all.map(e=>e.bank))];const maps=new Map(await Promise.all(banks.map(async k=>[k,new Map((await bankRows(k)).map(x=>[id(x),x]))])));if(!isCurrent())return;
    let offset=0;const list=E('div');const more=btn('Show more links',draw);function draw(){for(const e of all.slice(offset,offset+25)){const x=maps.get(e.bank)?.get(e.id);if(x)list.append(append(E('div','','dict-related'),detailLink(e.bank,x),E('small',bankMap.get(e.bank)?.[1]+' · '+e.type+' · '+e.matched)));}offset+=25;more.hidden=offset>=all.length;}p.append(list,more);draw();view.append(p);}
  }
 }
 return {search,entry};
}
