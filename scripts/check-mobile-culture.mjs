import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';

const candidate = process.env.CANDIDATE_BASE || 'http://127.0.0.1:4173';
const current = 'https://lifeloggerz.com';
const out = 'culture-view-audit';
const views = [
  { id: 'books', path: '/books/', title: '📚 Books', search: '#q', filters: '#filters-toggle', filter: '#filters-panel', picker: '#shelf-views', dialog: '#shelf-picker', card: '#grid .card', info: '#info-toggle' },
  { id: 'albums', path: '/music/albums/', title: '🎵 Albums', search: '#album-search', filters: '#album-filters-toggle', filter: '#album-filters-panel', picker: '#album-views', dialog: '#album-view-picker', card: '#albums-grid .album-card', info: '#albums-info-toggle' },
  { id: 'composers', path: '/music/composers/', title: '🎼 Classical Music', search: '#composer-search', filters: '#composer-filters', filter: '#period-filter', picker: '#classical-views', dialog: '#classical-picker', card: '.composer-card', info: '.classical-canon-help-mobile-slot button' },
  { id: 'art', path: '/art/', title: '🎨 Art', search: '#art-search', filters: '#art-filters-toggle', filter: '#art-filters-panel', picker: '#art-views', dialog: '#art-view-picker', card: '#art-grid .art-card', info: '#art-info-toggle' },
];
await fs.mkdir(out, { recursive: true });
const report = [];
const browser = await chromium.launch({headless:true});
async function goto(page, path) {
  try { await page.goto(candidate + path, {waitUntil:'domcontentloaded',timeout:40000}); }
  catch(e) { if(!/ERR_ABORTED|interrupted/i.test(e.message)) throw e; }
}
async function snap(page,name) {
  await page.evaluate(() => scrollTo(0,0));
  await page.waitForTimeout(400);
  await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:88,animations:'disabled',timeout:20000});
}
async function active(page, view) {
  await page.waitForURL(u=>u.pathname===view.path);
  const nav=page.locator('.culture-sections');
  await nav.waitFor({state:'visible',timeout:15000});
  assert.equal(await nav.getAttribute('data-culture-section'),view.id);
  assert.equal(await nav.locator('a').count(),4);
  assert.equal(await nav.locator('a[aria-current="page"]').count(),1);
  assert.equal(await nav.locator('a[aria-current="page"]').getAttribute('href'),view.path);
  assert.equal((await page.locator('main h1').innerText()).trim(),'Culture');
  await page.locator(view.picker).waitFor({state:'visible',timeout:20000});
  const count=await page.locator(view.card).count();
  assert.ok(count>0,view.id+' real collection has no entries');
  const sizes=await nav.locator('a').evaluateAll(els=>els.map(el=>({height:el.getBoundingClientRect().height,width:el.getBoundingClientRect().width,label:el.textContent,fit:el.scrollWidth<=el.clientWidth+1})));
  assert.ok(sizes.every(s=>s.height>=44&&s.width>=44&&s.fit),JSON.stringify(sizes));
  assert.equal(await page.locator('main .music-nav:visible').count(),0,'No redundant music nav');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=2,'Horizontal overflow');
  return count;
}
async function checkCollection(page,view,width) {
  const count=await active(page,view);
  await snap(page,width+'-'+view.id);
  // Picker, filters, and the existing no-match search should still work.
  await page.locator(view.picker).click();
  await page.locator(view.dialog+'[open]').waitFor({state:'visible'});
  assert.ok(await page.locator(view.dialog+' button:visible').count()>=3,view.id+' view choices');
  if(width===390) await page.screenshot({path:out+'/'+width+'-'+view.id+'-picker.jpg',type:'jpeg',quality:85});
  await page.keyboard.press('Escape');
  await page.locator(view.dialog+'[open]').waitFor({state:'hidden'});
  await page.locator(view.filters).click();
  await page.locator(view.filter).waitFor({state:'visible'});
  await page.locator(view.filters).click();
  await page.locator(view.filter).waitFor({state:'hidden'});
  await page.locator(view.search).fill('zzzx-no-matching-culture-item');
  await page.waitForTimeout(350);
  assert.equal(await page.locator(view.card+':visible').count(),0,view.id+' search returns no matches');
  await page.locator(view.search).fill('');
  await page.waitForFunction(sel=>[...document.querySelectorAll(sel)].some(el=>el.getClientRects().length),view.card);
  if(view.id==='art') {
    const sort=await page.locator('#art-sort').boundingBox();
    assert.ok(sort&&sort.width>=80,'Art sort control must be readable');
    const search=await page.locator('#art-search').boundingBox();
    assert.ok(search&&search.width>width*.6,'Art search should have a full row');
  }
  if(view.id==='albums') {
    await page.locator('.album-card:visible .album-details-hit').first().click();
    await page.locator('#album-details-dialog[open]').waitFor({state:'visible'});
    await page.locator('[data-album-dialog-close]').click();
  } else if(view.id==='art') {
    await page.locator('#art-grid .art-card:visible').first().click();
    await page.locator('#art-viewer[open]').waitFor({state:'visible'});
    await page.locator('#art-viewer-close').click();
  } else if(view.id==='composers') {
    await page.locator('.composer-card:visible .composer-button').first().click();
    await page.locator('#composer-dialog[open]').waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await page.locator('#composer-dialog[open]').waitFor({state:'hidden'});
  }
  await page.evaluate(()=>scrollTo(0,0));
  return count;
}
try {
  for(const [width,height] of [[360,800],[390,844],[430,932]]) {
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await goto(page,'/culture/');
    const counts={};
    for(let i=0;i<views.length;i++){
      const v=views[i];
      counts[v.id]=await checkCollection(page,v,width);
      if(i<views.length-1) await page.locator('.culture-sections a').nth(i+1).click();
    }
    await page.goBack();
    await active(page,views[2]);
    await page.goForward();
    await active(page,views[3]);
    await goto(page,'/culture/?section=albums&test=retained#top');
    await active(page,views[1]);
    assert.equal(new URL(page.url()).searchParams.get('test'),'retained');
    assert.equal(new URL(page.url()).hash,'#top');
    await goto(page,'/albums/?test=legacy#top');
    await active(page,views[1]);
    assert.equal(new URL(page.url()).searchParams.get('test'),'legacy');
    assert.equal(new URL(page.url()).hash,'#top');
    await page.locator('.mobile-nav .nav-toggle > summary').click();
    const menu=page.locator('.mobile-nav .menu-panel');
    const culture = menu.locator('summary').filter({ hasText: 'Culture' });
    await culture.waitFor({state:'visible'});
    assert.equal(await menu.locator(':is(a[href="/books/"],a[href="/music/albums/"],a[href="/music/composers/"],a[href="/art/"]):visible').count(),0);
    if(width===390) await page.screenshot({path:out+'/390-mobile-menu.jpg',type:'jpeg',quality:85});
    await culture.click();
    for (const href of ['/books/', '/music/albums/', '/music/composers/', '/art/']) {
      await menu.locator('a[href="' + href + '"]').waitFor({state:'visible'});
    }
    await menu.locator('a[href="/books/"]').click();
    await active(page,views[0]);
    assert.equal(errors.length,0,errors.join('; '));
    report.push({width,height,counts,mobile:true,passed:true});
    await context.close();
  }
  const context=await browser.newContext({viewport:{width:1365,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await context.newPage();
  for(const view of views){
    await goto(page,view.path);
    assert.equal((await page.locator('main h1').innerText()).trim(),view.title);
    assert.equal(await page.locator('.culture-sections').isVisible(),false);
    assert.ok(await page.locator(view.card).count()>0);
    if(['albums','composers'].includes(view.id)) assert.ok(await page.locator('.music-nav').isVisible());
    await snap(page,'desktop-candidate-'+view.id);
    await page.goto(current+view.path,{waitUntil:'domcontentloaded',timeout:40000});
    await snap(page,'desktop-current-'+view.id);
  }
  report.push({width:1365,height:900,mobile:false,passed:true});
  await context.close();
} finally {
  await browser.close();
  await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2));
}
console.log(JSON.stringify(report,null,2));
