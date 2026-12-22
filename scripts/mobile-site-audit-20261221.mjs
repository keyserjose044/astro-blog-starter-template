import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://lifeloggerz.com';
const WIDTH = Number(process.env.AUDIT_WIDTH || 390);
const HEIGHT = Number(process.env.AUDIT_HEIGHT || 844);
const OUT = path.resolve('mobile-audit-output');
const DEEP = WIDTH === 390;
const ROUTES = [
  '/', '/stats/', '/day/', '/pursuits/', '/pursuits/guitar/', '/pursuits/dance/',
  '/pursuits/running/', '/pursuits/languages/', '/guitar/', '/music/guitar/',
  '/books/', '/music/albums/', '/albums/', '/music/composers/', '/art/',
  '/blog/', '/blog/rawdatapost2025/', '/blog/daily-snapshot/',
  '/blog/2026interactivegstemplate/', '/blog/original-to-do-list-template/',
  '/blog/research-paper-fill-in-template/', '/templates/',
  '/about/', '/about/lifeloggerz/', '/about/me/', '/timeline/', '/faq/',
  '/inspirations/', '/404.html',
];
const DEEP_LINKS = [
  '/day/?date=2026-12-20',
  '/stats/?date=2026-12-20#daily',
  '/stats/?metric=guitar&view=monthly&range=year#graphs',
  '/stats/#hobby-time', '/stats/#milestones',
  '/timeline/#year-2025', '/faq/#who-is-lifeloggerz-for',
  '/pursuits/guitar/#skills', '/pursuits/dance/#practice',
  '/pursuits/guitar/?standalone=1', '/pursuits/dance/?standalone=1',
  '/pursuits/running/?standalone=1', '/pursuits/languages/?standalone=1',
];

await fs.mkdir(path.join(OUT, 'screenshots'), {recursive:true});
await fs.mkdir(path.join(OUT, 'states'), {recursive:true});
const report = { baseUrl: BASE, productionSha: process.env.AUDIT_SITE_SHA || 'unknown',
  generatedAt: new Date().toISOString(), viewport: {width:WIDTH,height:HEIGHT,touch:true},
  routes: ROUTES, pages: [], deepLinks: [], states: [], stateAttempts: []};

const slug = (value) => value.replace(/[^a-z0-9]+/gi,'-').replace(/^-+|-+$/g,'').toLowerCase() || 'home';
const pause = (page, ms=350) => page.waitForTimeout(ms);
const visible = async (locator) => {
  for (const item of await locator.all()) if (await item.isVisible().catch(()=>false)) return item;
  return null;
};
const text = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0,120);
const safeURL = (s) => { try { const u = new URL(s); return u.origin + u.pathname; } catch { return 'unknown'; } };
const browser = await chromium.launch({headless:true});
const context = await browser.newContext({
  viewport:{width:WIDTH,height:HEIGHT}, screen:{width:WIDTH,height:HEIGHT},
  isMobile:true, hasTouch:true, deviceScaleFactor:1,
  reducedMotion:'reduce', locale:'en-US',
});
const page = await context.newPage();
page.setDefaultTimeout(3500);
page.setDefaultNavigationTimeout(25000);
let errors = [], failures = [];
page.on('pageerror', e => errors.push(text(e.message)));
page.on('requestfailed', r => failures.push({url:safeURL(r.url()), error:text(r.failure()?.errorText)}));
page.on('response', r => {if(r.status()>=400) failures.push({url:safeURL(r.url()),status:r.status()});});

async function open(route) {
  errors = []; failures = [];
  let navError = '', status = null;
  try { const r=await page.goto(BASE + route,{waitUntil:'domcontentloaded'}); status=r?.status() ?? null; }
  catch(e) { navError=text(e.message); }
  await page.waitForLoadState('domcontentloaded',{timeout:6000}).catch(()=>{});
  await page.evaluate(()=>Promise.race([document.fonts?.ready, new Promise(r=>setTimeout(r,700))])).catch(()=>{});
  await pause(page, 500);
  if (/\/stats\//.test(page.url())) {
    await page.waitForFunction(()=>document.querySelector('#archive-status')?.textContent.includes('connected') ||
      document.querySelector('#graphs .sev2-toolbar') || document.querySelector('#day-date')?.value,
      undefined, {timeout:12000}).catch(()=>{});
  } else if (route==='/' || route.startsWith('/pursuits/')) {
    await page.waitForFunction(()=> {
      const b=document.querySelector('[data-mobile-snapshot] button[data-prev]');
      return !b || !b.disabled;
    },undefined,{timeout:8000}).catch(()=>{});
  }
  if (navError && /ERR_ABORTED|interrupted/i.test(navError) && page.url().startsWith(BASE) && (await page.title()).length) navError='';
  return {navError,status};
}

async function inspect() {
  return await page.evaluate(() => {
    const doc=document.documentElement, body=document.body;
    const normalize=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,95);
    const vis=e=>{
      if(!e || !e.getClientRects().length) return false;
      const r=e.getBoundingClientRect(), s=getComputedStyle(e);
      return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&s.opacity!=='0';
    };
    const label=e=>normalize(e.getAttribute('aria-label')||e.textContent||e.getAttribute('alt')||e.id||e.tagName);
    const describe=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+' '+label(e);
    const small=[...doc.querySelectorAll('button,summary,select,input:not([type=hidden]),[role=button],[role=tab]')]
      .filter(vis).map(e=>({element:describe(e),w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)}))
      .filter(e=>e.w<40||e.h<40);
    const h=[...doc.querySelectorAll('h1,h2,h3')].filter(vis).map(e=>({tag:e.tagName,text:label(e),y:Math.round(e.getBoundingClientRect().top+scrollY)}));
    const images=[...document.images].filter(vis);
    const broken=images.filter(e=>e.complete && e.naturalWidth===0);
    const controls=[...doc.querySelectorAll('button,summary,[role=tab],select')].filter(vis).map(e=>({label:label(e),pressed:e.getAttribute('aria-pressed'),expanded:e.getAttribute('aria-expanded'),selected:e.getAttribute('aria-selected')}));
    const scroller=doc.scrollingElement||doc;
    return { title:document.title, url:location.href, viewport:innerWidth, height:innerHeight,
      mobileMedia:matchMedia('(max-width: 767px)').matches, coarse:matchMedia('(pointer: coarse)').matches,
      documentHeight:Math.max(doc.scrollHeight,body?.scrollHeight||0), scrollWidth:Math.max(doc.scrollWidth,body?.scrollWidth||0),
      overflow:Math.max(0,Math.max(doc.scrollWidth,body?.scrollWidth||0)-innerWidth),
      headings:h.slice(0,65), controls:controls.slice(0,70),
      smallTargetCount:small.length, smallTargets:small.slice(0,20),
      imageCount:images.length, brokenImageCount:broken.length, brokenImages:broken.slice(0,10).map(e=>({alt:e.alt,src:(e.currentSrc||e.src).split('?')[0]})),
      visibleDialogs:[...doc.querySelectorAll('dialog[open],[role=dialog]')].filter(vis).map(e=>e.id || label(e)),
      textSample:normalize((document.querySelector('main')||body)?.innerText).slice(0,95),
      scrollY:Math.round(scrollY)
    };
  });
}

async function capture(name, folder, full=false, top=false) {
  const file = path.join(folder, slug(name)+'.jpg');
  const fullFile = path.join(folder, slug(name)+'--full.jpg');
  if(top) await page.evaluate(()=>scrollTo(0,0));
  const result=await inspect();
  try {
    await page.screenshot({path:path.join(OUT,file), type:'jpeg',quality:80, timeout:12000,animations:'disabled'});
    result.screenshot=file;
  } catch(e) { result.screenshotError=text(e.message); }
  if(full) {
    // Reveal a limited number of lazy images without changing the active view or clicking anything.
    const initialY=result.scrollY;
    if (!result.visibleDialogs.length) {
      await page.evaluate(async () => {
        let total= document.documentElement.scrollHeight;
        const step=Math.max(innerHeight,Math.ceil(total/12));
        for(let y=0,i=0;y<total&&i<12;y+=step,i++) {scrollTo(0,y);await new Promise(r=>setTimeout(r,70));}
        scrollTo(0,0);
      }).catch(()=>{});
      await pause(page,300);
    }
    try {
      const currentHeight=await page.evaluate(()=>document.documentElement.scrollHeight);
      if(currentHeight<=24000) {
        await page.screenshot({path:path.join(OUT,fullFile),type:'jpeg',quality:68,fullPage:true,animations:'disabled',timeout:15000});
        result.fullScreenshot=fullFile;
      } else {
        // Preserve a readable sample of very long documents.
        result.segmentScreenshots=[];
        for (const frac of [0,.25,.5,.75,1]) {
          await page.evaluate(f=>scrollTo(0, f*(document.documentElement.scrollHeight-innerHeight)),frac);
          await pause(page,150);
          const seg=path.join(folder,slug(name)+'--'+Math.round(frac*100)+'.jpg');
          await page.screenshot({path:path.join(OUT,seg),type:'jpeg',quality:75,animations:'disabled',timeout:10000});
          result.segmentScreenshots.push(seg);
        }
      }
    } catch(e) {result.fullScreenshotError=text(e.message);}
    await page.evaluate(y=>scrollTo(0,y),initialY).catch(()=>{});
  }
  result.pageErrors=[...new Set(errors)].slice(0,20);
  result.requestFailures=failures.slice(0,15);
  return result;
}
async function state(name, action, {full=false, top=false}={}) {
  const route=new URL(page.url()).pathname;
  try {
    const did=await action();
    if(did===false) {report.stateAttempts.push({route,name,result:'not available'});return false;}
    await pause(page,400);
    const result=await capture(route+'--'+name,'states',full,top);
    report.states.push({route,name,...result});
    report.stateAttempts.push({route,name,result:'captured'});
    return true;
  } catch(e) {report.stateAttempts.push({route,name,result:'failed',error:text(e.message)});return false;}
}
async function click(sel) {
  const item=await visible(page.locator(sel));
  if(!item||!(await item.isEnabled().catch(()=>false))) return false;
  await item.click({timeout:3000}); return true;
}
async function use(sel, name, options={}) {return state(name,()=>click(sel),options);}
async function buttons(sel, name, options={}) {
  const count=await page.locator(sel).count();
  const targets=[];
  for(let i=0;i<count;i++){
    const b=page.locator(sel).nth(i);
    if(await b.isVisible().catch(()=>false)) targets.push({i,label:text(await b.getAttribute('aria-label') || await b.innerText().catch(()=>''))});
  }
  for(const t of targets.slice(0,14)) {
    await state(name+'-'+(t.label||t.i), async()=>{
      const b=page.locator(sel).nth(t.i);
      if(!await b.isVisible().catch(()=>false)||!await b.isEnabled().catch(()=>false)) return false;
      await b.click({timeout:3000});return true;
    },options);
  }
}
async function picker(trigger,dialog,name) {
  if(!await use(trigger,name+'-picker'))return;
  const labels=await page.locator(dialog+' button').evaluateAll(els=>els.filter(e=>e.getClientRects().length&& !/close|dismiss/i.test(e.getAttribute('aria-label')||'')&& e.innerText.trim()!=='×').map(e=>e.innerText.replace(/\s+/g,' ').trim()).filter(Boolean)).catch(()=>[]);
  // Reopen the dialog for every distinct view; never follow external links.
  for(const label of [...new Set(labels)].slice(0,14)) {
    if(!(await page.locator(dialog).isVisible().catch(()=>false))) await click(trigger);
    await state(name+'-'+label,async()=>{
      const b=await visible(page.locator(dialog+' button').filter({hasText:label}));
      if(!b)return false; await b.click({timeout:3000});return true;
    },{full:true,top:true});
  }
  if(await page.locator(dialog).isVisible().catch(()=>false)) await page.keyboard.press('Escape').catch(()=>{});
}
async function interactive(route) {
  if(route==='/'){
    await use('.mobile-nav .nav-toggle summary','mobile-menu');
    await click('.mobile-nav .nav-toggle summary');
    await buttons('[data-mobile-snapshot] .pick button','snapshot-media');
    await use('[data-mobile-snapshot] [data-prev]','previous-recorded-day');
    await use('[data-mobile-snapshot] [data-toggle]','day-details');
    await use('[data-home-activity] summary','activity-graph',{full:true});
    await use('#show-patterns','homepage-patterns',{full:true});
    await use('#show-lifetime','homepage-lifetime',{full:true});
    await use('[data-whos-who]','family-photo');
  } else if(route==='/stats/'){
    for(const v of ['graphs','days','patterns','lifetime']){
      await use('[data-stats-view="'+v+'"]','stats-'+v,{full:true,top:true});
      if(v==='days') await buttons('[data-stats-day-view]','day-comparison',{full:true});
      if(v==='patterns') await buttons('.compare-switch button','pattern',{full:true});
      if(v==='lifetime') await buttons('.lifetime-switch button','lifetime',{full:true});
    }
    await use('.mobile-stats-head button','stats-how-it-works',{full:true,top:true});
  } else if(route==='/books/'){
    await picker('#shelf-views','#shelf-picker','book-views');
    await use('button[aria-controls][aria-expanded=false][class*=filter]','book-filters');
  } else if(route==='/music/albums/'){
    await picker('#album-views','#album-view-picker','album-views');
    await use('#album-filters-toggle','album-filters');
  } else if(route==='/art/'){
    await picker('#art-views','#art-view-picker','art-views');
    await use('#art-filters-toggle','art-filters');
  } else if(route==='/music/composers/'){
    await picker('#classical-views','#classical-picker','classical-views');
    await buttons('[data-classical-go]','classical-shortcut',{full:true,top:true});
    await use('#composer-filters','composer-filters');
  } else if(route==='/pursuits/guitar/' || route==='/guitar/' || route==='/music/guitar/'){
    if(route==='/pursuits/guitar/') await buttons('[data-guitar-tab]','guitar',{full:true,top:true});
  } else if(/^\/pursuits\/(dance|languages|running)\/$/.test(route)){
    await buttons('[data-log-tab]','pursuit',{full:true,top:true});
  } else if(route==='/faq/'){
    await buttons('[data-topic]','faq-topic',{full:true,top:true});
    await state('faq-search',async()=>{const i=await visible(page.locator('#faq-search'));if(!i)return false;await i.fill('privacy');return true;},{full:true,top:true});
  } else if(route==='/about/lifeloggerz/'){
    await buttons('.mobile-project [aria-controls^=system-]','project-guide');
    await buttons('.mobile-project [aria-controls^=example-]','tracking-example');
    await buttons('.mobile-project [data-year]','history-year');
    await buttons('.mobile-project [aria-controls^=rule-]','project-principle');
  } else if(route==='/about/me/'){
    await buttons('.mobile-profile [aria-controls^=pursuits-]','profile-pursuit');
    await buttons('.mobile-profile [aria-controls^=life-]','how-i-live');
  } else if(route==='/blog/'){
    await buttons('[data-mode]','blog-mode',{full:true,top:true});
    await use('.phone-upcoming','upcoming-posts');
  } else if(route==='/templates/'){
    await use('.sheet-zoom','template-preview');await page.keyboard.press('Escape').catch(()=>{});
  } else if(route==='/inspirations/'){
    for(let i=0;i<8;i++) await use('.story-pager [data-step="1"]','inspiration-'+(i+2));
    await use('.inspirations-page button[aria-controls][aria-expanded=false]','inspiration-story');
  }
}
try{
  for(const route of ROUTES){
    console.log('[audit '+WIDTH+'] '+route);
    const info=await open(route);
    let result;
    try {result=await capture(route,'screenshots',DEEP,true);}
    catch(e){result={url:page.url(),error:text(e.message)}}
    report.pages.push({route,...info,...result});
    await fs.writeFile(path.join(OUT,'report.json'),JSON.stringify(report,null,2));
    if(DEEP&&!info.navError) await interactive(route).catch(e=>report.stateAttempts.push({route,result:'interaction failure',error:text(e.message)}));
  }
  if(DEEP) for(const route of DEEP_LINKS){
    console.log('[deep link] '+route);
    const info=await open(route);
    let result;
    try{result=await capture('deep-'+route,'states',false,true);}catch(e){result={url:page.url(),error:text(e.message)}}
    report.deepLinks.push({route,...info,...result});
  }
}finally{
  await browser.close();
  report.finishedAt=new Date().toISOString();
  await fs.writeFile(path.join(OUT,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({viewport:report.viewport,pages:report.pages.length,states:report.states.length,
    deepLinks:report.deepLinks.length,overflow:report.pages.filter(p=>p.overflow>3).map(p=>({route:p.route,px:p.overflow})),
    failures:report.pages.filter(p=>p.navError||p.error).map(p=>({route:p.route,error:p.navError||p.error}))},null,2));
}
