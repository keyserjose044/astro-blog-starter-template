import {validDate,calendarCells,addActivity,totalSeconds,hasStudy,summarize,validateActivity,csvActivity,makeClock} from '../public/french-app/activity.js';

const checks=[];const ok=(v,n)=>{if(!v)throw Error(n);checks.push(n)};
ok(validDate('2028-02-29')&&!validDate('2027-02-29')&&!validDate('2027-13-01'),'calendar date validation');
ok(calendarCells(2028,1).filter(Boolean).length===29,'leap month');
ok(calendarCells(2027,0).slice(0,5).every(x=>x===null),'weekday alignment');
let s={};s=addActivity(s,'2027-01-01',{kind:'reading',seconds:600});s=addActivity(s,'2027-01-01',{kind:'review',seconds:300,counts:{reviews:3,good:2,again:1}});s=addActivity(s,'2027-01-02',{counts:{sessions:1}});
ok(totalSeconds(s['2027-01-01'])===900,'aggregate distinct activities');
ok(s['2027-01-01'].counts.reviews===3,'record review actions');
ok(hasStudy(s['2027-01-02']),'count-only active day');
s=addActivity(s,'2027-01-04',{kind:'manual',seconds:1800});
let summary=summarize(s,'2027-01-05');ok(summary.days===3&&summary.current===1&&summary.longest===2,'streak and yesterday grace');
ok(summary.total===2700&&summary.recent===2700,'total and recent time');
ok(summarize(s,'2027-01-03').days===2,'future days excluded');
ok(summarize(s,'2027-01-07').current===0,'streak expires');
ok(totalSeconds(validateActivity({'2027-01-01':{seconds:{reading:80000,review:80000,invalid:100}}})['2027-01-01'])===86400,'daily maximum');
ok(Object.keys(validateActivity({'2027-02-30':{seconds:{reading:1}},'bad':{seconds:{reading:1}}})).length===0,'invalid dates rejected');
const csv=csvActivity(s);ok(csv.includes('2027-01-01,15.00,10.00,0.00,5.00')&&csv.includes('french_minutes_estimated'),'CSV export in minutes');
let t=new Date(2027,0,1,12).getTime(),kind='reading',vis=true,elapsed=0;
const c=makeClock({getKind:()=>kind,now:()=>t,visible:()=>vis,onTime:(d,k,n)=>elapsed+=n});
t+=400;c.touch();t+=600;c.touch();ok(elapsed===1,'subsecond input intervals accumulate');
for(let i=0;i<12;i++){t+=10000;c.flush();}ok(elapsed===91,'idle time capped at ninety seconds');
vis=false;t+=10000;c.flush();ok(elapsed===91,'background time excluded');
vis=true;kind=null;c.reset();t+=10000;c.flush();ok(elapsed===91,'non-study route excluded');
kind='review';c.reset();t+=60000;c.flush();ok(elapsed===106,'delayed tick capped');
let t2=new Date(2027,0,1,23,59,55).getTime(),split={};
const c2=makeClock({getKind:()=> 'reading',now:()=>t2,visible:()=>true,onTime:(d,k,n)=>split[d]=(split[d]||0)+n});t2+=10000;c2.flush();ok(split['2027-01-01']===5&&split['2027-01-02']===5,'split time across local midnight');

console.log(checks.length+' activity regression checks passed');
