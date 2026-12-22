import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.CANDIDATE_BASE || 'http://127.0.0.1:4173';
const live = 'https://lifeloggerz.com';
const out = 'project-view-audit';
await fs.mkdir(out, {recursive:true});
const report = [];
const browser = await chromium.launch({headless:true});
function expect(condition, msg) { assert.ok(condition, msg); }
async function goto(page, url) {
  try { await page.goto(url, {waitUntil:'domcontentloaded',timeout:30000}); }
  catch (e) { if (!/ERR_ABORTED|interrupted/i.test(e.message)) throw e; }
}
async function snap(page, name) {
  await page.waitForTimeout(350);
  await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:85,fullPage:true,animations:'disabled',timeout:20000});
}
async function selected(page, view) {
  await page.locator('.mobile-project[data-current-view="'+view+'"]').waitFor({state:'visible',timeout:10000});
  const selected = page.locator('[data-project-view="'+view+'"]');
  assert.equal(await selected.getAttribute('aria-pressed'), 'true');
  for (const v of ['guide','timeline','faq']) {
    assert.equal(await page.locator('[data-project-panel="'+v+'"]').isVisible(), v===view, 'Exactly one panel visible');
  }
  const overflow = await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  expect(overflow<=2,'Horizontal overflow '+overflow);
}
async function openMobile(page, url, view) {
  await goto(page,base+url);
  await selected(page,view);
}
try {
  for (const [width,height] of [[360,800],[390,844],[430,932]]) {
    const context = await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await openMobile(page,'/about/lifeloggerz/','guide');
    if (width === 390) {
      // The archive chart is lazy-loaded; scroll to it and wait for the public feed
      // instead of capturing the initial text fallback.
      await page.locator('#project-tracking').scrollIntoViewIfNeeded();
      const chart = page.locator('#example-pursuits .project-week');
      await chart.waitFor({state:'visible',timeout:40000});
      assert.equal(await chart.locator(':scope > *').count(),7);
      expect(await chart.locator('a[href*="/stats/?date="]').count()>0,'Live archive day links');
      const range = await page.locator('#example-pursuits [data-week] small').innerText();
      expect(range.includes('min'),'Live chart range includes its unit');
      await page.screenshot({path:out+'/390-live-guide-chart.jpg',type:'jpeg',quality:85});
      await page.evaluate(()=>scrollTo(0,0));
    }
    await snap(page,width+'-guide');
    await page.locator('[aria-controls="system-1"]').click();
    expect(await page.locator('#system-1').isVisible(),'Existing guide tabs');
    await page.locator('[data-project-view="timeline"]').click();
    await selected(page,'timeline');
    await page.locator('[data-year="year-2025"]').click();
    await page.locator('[data-month="jun"]').click();
    expect(await page.locator('#month-jun').isVisible(),'Timeline month');
    await snap(page,width+'-timeline');
    await page.locator('[data-project-view="faq"]').click();
    await selected(page,'faq');
    assert.equal(await page.locator('[data-faq-item]').count(),24);
    assert.equal(await page.locator('[data-faq-topic]').count(),6);
    await page.locator('img.faq-animation').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('img.faq-animation').naturalWidth>0);
    await snap(page,width+'-faq');
    await page.locator('[data-faq-topic="privacy-data"]').click();
    assert.equal(await page.locator('[data-faq-item]:visible').count(),3);
    await page.locator('[data-faq-toggle]').click();
    assert.equal(await page.locator('[data-faq-item]:visible[open]').count(),3);
    await page.locator('[data-faq-search]').fill('privacy');
    expect(await page.locator('[data-faq-item]:visible').count()>0,'Search results');
    await snap(page,width+'-faq-search');
    await page.locator('[data-faq-search]').fill('zzzz-no-match');
    expect(await page.locator('[data-faq-empty]').isVisible(),'No-results state');
    await page.locator('[data-faq-clear]').click();
    assert.equal(await page.locator('[data-faq-search]').inputValue(),'');
    await page.locator('[data-project-view="guide"]').click();
    await selected(page,'guide');
    await page.goBack();
    await selected(page,'faq');
    await page.goForward();
    await selected(page,'guide');
    await page.locator('[data-project-link="faq"]').click();
    await selected(page,'faq');
    await openMobile(page,'/faq/?test=preserved#who-is-lifeloggerz-for','faq');
    expect(new URL(page.url()).pathname==='/about/lifeloggerz/','Legacy FAQ redirects');
    assert.equal(new URL(page.url()).searchParams.get('test'),'preserved');
    expect(await page.locator('#faq-who-is-lifeloggerz-for[open]').isVisible(),'Legacy question open');
    await openMobile(page,'/faq/#what-i-track','faq');
    expect(await page.locator('#faq-what-i-track').isVisible(),'Legacy ambiguous FAQ topic routed correctly');
    await openMobile(page,'/timeline/#year-2025-jun','timeline');
    expect(await page.locator('#month-jun').isVisible(),'Legacy month link');
    await openMobile(page,'/about/lifeloggerz/#origin-title','timeline');
    await openMobile(page,'/about/lifeloggerz/#what-i-track','guide');
    await openMobile(page,'/about/lifeloggerz/#what-i-dont-track','guide');
    expect(await page.locator('#rule-2').isVisible(),'Prior project anchors preserved');
    assert.equal(errors.length,0,errors.join('; '));
    report.push({width,height,mobile:true,passed:true});
    await context.close();
  }
  const context = await browser.newContext({viewport:{width:1365,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
  const page = await context.newPage();
  for (const [path,key] of [['/about/lifeloggerz/','guide'],['/timeline/','timeline'],['/faq/','faq']]) {
    await goto(page,base+path);
    await page.waitForTimeout(500);
    assert.equal(new URL(page.url()).pathname,path,'Original desktop route remains');
    if(key==='guide') {
      expect(await page.locator('.profile-full').isVisible(),'Desktop guide visible');
      expect(!(await page.locator('.mobile-project').isVisible()),'Mobile views hidden on desktop');
    }
    if(key==='faq') {
      assert.equal(await page.locator('.faq-item').count(),24);
      expect(await page.locator('#faq-search').isVisible(),'Original FAQ search on desktop');
    }
    if(key==='timeline') expect(await page.locator('#year-2025').count()>0,'Original timeline year exists');
    await snap(page,'desktop-candidate-'+key);
    await goto(page,live+path);
    await snap(page,'desktop-current-'+key);
  }
  await goto(page,base+'/about/lifeloggerz/?view=faq#who-is-lifeloggerz-for');
  await page.waitForURL(u=>u.pathname==='/faq/');
  await goto(page,base+'/about/lifeloggerz/?view=timeline#year-2025-jun');
  await page.waitForURL(u=>u.pathname==='/timeline/');
  report.push({width:1365,height:900,mobile:false,passed:true});
  await context.close();
} finally {
  await browser.close();
  await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2));
}
console.log(JSON.stringify(report,null,2));
