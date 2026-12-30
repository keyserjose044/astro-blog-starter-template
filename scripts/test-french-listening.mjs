import {tokens,compareDictation,validateListening,recordStage,unitComplete,linkedUnits} from '../public/french-app/listening.js';

const checks=[];const ok=(v,n)=>{if(!v)throw Error(n);checks.push(n)};
ok(tokens("L’été, c'est bien !").join('|')==="l'été|c'est|bien",'French apostrophes and punctuation');
ok(compareDictation(" Il part du quai trois ! ","Il part du quai trois.").accuracy===100,'exact word match ignores punctuation');
ok(compareDictation("a neuf heures","à neuf heures").accents===1,'accent-only difference');
ok(compareDictation("il part quai trois","il part du quai trois").missing===1,'missing word');
ok(compareDictation("il part bien du quai trois","il part du quai trois").extra===1,'extra word');
ok(compareDictation("il sort du quai trois","il part du quai trois").replaced===1,'word substitution');
ok(compareDictation("","un deux").accuracy===0,'empty response');
ok(compareDictation("a a a a","b").accuracy===0,'score bounded');
ok(compareDictation("un deux trois","un deux").errors===1,'edit alignment');
let v=recordStage(null,'listen',{total:3,self:2},1000);
ok(v.comprehension.self===2&&v.attempts===1&&!unitComplete(v),'comprehension practice');
v=recordStage(v,'dictation',{accuracy:80,errors:1,words:5},2000);
ok(v.dictation.accuracy===80&&v.steps.listen&&v.steps.dictation,'dictation preserves previous stages');
v=recordStage(v,'shadow',{},3000);v=recordStage(v,'speak',{speaking:{clarity:3}},4000);
ok(unitComplete(v)&&v.attempts===4,'four stages complete');
const restored=validateListening({'LS-A1-01':v,'bad':v,'LS-C2-02':{steps:{listen:true,unknown:true},attempts:-5,dictation:{accuracy:900,errors:-3,words:900},comprehension:{total:3,self:9}}});
ok(Object.keys(restored).length===2,'valid listening IDs only');
ok(restored['LS-C2-02'].dictation.accuracy===100&&restored['LS-C2-02'].dictation.words===500&&restored['LS-C2-02'].attempts===0,'bounded backup data');
ok(restored['LS-C2-02'].comprehension.self===3&&!restored['LS-C2-02'].steps.unknown,'backup score and stage validation');
ok(linkedUnits([{assignment_id:'D017',unit_id:'LS-A1-01'},{assignment_id:'D017',unit_id:'LS-A1-01'},{assignment_id:'D017',unit_id:'bad'},{assignment_id:'D018',unit_id:'LS-A1-02'}],[{id:'LS-A1-01'},{id:'LS-A1-02'}],'D017').join(',')==='LS-A1-01','canonical assignment links deduplicate');

console.log(checks.length+' listening regression checks passed');
