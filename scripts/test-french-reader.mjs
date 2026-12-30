import { buildReader, chapterGroups } from '../public/french-app/reader.js';
// Small DOM contract test, not a substitute for real-browser acceptance tests.
class Node {
 constructor(tag=''){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.className='';this.events={};this._text='';this.classList={add:(...names)=>{this.className=[this.className,...names].filter(Boolean).join(' ');}};}
 set textContent(s){this._text=String(s);this.children=[];}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
 append(...nodes){for(const n of nodes){if(n.tagName==='#FRAGMENT')this.children.push(...n.children);else this.children.push(n);}}
 addEventListener(name,fn){this.events[name]=fn;}
 setAttribute(name,value){this[name]=value;}
}
globalThis.document={createElement:t=>new Node(t),createTextNode:s=>{const n=new Node('#text');n.textContent=s;return n;},createDocumentFragment:()=>new Node('#fragment')};
const all=(n,tag)=>[...(n.tagName===tag.toUpperCase()?[n]:[]),...n.children.flatMap(c=>all(c,tag))];
const check=(x,label)=>{if(!x)throw Error(label);};
const manifest={chapters:[{id:'20'},{id:'2'}],references:[{id:'J3'}]};
const md=[
 '# Chapter 2','## Examples','| French | English | Spanish |','|---|---|---|','| le béton | concrete | concreto |',
 '## Examples','| Layer | Sentence |','|---|---|','| French | Je lui en veux. |','| Structural Spanish (≈) | ≈ Le de-eso quiero. |',
 '| Natural English | I resent him. |','',
 'See [[20 - The Pronoun En]] and [[Appendix J3 - Objective Audit Gap Lessons]].',
 '![[LS-A1-01-standard.mp3]]','[unsafe](javascript:alert%281%29)','<script>evil()</script>',
 '1. First','2. Second',''
].join('\n');
const result=buildReader(md,manifest),art=result.article;
check(result.sections.length===2,'Two outline sections');
check(result.sections[0].id!==result.sections[1].id,'Duplicate headings have unique IDs');
const tds=all(art,'td');
check(tds[0].lang==='fr'&&tds[1].lang==='en'&&tds[2].lang==='es','Column order determines language');
check(tds.some(n=>n.lang==='es'&&n.className.includes('bridge')),'Structural row gets bridge class');
check(all(art,'a').map(n=>n.href).join('|')==='#chapter/20|#reference/J3|#listen/LS-A1-01','Internal and audio links resolve; unsafe URL is not a link');
check(all(art,'script').length===0&&art.textContent.includes('<script>evil()</script>'),'Raw HTML remains inert');
check(all(art,'ol').length===1,'Ordered lists supported');
const mixed=buildReader('| Examples (FR / ES / EN) |\n|---|\n| qualité / calidad / quality; liberté / libertad / liberty |',manifest).article;
check(all(mixed,'span').map(n=>n.lang).join(',')==='fr,es,en,fr,es,en','Explicit mixed examples get per-language spans');
const big=buildReader(['| French | Spanish |','|---|---|',...Array.from({length:251},(_,i)=>'| word '+i+' | traducción '+i+' |')].join('\n'),manifest).article;
check(all(big,'tbody')[0].children.length===100,'Large table starts at 100 rows');
const more=all(big,'button')[0],expand=all(big,'button')[1];more.events.click();check(all(big,'tbody')[0].children.length===200,'Next batch adds 100 rows');expand.events.click();check(all(big,'tbody')[0].children.length===251,'Show all preserves every row');
check(chapterGroups.length===9&&chapterGroups[0].min===1&&chapterGroups.at(-1).max===64,'Chapter group range');
console.log('11 reader contract checks passed.');
