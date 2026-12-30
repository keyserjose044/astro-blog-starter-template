import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const baseURL = process.env.HOME_QA_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({executablePath:process.env.HOME_QA_CHROMIUM});
try {
  for (const width of [390,1440]) {
    const mobile = width < 1000;
    const page = await browser.newPage({baseURL,viewport:{width,height:mobile?844:650},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
    const nav = page.locator(mobile ? '.mobile-nav' : '.desktop-nav');
    const current = async href => {
      const links = nav.locator('a[aria-current]');
      await links.first().waitFor({state:'attached'});
      assert.deepEqual(await links.evaluateAll(items => items.map(a => a.getAttribute('href'))), [href]);
    };
    for (const route of ['/months/', '/years/', '/stories/eras/']) {
      await page.goto(route,{waitUntil:'domcontentloaded'});
      await current(route.startsWith('/stories/') ? '/blog/' : '/stats/');
    }
    await page.goto('/blog/?q=old&ref=test',{waitUntil:'domcontentloaded'});
    await page.locator('main[data-enhanced]').waitFor();
    const q = page.locator('#q');
    await q.fill('template');
    if (mobile) await page.locator('[data-topic]').selectOption('templates');
    else await page.locator('[data-filter=templates]').click();
    const results = page.locator('#grid [data-search]:visible');
    const count = await results.count();
    assert(count > 0);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('main[data-enhanced]').waitFor();
    assert.equal(await q.inputValue(),'template');
    assert.equal(new URL(page.url()).searchParams.get('ref'),'test');
    assert.equal(await results.count(),count);
    await q.fill('');
    assert(!new URL(page.url()).searchParams.has('q'));
    if (mobile) {
      await page.goto('/about/lifeloggerz/?view=faq',{waitUntil:'domcontentloaded'});
      await page.locator('.mobile-project[data-current-view=faq]').waitFor();
      await current('/faq/');
      await page.locator('[data-project-view=guide]').tap();
      await current('/about/lifeloggerz/');
      await page.goBack();
      await page.locator('.mobile-project[data-current-view=faq]').waitFor();
      await current('/faq/');
    } else {
      const menu = nav.locator('.desktop-dropdown').first();
      const trigger = menu.locator('summary');
      await trigger.focus();
      assert.equal(await menu.getAttribute('open'),null);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      assert(await menu.locator('a:focus').count());
      await page.keyboard.press('Escape');
      assert(await trigger.evaluate(el => el === document.activeElement));
      assert.equal(await menu.getAttribute('open'),null);
      await trigger.click();
      await menu.locator('a').first().waitFor();
      await trigger.click();
      assert.equal(await menu.getAttribute('open'),null);
    }
    console.log('PASS navigation and Blog filters at',width);
    await page.close();
  }
} finally { await browser.close(); }
