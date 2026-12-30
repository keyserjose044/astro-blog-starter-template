import { fold, makeIndex, ranked, groupVerbs, edgeIndex } from '../public/french-app/encyclopedia.js';

const checks=[];
const ok=(b,n)=>{if(!b)throw Error(n);checks.push(n)};
const rows=[{ID:'v1',French:'la pêche',Spanish:'la pesca',English:'fishing',Category:'Food and sports'},{ID:'v2',French:'pêcher',Spanish:'pescar',English:'fish',Category:'Actions'},{ID:'v3',French:'péché',Spanish:'pecado',English:'sin',Category:'Religion'},{ID:'v4',French:'le béton',Spanish:'el concreto',English:'concrete',Category:'Engineering'}];
const idx=makeIndex('vocabulary',rows);
ok(ranked(idx,'beton')[0].id==='v4','accent-insensitive French');
ok(ranked(idx,'concreto','es')[0].id==='v4','Spanish field search');
ok(ranked(idx,'concreto','en').length===0,'language-specific filtering');
ok(ranked(idx,'pêche','fr')[0].id==='v1','accent-exact article-stripped match');
ok(ranked(idx,'péché','fr')[0].id==='v3','accent-exact word distinction');
ok(ranked(idx,'fish','en')[0].id==='v2','exact match beats prefix');
ok(ranked(idx,'','all','engineering').length===1,'domain filtering');
ok(ranked(idx,'pêche','fr','religion').length===1,'orthographic variants remain distinct IDs');
ok(fold('cœur d’été')==="coeur d'ete",'ligature apostrophe normalization');
ok(groupVerbs([{Infinitive:'aller'},{Infinitive:'aller'},{Infinitive:'être'}]).size===2,'verb grouping');
const edges=edgeIndex([{'Source bank':'Idiom','Source ID':'I1','Target bank':'Vocabulary','Target ID':'V1','Match type':'Embedded lexical','Matched French':'faire','Review status':'Candidate only'}]);
ok(edges.get('vocabulary:V1')[0].bank==='idioms','reverse crosslink');
ok(edges.get('idioms:I1')[0].id==='V1','forward crosslink');

console.log(checks.length+' encyclopedia checks passed');
