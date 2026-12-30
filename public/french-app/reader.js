// Reader utilities for the original French Through Two Languages manuscript.
// DOM-only rendering: no raw HTML or executable Markdown is accepted.
const make=(tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
const fold=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const slug=s=>fold(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const codeLang={fr:'French',es:'Spanish',en:'English'};
function languageFor(label){
 const s=fold(label).replace(/\*/g,'').trim();
 if(/\b(?:register|region|usage|note|trap|context|proficiency)\b/.test(s)&&!/\b(?:example|sentence|translation|bridge)\b/.test(s))return '';
 const codes=[[/\b(?:french|francais|fr)\b/,'fr'],[/\b(?:spanish|espanol|es)\b/,'es'],[/\b(?:english|anglais|en)\b/,'en']].filter(([r])=>r.test(s));
 return codes.length===1?codes[0][1]:'';
}
function tag(n,code,bridge=false){if(code){n.lang=code;n.classList.add('reader-lang','reader-'+code,code);n.dataset.lang=code;}if(bridge)n.classList.add('bridge');return n;}
const bridgeLabel=s=>/structural|bridge|literal|approximation/i.test(s);
function resolveWiki(target,manifest){
 const name=target.split('#')[0].trim().replace(/^.*\//,'').replace(/\.md$/i,'');
 const audio=name.match(/^(LS-(?:A1|A2|B1|B2|C1|C2)-\d{2})-(?:standard|slow|dictation)\.mp3$/i);
 if(audio&&!manifest.preview)return '#listen/'+encodeURIComponent(audio[1].toUpperCase());
 const app=name.match(/^Appendix\s+([A-Z]+\d+)\b/i);
 const ch=name.match(/^(?:Chapter\s+)?0*(\d+[A-Z]?)\s*(?:[-—·:]|$)/i);
 const list=app?manifest.references:ch?manifest.chapters:[];
 const id=app?app[1].toUpperCase():ch?ch[1].toUpperCase():'';
 return list?.some(x=>x.id===id)?'#'+(app?'reference':'chapter')+'/'+encodeURIComponent(id):'';
}
function safeLink(parent,label,url){
 const a=make('a',label);
 if(!/^https?:\/\/[^ ]+$/i.test(url)&&!/^#(?:chapter|reference|listen)\/[\w.-]+$/i.test(url)){parent.append(document.createTextNode(label+' ('+url+')'));return;}
 a.href=url;if(/^https?:/i.test(url)){a.target='_blank';a.rel='noopener noreferrer';}parent.append(a);
}
function inline(parent,text,manifest){
 const pieces=String(text).split(/(!?\[\[[^\]]+\]\]|\[[^\]\n]+\]\([^\s)]+\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\x60[^\x60\n]+\x60)/g);
 for(const p of pieces){
  if(!p)continue;
  if(/^!?\[\[/.test(p)&&p.endsWith(']]')){
   const inner=p.slice(p.startsWith('!')?3:2,-2), [target,label]=inner.split('|');const href=resolveWiki(target,manifest);
   if(href)safeLink(parent,label||(href.startsWith('#listen/')?'Open listening unit ('+target+')':target),href);else parent.append(document.createTextNode(label||target));
  }else if(/^\[[^\]]+\]\(/.test(p)){const m=p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);const href=resolveWiki(m[2],manifest);safeLink(parent,m[1],href||m[2]);}
  else if(p.startsWith('**')&&p.endsWith('**'))parent.append(make('strong',p.slice(2,-2)));
  else if(p.startsWith('*')&&p.endsWith('*'))parent.append(make('em',p.slice(1,-1)));
  else if(p.startsWith('\x60')&&p.endsWith('\x60'))parent.append(make('code',p.slice(1,-1)));
  else parent.append(document.createTextNode(p));
 }
 return parent;
}
function cells(s){return s.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(x=>x.trim().replace(/\\\|/g,'|'));}
function isSeparator(s){return /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(s)&&s.includes('-');}
function table(headers,rows,manifest){
 const wrap=make('div','','reader-table-wrap'), t=make('table'), head=make('thead'), tr=make('tr'), body=make('tbody');
 const layer=/^layer$/i.test(headers[0]?.replace(/\*/g,'')||'');
 const codes=headers.map(languageFor);
 headers.forEach((h,i)=>{const th=tag(inline(make('th'),h,manifest),codes[i],bridgeLabel(h));th.scope='col';tr.append(th);});
 head.append(tr);t.append(head,body);wrap.append(t);
 let shown=0;
 const size=rows.length>150?100:Math.max(rows.length,1);
 function renderBatch(){
  const frag=document.createDocumentFragment();
  for(const r of rows.slice(shown,shown+size)){
   const tr=make('tr');const rowCode=layer?languageFor(r[0]||''):'';
   r.forEach((c,j)=>{
    let lang=codes[j]||(layer&&j>0?rowCode:'');
    // French conjugation columns and explicitly marked mixed-language examples.
    if(!lang&&/^(je|tu|il\/elle|nous|vous|ils\/elles)$/i.test(headers[j]||''))lang='fr';
    const td=tag(make('td'),lang,bridgeLabel(headers[j]||'')||(layer&&j>0&&bridgeLabel(r[0]||'')));
    if(/\bFR\s*\/\s*ES\s*\/\s*EN\b/i.test(headers[j]||'')){
     c.split(/;\s*/).forEach((chunk,k)=>{if(k)td.append(make('br'));const parts=chunk.split(/\s+\/\s+/);if(parts.length===3){parts.forEach((part,i)=>{if(i)td.append(document.createTextNode(' / '));td.append(tag(inline(make('span'),part,manifest),['fr','es','en'][i]));});}else inline(td,chunk,manifest);});
    }else inline(td,c,manifest);
    if(layer&&j===0){td.dataset.layerLabel='true';if(rowCode)td.dataset.langLabel=rowCode;}
    tr.append(td);
   });frag.append(tr);
  }
  body.append(frag);shown=Math.min(shown+size,rows.length);
  if(more){more.textContent=shown>=rows.length?'All '+rows.length.toLocaleString()+' rows shown':'Show next '+Math.min(size,rows.length-shown)+' rows ('+shown.toLocaleString()+' / '+rows.length.toLocaleString()+')';more.disabled=shown>=rows.length;}
 }
 const more=rows.length>150?make('button','','reader-more'):null;
 if(more){more.type='button';more.addEventListener('click',renderBatch);}
 renderBatch();
 const group=make('div','','reader-table-group');group.append(wrap);if(more){group.append(more);const all=make('button','Show all '+rows.length.toLocaleString()+' rows','reader-more');all.type='button';all.addEventListener('click',()=>{while(shown<rows.length)renderBatch();all.disabled=true;});group.append(all);const note=make('p','Printing includes the currently displayed rows only. Use Show all before printing a complete table.','muted reader-print-note');group.append(note);}return group;
}
export function buildReader(md,manifest){
 const article=make('article','','reader'), sections=[], ids=new Map(), lines=String(md??'').split(/\r?\n/);
 let i=0;
 const heading=(level,value)=>{const n=inline(make('h'+Math.min(6,level+1)),value,manifest);const s=slug(n.textContent)||'section';const count=(ids.get(s)||0)+1;ids.set(s,count);n.id='read-'+s+(count>1?'-'+count:'');if(level>=2&&level<=3)sections.push({id:n.id,title:n.textContent,level});article.append(n);};
 while(i<lines.length){
  const s=lines[i].trim();if(!s){i++;continue;}
  if(s.startsWith('|')&&i+1<lines.length&&isSeparator(lines[i+1])){
   const headers=cells(s),rows=[];i+=2;while(i<lines.length&&lines[i].trim().startsWith('|'))rows.push(cells(lines[i++]));article.append(table(headers,rows,manifest));continue;
  }
  const h=s.match(/^(#{1,6})\s+(.+)$/);if(h){heading(h[1].length,h[2]);i++;continue;}
  if(/^(\x60{3,}|~{3,})/.test(s)){const fence=s[0],data=[];i++;while(i<lines.length&&!lines[i].trim().startsWith(fence.repeat(3)))data.push(lines[i++]);if(i<lines.length)i++;const pre=make('pre');pre.append(make('code',data.join('\n')));article.append(pre);continue;}
  const isOrdered=/^\d+[.)]\s+/.test(s), isBullet=/^[-*+]\s+/.test(s);
  if(isOrdered||isBullet){const list=make(isOrdered?'ol':'ul'),rx=isOrdered?/^\d+[.)]\s+/:/^[-*+]\s+/;if(isOrdered)list.start=parseInt(s,10);while(i<lines.length&&rx.test(lines[i].trim()))list.append(inline(make('li'),lines[i++].trim().replace(rx,''),manifest));article.append(list);continue;}
  if(/^> /.test(s)){const b=make('blockquote');while(i<lines.length&&/^> /.test(lines[i].trim()))b.append(inline(make('p'),lines[i++].trim().slice(2),manifest));article.append(b);continue;}
  if(/^---+$/.test(s)){article.append(make('hr'));i++;continue;}
  const l=s.match(/^\*\*([^*]+):\*\*\s*(.*)$/);const lang=l?languageFor(l[1]):'';
  if(l&&lang){const p=make('div','','reader-comparison');p.append(make('span',l[1],'lang-label'),tag(inline(make('div'),l[2],manifest),lang,bridgeLabel(l[1])));article.append(p);i++;continue;}
  article.append(inline(make('p'),s,manifest));i++;
 }
 return {article,sections};
}
export const chapterGroups=[
 {name:'The bilingual advantage',min:1,max:4},
 {name:'Sound, spelling & pronunciation',min:5,max:9},
 {name:'Grammar foundations',min:10,max:17},
 {name:'Distinctively French grammar',min:18,max:27},
 {name:'Natural speech & culture',min:28,max:35},
 {name:'Academic & professional French',min:36,max:40},
 {name:'Everyday situations',min:41,max:50},
 {name:'Advanced language & style',min:51,max:58},
 {name:'Skills, assessment & immersion',min:59,max:64}
];
const settingsKey='llz.french.reader.settings.v1';
const resumeKey='llz.french.reader.resume.v1';
function load(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}}
function store(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
export function readingLayout(payload,manifest,type,id,sectionTitle=''){
 const {article,sections}=buildReader(payload.markdown,manifest);
 const shell=make('div','','reader-layout'),tools=make('section','','reader-tools'),controls=make('div','','reader-controls');
 let settings=load(settingsKey,{});if(!settings||typeof settings!=='object'||Array.isArray(settings))settings={};
 const prefs={es:settings.es!==false,en:settings.en!==false,size:['normal','large','compact'].includes(settings.size)?settings.size:'normal'};
 const apply=()=>{article.classList.toggle('reader-hide-es',!prefs.es);article.classList.toggle('reader-hide-en',!prefs.en);article.dataset.fontSize=prefs.size;store(settingsKey,prefs);};
 const legend=make('div','','reader-legend');
 for(const code of ['fr','es','en']){const label=make('span',codeLang[code]);tag(label,code);legend.append(label);}
 for(const code of ['es','en']){const label=make('label'),input=make('input');input.type='checkbox';input.checked=prefs[code];input.addEventListener('change',()=>{prefs[code]=input.checked;apply();});label.append(input,document.createTextNode(' Show '+codeLang[code]));controls.append(label);}
 const size=make('select');size.setAttribute('aria-label','Reader text size');for(const [v,t] of [['compact','Compact'],['normal','Normal'],['large','Large']]){const opt=make('option',t);opt.value=v;opt.selected=prefs.size===v;size.append(opt);}size.addEventListener('change',()=>{prefs.size=size.value;apply();});controls.append(size);
 const help=make('p','Hide comparison-language text to test recall; its position remains visible. Structural approximations are italicized where explicitly labeled.','muted');
 tools.append(legend,controls,help);apply();
 const outline=make('details','','reader-outline');outline.open=window.matchMedia('(min-width: 1100px)').matches;outline.append(make('summary','On this page ('+sections.length+')'));
 const nav=make('nav');nav.setAttribute('aria-label','Chapter outline');
 function jump(s){const target=article.querySelector('#'+CSS.escape(s.id));if(!target)return;target.scrollIntoView({block:'start'});target.tabIndex=-1;target.focus({preventScroll:true});store(resumeKey,{type,id,section:s.id,title:s.title});}
 for(const s of sections){const b=make('button',s.title,s.level===3?'reader-subsection':'');b.type='button';b.addEventListener('click',()=>jump(s));nav.append(b);}outline.append(nav);
 const remembered=load(resumeKey,null);
 if(remembered?.type===type&&remembered?.id===id){const s=sections.find(x=>x.id===remembered.section);if(s){const b=make('button','Resume at '+s.title);b.type='button';b.addEventListener('click',()=>jump(s));tools.append(b);}}
 // Save explicit section navigation and heading clicks; do not track browsing remotely.
 article.addEventListener('click',e=>{const h=e.target.closest('h3[id],h4[id]');if(h&&article.contains(h))store(resumeKey,{type,id,section:h.id,title:h.textContent});});
 const grid=make('div','','reader-columns');grid.append(outline,article);shell.append(tools,grid);
 if(sectionTitle){const target=sections.find(s=>fold(s.title)===fold(sectionTitle));if(target)requestAnimationFrame(()=>{if(shell.isConnected)jump(target);});}
 return shell;
}
export function lastRead(){return load(resumeKey,null);}
