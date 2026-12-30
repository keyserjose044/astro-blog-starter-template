// Browser smoke checks of the built academy. No private archive access.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
const root=path.resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.mp3':'audio/mpeg'};
let serveHosted=false;
const server=createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  // Deliberately exercise the preview and local ZIP installation independently
  // of any content currently present in the build.
  if(!serveHosted&&pathname.startsWith('/french-data/')){res.writeHead(404);res.end();return;}
  let target=path.resolve(root,'.'+pathname);if(target!==root&&!target.startsWith(root+path.sep))throw Error('Invalid path');
  if((await stat(target)).isDirectory())target=path.join(target,'index.html');
  const bytes=await readFile(target);res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/french/';
const browser=await chromium.launch({headless:true});
let checks=0;
const check=(condition,message)=>{assert.ok(condition,message);checks++;};
async function heading(page,name){await page.locator('#view h1').filter({hasText:name}).first().waitFor();}
async function go(page,hash,name){await page.evaluate(hash=>location.hash=hash,hash);await heading(page,name);}
async function noOverflow(page){check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Page should not overflow horizontally');}
try{
 for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await heading(page,'Learn French through what you already know.');await noOverflow(page);
  const appSrc=await page.locator('script[src*="/academy.js"]').getAttribute('src');
  const appCss=await page.locator('link[href*="/academy.css"]').getAttribute('href');
  check(/^\/french-app-[a-f0-9]{16}\/academy\.js$/.test(appSrc)&&appCss===appSrc.replace(/\.js$/,'.css'),'Page loads matching immutable application assets');
  await page.getByLabel('Search academy resources').fill('forgotten garden');
  await page.getByRole('button',{name:'Search resources'}).click();await heading(page,'Explore the academy');
  await page.getByRole('link',{name:'Le jardin oublié',exact:true}).waitFor();
  await noOverflow(page);
  await page.getByLabel('Resource type').selectOption('chapter');
  await page.getByText('No resource titles or headings match.',{exact:false}).waitFor();
  await go(page,'#dictionary//vocabulary','Linguistic encyclopedia');
  check(await page.getByLabel('Reference bank').inputValue()==='vocabulary','Direct bank route activates its filter');
  await go(page,'#learn','Baseline and introductions');await noOverflow(page);
  await go(page,'#welcome','Learn French through what you already know.');await noOverflow(page);
  await page.getByText('The application is ready; the complete textbook is not hosted yet.',{exact:false}).waitFor();
  check(await page.locator('a[href="#install"]').count()>0,'Onboarding has local install route');
  await go(page,'#readings','Trilingual reading library');
  await page.getByLabel('Filter reading level').selectOption('B1');
  await page.getByLabel('Filter reading genre').selectOption('Short story');
  check(await page.locator('a[href^="#readings/"]').count()===1,'Reading level filter');
  await page.locator('a[href="#readings/garden"]').click();
  await page.getByRole('heading',{name:'Le jardin oublié'}).waitFor();
  await page.getByRole('button',{name:'étions',exact:true}).click();
  await page.locator('.parallel-note').getByText('Imparfait describes a past state, like the Spanish imperfect.',{exact:true}).waitFor();
  await page.getByRole('checkbox',{name:'English'}).uncheck();
  check(await page.locator('.parallel-cell[data-language=en]:visible').count()===0,'English hidden');
  await page.getByRole('checkbox',{name:'Spanish'}).uncheck();
  check(await page.locator('.parallel-cell[data-language=fr]:visible').count()===3,'French remains visible');
  await page.getByLabel('Search reading glossary').fill('enfance');
  await page.getByText('No matching glossary entries.',{exact:true}).waitFor();
  await page.getByLabel('Search reading glossary').fill('etions');
  await page.locator('button').filter({hasText:'étions · éramos · were'}).click();
  check(await page.getByRole('button',{name:'étions',exact:true}).getAttribute('aria-expanded')==='true','Glossary opens contextual note');
  await noOverflow(page);
  await page.getByText('2. Reading comprehension',{exact:true}).click();
  const question=page.locator('.active-question').first();
  await question.getByLabel('Dans le jardin de sa grand-mère.',{exact:true}).check();
  await question.getByRole('button',{name:'Check answer'}).click();
  await page.getByText('1 correct · 1 of 2 questions answered.',{exact:true}).waitFor();
  await page.getByText('3. Translate into French',{exact:true}).click();
  await page.getByLabel('Translation source language').selectOption('2');
  await page.getByLabel('French translation answer').fill('Lorsque nous étions enfants, nous passions nos étés dans le jardin de notre grand-mère.');
  await page.getByRole('button',{name:'Reveal model translation'}).click();
  await page.getByText('Matches the model (ignoring punctuation and case).',{exact:true}).waitFor();
  await page.getByText('1. Listening and dictation',{exact:true}).click();
  await page.getByLabel('French dictation answer').fill('Lorsque nous étions enfants, nous passions nos étés dans le jardin de notre grand-mère.');
  await page.getByRole('button',{name:'Compare dictation'}).click();
  await page.getByText('Matches the original text (ignoring punctuation and case).',{exact:true}).waitFor();
  await noOverflow(page);
  await page.getByRole('button',{name:'Bookmark reading',exact:true}).click();
  await page.getByRole('button',{name:'Mark reading complete',exact:true}).click();
  await page.locator('.parallel-note:visible').getByRole('button',{name:'Save expression',exact:true}).click();
  const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('llz.french.progress.v1')).readingProgress.garden);
  check(record.bookmarked&&record.completed&&record.saved['0:0']&&record.quiz['0']&&record.translation['2:0']&&record.dictation['0'],'Reading progress and exercise outcomes saved');
  await page.reload();
  await page.getByRole('heading',{name:'Le jardin oublié'}).waitFor();
  check(await page.getByRole('button',{name:'✓ Bookmark reading',exact:true}).getAttribute('aria-pressed')==='true','Bookmark persisted after reload');
  await go(page,'#reading-progress','My reading dashboard');
  await page.getByRole('heading',{name:'Saved vocabulary',exact:true}).waitFor();
  check(await page.getByText('étions',{exact:true}).count()===1,'Saved expression visible in dashboard');
  await go(page,'#reading-review','Vocabulary retention laboratory');
  await page.getByLabel('Reading recall mode').selectOption('es');
  await page.getByRole('button',{name:'Start reading review'}).click();
  await page.locator('.flash').filter({hasText:'éramos'}).waitFor();
  await page.getByLabel('Recall answer in French').fill('étions');
  await page.getByRole('button',{name:'Reveal expression'}).click();
  await page.getByText('Matches the saved expression.',{exact:true}).waitFor();
  await page.getByRole('button',{name:/^Good ·/}).click();
  await page.getByRole('heading',{name:'Review session complete'}).waitFor();
  const review=await page.evaluate(()=>JSON.parse(localStorage.getItem('llz.french.progress.v1')).readingProgress.garden.review['0:0']);
  check(review.interval===1&&review.lastRating==='good','Reading review rating persisted');
  await page.reload();
  await heading(page,'Vocabulary retention laboratory');
  await page.getByRole('button',{name:'Start reading review'}).click();
  await page.getByRole('heading',{name:'No cards in this deck'}).waitFor();
  await page.getByLabel('Reading review deck').selectOption('all');
  await page.getByLabel('Reading recall mode').selectOption('cloze');
  await page.getByRole('button',{name:'Start reading review'}).click();
  await page.locator('.flash').filter({hasText:'[…]'}).waitFor();
  await noOverflow(page);
  await go(page,'#reading-progress','My reading dashboard');
  await page.getByRole('button',{name:'Remove expression',exact:true}).click();
  await page.getByText('Save an expression from its contextual note to build your vocabulary list.',{exact:true}).waitFor();
  await noOverflow(page);
  if(viewport.width<761){await page.locator('#academy-section').selectOption('textbook');await heading(page,'The textbook');}
  else await go(page,'#textbook','The textbook');
  await page.locator('a[href="#chapter/demo-chapter"]').first().click();
  await page.locator('.reader').waitFor();await noOverflow(page);
  await go(page,'#dictionary','Linguistic encyclopedia');
  await page.getByLabel('Search dictionary').fill('beton');
  await page.locator('.dict-headword').filter({hasText:'le béton'}).waitFor();
  await page.locator('.dict-headword').filter({hasText:'le béton'}).click();
  await heading(page,'le béton');
  await go(page,'#session/demo-day/full','Baseline and introductions');
  await page.getByRole('button',{name:'Begin lesson',exact:true}).click();
  await page.getByRole('button',{name:'I studied a section',exact:true}).click();
  await page.getByRole('button',{name:'Try to recall it',exact:true}).click();
  await page.getByLabel('Your answer in French').fill('Je tiens à toi.');
  await page.getByRole('button',{name:'Check answer',exact:true}).click();
  await page.getByText('Matches the textbook answer.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  check(await page.evaluate(()=>!!localStorage.getItem('llz.french.guided.v1.full.demo-day')),'Guided progress persisted');
  await go(page,'#practice','Practice & review');await page.getByRole('button',{name:'Reveal answer',exact:true}).click();
  await page.getByRole('button',{name:/^Good/}).click();
  check(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('llz.french.progress.v1')).cards).length>0),'Review persisted');
  await go(page,'#listen','Listening & speaking');await noOverflow(page);
  await go(page,'#assessments','Assessments');await noOverflow(page);
  await go(page,'#statistics','French study statistics');await noOverflow(page);
  await go(page,'#progress','My progress');await noOverflow(page);
  check(errors.length===0,'Uncaught errors: '+errors.join('; '));await page.close();
 }
 const pack=process.env.LLZ_FRENCH_PACK||path.resolve('course-content/LLZ_French_Academy_v1.0_Content_Pack.zip');
 let hasPack=false;try{hasPack=(await stat(pack)).isFile();}catch{}
 if(hasPack){
  const page=await browser.newPage({viewport:{width:390,height:844}});await page.goto(url);
  await go(page,'#install','Course content');
  await page.getByLabel('Select French academy content ZIP').setInputFiles(pack);
  await page.getByRole('button',{name:'Install course',exact:true}).click();
  await page.locator('#course-status').filter({hasText:'Local content pack'}).waitFor({timeout:120000});
  await page.reload();await page.locator('#course-status').filter({hasText:'Local content pack'}).waitFor();
  await go(page,'#textbook','The textbook');await page.getByText('66 of 66 chapters',{exact:false}).waitFor();
  await go(page,'#assessments','Assessments');await page.getByRole('button',{name:'Start assessment'}).waitFor();
  await go(page,'#listen','Listening & speaking');await page.locator('a[href="#listen/LS-A1-01"]').click();await page.getByRole('button',{name:/2. Dictation/}).click();
  await page.getByLabel('French dictation response').fill('Il part du quai trois.');
  await page.getByRole('button',{name:'Compare dictation'}).click();await page.getByText('Text comparison · 100%',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Save dictation practice'}).click();
  check(await page.evaluate(()=>JSON.parse(localStorage.getItem('llz.french.progress.v1')).listeningDetails['LS-A1-01'].dictation.accuracy===100),'Full pack dictation persisted');
  await noOverflow(page);await page.close();
 }else console.log('Full-pack browser checks skipped: original ZIP not present in this checkout.');
 if((await stat(path.join(root,'french-data/manifest.json')).catch(()=>null))?.isFile()){
  serveHosted=true;
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(url);await page.locator('#course-status').filter({hasText:'Hosted content'}).waitFor();
  await go(page,'#welcome','Learn French through what you already know.');
  await page.getByText('No installation is necessary.',{exact:false}).waitFor();
  await page.getByRole('link',{name:'Verb conjugations',exact:false}).first().click();await heading(page,'Linguistic encyclopedia');
  check(await page.getByLabel('Reference bank').inputValue()==='verbs','Hosted bank shortcut selects verbs');
  await go(page,'#explore/four%20types%20of%20transfer','Explore the academy');
  await page.getByRole('link',{name:'2. Four types of transfer',exact:true}).click();
  await page.locator('.reader').waitFor();
  await page.waitForFunction(()=>document.activeElement?.id==='read-2-four-types-of-transfer');
  check(await page.locator('#read-2-four-types-of-transfer').isVisible(),'Section directory opens and focuses the matching chapter section');
  await noOverflow(page);
  await go(page,'#install','Course content');await page.getByRole('heading',{name:'Complete course hosted'}).waitFor();
  check(await page.locator('input[type=file]').count()===0,'Hosted course does not require local file');
  await go(page,'#textbook','The textbook');await page.getByText('66 of 66 chapters',{exact:false}).waitFor();
  await go(page,'#assessments','Assessments');await page.getByRole('button',{name:'Start assessment'}).waitFor();
  await noOverflow(page);await page.close();
 }else console.log('Hosted-course browser checks skipped: no hosted assets in build.');

 console.log(checks+' browser smoke assertions passed');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
