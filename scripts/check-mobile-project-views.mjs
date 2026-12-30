import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.CANDIDATE_BASE || 'http://127.0.0.1:4173';
const live = 'https://lifeloggerz.com';
const out = 'project-view-audit';
await fs.mkdir(out, {recursive:true});
const report = [];
const browser = await chromium.launch({headless:true,executablePath:process.env.HOME_QA_CHROMIUM});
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
    assert.equal(await page.locator('[data-faq-item]').count(),28);
    assert.equal(await page.locator('[data-faq-topic]').count(),6);
    await page.locator('img.faq-animation').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('img.faq-animation').naturalWidth>0);
    await snap(page,width+'-faq');
    await page.locator('[data-faq-topic="privacy-data"]').click();
    assert.equal(await page.locator('[data-faq-item]:visible').count(),4);
    await page.locator('[data-faq-toggle]').click();
    assert.equal(await page.locator('[data-faq-item]:visible[open]').count(),4);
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
  const desktopWidths = [769, 1024, 1100, 1440, 1920];
  for (const width of desktopWidths) {
    const context = await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    // Keep responsive verification deterministic and independent of third-party endpoints.
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
    const desktop = page.locator('.lifeloggerz-project-page');
    const timeline = desktop.locator('[data-desktop-timeline][data-ready]');
    const yearLinks = timeline.locator('[data-desktop-year]');
    const monthLinks = timeline.locator('[data-desktop-month]');
    const chapters = timeline.locator('[data-project-chapter]');
    const months = timeline.locator('[data-project-month]');
    await goto(page,base+'/about/lifeloggerz/');
    await timeline.waitFor({state:'visible'});
    expect(await desktop.isVisible(),'Consolidated desktop page visible');
    expect(!(await page.locator('.mobile-project').isVisible()),'Original mobile profile hidden on desktop');
    assert.equal(await page.locator('.prose > .title').isVisible(),false);
    assert.equal(await yearLinks.count(),5);
    assert.equal(await chapters.count(),5);
    assert.equal(await timeline.locator('[data-project-chapter]:visible').count(),1);
    assert.equal(await timeline.locator('[data-project-chapter=year-2025]').isVisible(),true);
    assert.equal(await monthLinks.count(),12);
    assert.equal(await months.count(),12);
    assert.equal(await timeline.locator('[data-project-month]:visible').count(),1);
    assert.equal(await desktop.locator('.project-tracking-grid article:visible').count(),6);
    assert.equal(await desktop.locator('.project-rules-grid article:visible').count(),4);
    assert.equal(await desktop.locator('.project-proof > div:visible').count(),3);
    assert.equal(await desktop.locator('.llz-track-orbit,.llz-digital-demo,.llz-story-montage,.llz-evolution').count(),0);
    await page.evaluate(() => document.fonts.ready);
    for (const image of await yearLinks.locator('img').all()) {
      await image.scrollIntoViewIfNeeded();
      await page.waitForFunction(el => el.naturalWidth > 0, await image.elementHandle());
    }
    await page.evaluate(()=>scrollTo(0,0));
    const initialHeight = await page.evaluate(()=>document.documentElement.scrollHeight);
    const positions = await yearLinks.evaluateAll(links => links.map(link=>({x:link.getBoundingClientRect().x,y:link.getBoundingClientRect().y,w:link.getBoundingClientRect().width})));
    expect(positions.every(pos=>Math.abs(pos.y-positions[0].y)<3),'All five year choices on one row');
    expect(positions.every(pos=>pos.x>=0 && pos.x+pos.w<=width+2),'Year choices remain on screen');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'No horizontal overflow');
    await snap(page,'desktop-'+width);
    for (const [year,count] of [['2022',3],['2023',3],['2024',3],['2026',6],['2025',0]]) {
      await timeline.locator('[data-desktop-year=year-'+year+']').click();
      assert.equal(await timeline.locator('[data-project-chapter]:visible').count(),1);
      assert.equal(await timeline.locator('#year-'+year).isVisible(),true);
      assert.equal(await timeline.locator('#year-'+year+' .project-milestones > article:visible').count(),count);
      assert.equal(new URL(page.url()).hash,'#year-'+year);
    }
    for (const month of ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']) {
      await timeline.locator('[data-desktop-month='+month+']').click();
      assert.equal(await timeline.locator('[data-project-month]:visible').count(),1);
      expect(await timeline.locator('[data-project-month='+month+']').isVisible(),'Month '+month+' visible');
      assert.equal(await timeline.locator('[data-project-month='+month+'] li').count(),2);
    }
    await page.goBack();
    await timeline.locator('[data-project-month=nov]').waitFor({state:'visible'});
    await page.goForward();
    await timeline.locator('[data-project-month=dec]').waitFor({state:'visible'});
    if (width === 1440) {
      for (const [path,hash,year,month] of [
        ['/timeline/?test=preserved#horz-panel-jun','#horz-panel-jun','2025','jun'],
        ['/timeline/#year-2024','#year-2024','2024',null],
        ['/timeline/#archive-1','#archive-1','2023',null],
        ['/about/lifeloggerz/?view=timeline#year-2025-sep','#year-2025-sep','2025','sep'],
        ['/about/lifeloggerz/#project-history','#project-history','2025','jan'],
        ['/about/lifeloggerz/#origin-title','#origin-title','2025','jan'],
      ]) {
        await goto(page,base+path);
        await page.waitForURL(u=>u.pathname==='/about/lifeloggerz/' && u.hash===hash);
        if(path.includes('test=preserved')) assert.equal(new URL(page.url()).searchParams.get('test'),'preserved');
        await timeline.locator('#year-'+year).waitFor({state:'visible'});
        if(month) await timeline.locator('[data-project-month='+month+']').waitFor({state:'visible'});
      }
      await goto(page,base+'/about/lifeloggerz/?view=faq#who-is-lifeloggerz-for');
      await page.waitForURL(u=>u.pathname==='/faq/');
      assert.equal(await page.locator('.faq-item').count(),28);
      expect(await page.locator('#faq-search').isVisible(),'Desktop FAQ retains its standalone search');
    }
    assert.equal(errors.length,0,errors.join('; '));
    console.log('PASS desktop '+width+': '+initialHeight+'px; five years, all twelve months, history navigation, six tracking categories, four principles');
    report.push({width,height:900,mobile:false,passed:true,initialHeight});
    await context.close();
  }

  const fallback = await browser.newPage({viewport:{width:1440,height:900},javaScriptEnabled:false});
  await goto(fallback,base+'/about/lifeloggerz/');
  assert.equal(await fallback.locator('.lifeloggerz-project-page [data-project-chapter]:visible').count(),5);
  assert.equal(await fallback.locator('.lifeloggerz-project-page [data-project-month]:visible').count(),12);
  await goto(fallback,base+'/timeline/');
  expect(await fallback.locator('a[href*="/about/lifeloggerz/"]').isVisible(),'Plain link from old timeline without JavaScript');
  await fallback.close();
  console.log('PASS no-JavaScript: all historical content visible and old route offers a direct link');

  // Measure old pages for comparison. The baseline is informational, not a gate.
  const previous = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  for (const path of ['/about/lifeloggerz/','/timeline/']) {
    try {
      await goto(previous,live+path);
      await previous.evaluate(()=>document.fonts.ready);
      console.log('LIVE BASELINE '+path+': '+await previous.evaluate(()=>document.documentElement.scrollHeight)+'px');
    } catch (err) { console.log('Live baseline unavailable: '+err.message); }
  }
  await previous.close();
} finally {
  await browser.close();
  await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2));
}
console.log(JSON.stringify(report,null,2));

