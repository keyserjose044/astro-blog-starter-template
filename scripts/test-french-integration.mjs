import {catalogResources,filterResources,extractHeadings,makeDiscoveryIndex,dictionaryHref} from '../public/french-app/discovery.js';
import { readingCards, reviewStats, readingQueue, reviewPrompt } from '../public/french-app/reading-review.js';
import { validateReadingProgress, changeReading, readingTotals } from '../public/french-app/reading-progress.js';
import { questions, compareAnswer } from '../public/french-app/active-reading.js';
import { passages, segment, glossary, filterGlossary } from '../public/french-app/parallel.js';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {crc32,openPack,verifyPack} from '../public/french-app/course-pack.js';
import {makePlan,focusResource} from '../public/french-app/guided.js';
import {makeAssessment} from '../public/french-app/assessment.js';
assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);
await assert.rejects(openPack(new Blob(['not a zip'])));
await assert.rejects(verifyPack({manifest:{datasets:{vocabulary:'v'}},json:async()=>[]}),/record count/);
const day={id:'d',chapter_ids:['1','2'],focus_bank:'Family',focus_id:'WF001',focus_label:'faire',focus_minutes:9,day_type:'Quarterly diagnostic',assessment_level:'B1',study:'Read one section',vocabulary_ids:['V1'],review_vocabulary_ids:['V2','V3','V4'],listening:'Listen',production:'Speak'};
const resources={chapters:[{id:'1',title:'First'},{id:'2',title:'Second'}],vocabulary:['V1','V2','V3','V4'].map(ID=>({ID,French:'bonjour',Spanish:'hola',English:'hello'})),exercises:[]};
const full=makePlan(day,resources);
assert.equal(full.steps.filter(s=>s.kind==='read').length,1);
assert.equal(full.steps.find(s=>s.kind==='read').chapters.length,2);
assert.equal(focusResource(day).href,'#entry/families:WF001');
assert.equal(focusResource({focus_bank:'Sound',focus_id:'P056'}).href,'#reference/E3');
assert.equal(full.steps.find(s=>s.kind==='diagnostic').level,'B1');
assert.equal(makePlan(day,resources,'quick').steps.filter(s=>s.kind==='recall').length,3);
console.log('9 integration checks passed');
const defaultPack='course-content/LLZ_French_Academy_v1.0_Content_Pack.zip';
const path=process.env.LLZ_FRENCH_PACK||((await stat(defaultPack).catch(e=>{if(e.code!=='ENOENT')throw e;return null;}))?.isFile()?defaultPack:null);
if(path){
 const pack=await openPack(new Blob([await readFile(path)]));const verified=await verifyPack(pack);
 const m=pack.manifest,load=k=>pack.json(m.datasets[k]);
 const [vocabulary,exercises,curriculum,items]=await Promise.all(['vocabulary','exercises','curriculum','assessments'].map(load));
 const all={vocabulary,exercises,chapters:m.chapters};
 for(const day of curriculum.days){
  for(const mode of ['full','quick']){
   const plan=makePlan(day,all,mode);assert.deepEqual(plan.missing,[],day.id+' '+mode);
   assert.equal(new Set(plan.steps.map(x=>x.key)).size,plan.steps.length,day.id+' duplicate step');
   if(mode==='quick')assert.ok(plan.steps.filter(x=>x.kind==='recall').length<=3);
  }
 }
 const p1=await pack.json(m.references.find(x=>x.id==='H1').path),p2=await pack.json(m.references.find(x=>x.id==='H2').path);
 const bank=makeAssessment(items,p1.markdown,p2.markdown);assert.deepEqual(bank.errors,[]);
 const index=await makeDiscoveryIndex(m,p=>pack.json(p));
 assert.equal(index.documents.length,116);
 assert.ok(index.documents.reduce((n,d)=>n+d.headings.length,0)>500);
 const catalog=catalogResources(m,passages,await load('listening'),index);
 assert.equal(catalog.filter(r=>r.kind==='chapter').length,66);
 assert.equal(catalog.filter(r=>r.kind==='reference').length,50);
 assert.equal(catalog.filter(r=>r.kind==='bank').length,13);
 assert.equal(catalog.filter(r=>r.kind==='listen').length,24);
 assert.ok(filterResources(catalog,'four types of transfer','chapter').some(r=>r.id==='1'&&r.matchedHeadings.some(h=>h.includes('Four types of transfer'))));
 console.log('Full content verification:',verified,'; 1,460 guided plans, assessment bank and discovery index validated');
}

// Original parallel readings are independently available without the ZIP.
assert.equal(new Set(passages.map(p=>p.id)).size,passages.length);
for(const p of passages){assert.ok(p.rows.length>=3);for(const [fr,es,en,notes] of p.rows){assert.ok(fr&&es&&en);const parts=segment(fr,notes);assert.equal(parts.map(x=>x.text).join(''),fr);assert.equal(parts.filter(x=>x.note).length,notes.length);for(const note of notes)assert.ok(note.every(Boolean));}}
console.log('Trilingual reading content checks passed');

assert.equal(new Set(passages.map(p=>p.level)).size,6);
const poem=passages.find(p=>p.genre==='Poetry');assert.ok(poem&&poem.rows.length===4);
const advanced=passages.find(p=>p.id==='memory');assert.equal(filterGlossary(advanced,'a notre insu').length,1);assert.equal(filterGlossary(advanced,'unbeknownst').length,1);assert.equal(filterGlossary(advanced,'sin que lo supieramos').length,1);assert.equal(filterGlossary(advanced,'').length,glossary(advanced).length);
console.log('Advanced reading and glossary checks passed');

for(const p of passages){assert.equal(questions[p.id].length,2);for(const [prompt,options,correct,explanation] of questions[p.id]){assert.ok(prompt&&explanation);assert.equal(options.length,3);assert.ok(Number.isInteger(correct)&&correct>=0&&correct<options.length);}}
assert.equal(compareAnswer("J’ouvre la fenêtre !","j'ouvre la fenêtre."),true);assert.equal(compareAnswer("J’ouvre la fenetre","J’ouvre la fenêtre"),false);assert.equal(compareAnswer("","un billet"),false);
console.log('Active reading exercise checks passed');

let rp=validateReadingProgress({unknown:{completed:true},garden:{lastVisit:42,completed:true,saved:{'0:0':true,'99:0':true},quiz:{0:false,7:true},translation:{'1:0':true,'3:0':true}}},passages);
assert.deepEqual(Object.keys(rp),['garden']);assert.deepEqual(rp.garden.saved,{'0:0':true});assert.deepEqual(rp.garden.quiz,{0:false});assert.deepEqual(rp.garden.translation,{'1:0':true});
rp=changeReading(rp,passages,'garden','quiz','0',true);rp=changeReading(rp,passages,'garden','quiz','0',true);assert.equal(readingTotals(rp).quiz,1);assert.equal(readingTotals(rp).correct,1);
rp=changeReading(rp,passages,'garden','saved','0:0',false);assert.equal(readingTotals(rp).saved,0);assert.equal(readingTotals(validateReadingProgress(JSON.parse(JSON.stringify(rp)),passages)).completed,1);
console.log('Reading progress validation and round-trip checks passed');

let rr=changeReading({},passages,'garden','saved','0:0',true);
let rc=readingCards(passages,rr);assert.equal(rc.length,1);assert.equal(reviewStats(rc).due,1);assert.equal(reviewPrompt(rc[0],'es').text,'éramos');assert.equal(reviewPrompt(rc[0],'en').text,'were');assert.ok(reviewPrompt(rc[0],'cloze').text.includes('[…]'));assert.ok(!reviewPrompt(rc[0],'cloze').text.includes('étions'));
rr=changeReading(rr,passages,'garden','review','0:0','good');rc=readingCards(passages,rr);assert.equal(rc[0].review.interval,1);assert.equal(reviewStats(rc).practised,1);assert.equal(readingQueue(rc,'due').length,0);assert.equal(readingQueue(rc,'all').length,1);assert.equal(readingQueue(rc,'due',rc[0].review.due).length,1);
rr=validateReadingProgress(JSON.parse(JSON.stringify(rr)),passages);assert.equal(rr.garden.review['0:0'].lastRating,'good');rr=changeReading(rr,passages,'garden','saved','0:0',false);assert.equal(readingCards(passages,rr).length,0);assert.deepEqual(rr.garden.review,{});
console.log('Saved reading review schedule and persistence checks passed');

assert.deepEqual(extractHeadings('# Title\n## A **heading**\n~~~\n## fake\n~~~\n### L’été\n## A **heading**'),['A heading','L’été']);
assert.equal(dictionaryHref('à côté / de','verbs'),'#dictionary/%C3%A0%20c%C3%B4t%C3%A9%20%2F%20de/verbs');
assert.equal(dictionaryHref('','idioms'),'#dictionary//idioms');
const cm={edition:'test',chapters:[{id:'1',title:'Cognates',path:'c'}],references:[{id:'A1',title:'Verbs',path:'a'}],datasets:{vocabulary:'v',idioms:'i'}};
const ci=await makeDiscoveryIndex(cm,async p=>({markdown:p==='c'?'## Les formes de l’été':'## Passé composé'}));
const cr=catalogResources(cm,[{id:'x',title:'L’arbre',es:'El árbol',en:'The tree',level:'A1',genre:'Story'}],[{id:'LS-A1-01',title:'Une annonce',level:'A1'}],ci);
assert.equal(cr.length,6);
assert.equal(filterResources(cr,'passe compose','reference')[0].id,'A1');
assert.deepEqual(filterResources(cr,'formes ete')[0].matchedHeadings,['Les formes de l’été']);
assert.equal(filterResources(cr,'el arbol','reading')[0].id,'x');
assert.equal(filterResources(cr,'A1','listen')[0].id,'LS-A1-01');
assert.deepEqual(filterResources(cr,'nonexistent'),[]);
assert.equal(filterResources(cr,'idiom','bank')[0].href,'#dictionary//idioms');
console.log('Discovery directory headings, language aliases, bank links and filtering validated');
