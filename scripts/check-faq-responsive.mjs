import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.CANDIDATE_BASE || 'http://127.0.0.1:4173';
const output = 'faq-responsive-audit';
await mkdir(output, { recursive: true });
const browser = await chromium.launch(process.env.HOME_QA_CHROMIUM ? { executablePath: process.env.HOME_QA_CHROMIUM } : {});
const topics = [
  ['getting-started', 5], ['what-i-track', 5], ['tools-templates', 5],
  ['privacy-data', 3], ['philosophy-purpose', 4], ['contact-collaboration', 2],
];
const failures = [];
const desktopWidths = [769, 1024, 1100, 1440, 1920];

async function open(page, path) {
  try { await page.goto(origin + path, { waitUntil: 'domcontentloaded' }); }
  catch (err) { if (!/ERR_ABORTED|interrupted/i.test(err.message)) throw err; }
}
async function noOverflow(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'No horizontal overflow');
}
async function height(page) {
  return page.evaluate(() => document.documentElement.scrollHeight);
}

try {
  for (const width of desktopWidths) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    try {
      await open(page, '/faq/');
      const main = page.locator('.faq-page[data-ready]');
      await main.waitFor();
      const items = main.locator('.faq-item');
      const visible = main.locator('.faq-item:visible');
      const openItems = main.locator('.faq-item:visible[open]');
      const groups = main.locator('.faq-group:visible');
      const nav = main.locator('.category-nav');
      const search = main.locator('#faq-search');
      const toggle = main.locator('#toggle-all');
      assert.equal(await items.count(), 24);
      assert.equal(await main.locator('.faq-group').count(), 6);
      assert.equal(await nav.locator('a').count(), 7);
      assert.equal(await visible.count(), 5, 'Default mobile-inspired topic');
      assert.equal(await openItems.count(), 5, 'Full desktop answers open by default');
      assert.equal(await groups.first().getAttribute('id'), 'getting-started');
      assert.equal(await nav.locator('[aria-current=true]').getAttribute('data-nav-target'), 'getting-started');
      assert.equal(await toggle.textContent(), 'Close all');
      assert.equal(await page.locator('article.wrap > .hero-image').isVisible(), false);
      assert.equal(await page.locator('.prose > .title').isVisible(), false);
      assert.equal(await main.locator('.faq-intro-image').isVisible(), true);
      assert.equal(await visible.first().locator('summary').evaluate(el => getComputedStyle(el, '::after').content), 'none', 'No duplicate disclosure icon');
      const intro = await main.locator('.faq-intro').boundingBox();
      const header = await page.locator('.site-header').boundingBox();
      assert(intro.y - (header.y + header.height) < 50, 'No oversized blank gap above the FAQ');
      await page.waitForFunction(() => document.querySelector('.faq-intro-image').naturalWidth > 0);
      await page.evaluate(() => document.fonts.ready);
      await noOverflow(page);
      // The structured data and the complete desktop copy must agree.
      const schema = await page.evaluate(() => Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
        .map(node => { try { return JSON.parse(node.textContent); } catch { return null; } })
        .find(json => json?.['@type'] === 'FAQPage'));
      assert.equal(schema.mainEntity.length, 24);
      const rendered = await items.evaluateAll(els => els.map(el => ({
        question: el.querySelector('.question-text .faq-wide').textContent.trim(),
        answer: el.querySelector('p.faq-wide').textContent.trim(),
      })));
      assert.deepEqual(rendered, schema.mainEntity.map(el => ({ question: el.name, answer: el.acceptedAnswer.text })));
      const initialHeight = await height(page);
      if (width >= 1050) {
        const a = await nav.boundingBox(), b = await main.locator('.faq-content').boundingBox();
        assert(a.x + a.width <= b.x, 'Topic navigation and answers use desktop space side by side');
      }
      if (width >= 1150) {
        const a = await visible.nth(0).boundingBox(), b = await visible.nth(1).boundingBox();
        assert(a.x + a.width <= b.x && Math.abs(a.y - b.y) < 3, 'Answer cards form two columns');
      }
      await page.screenshot({ path: output + '/desktop-' + width + '.jpg', type: 'jpeg', quality: 85, fullPage: true });
      for (const [key, count] of topics) {
        await nav.locator('[data-nav-target="' + key + '"]').click();
        assert.equal(await groups.count(), 1);
        assert.equal(await groups.first().getAttribute('id'), key);
        assert.equal(await visible.count(), count);
        assert.equal(await openItems.count(), count);
        assert.equal(await nav.locator('[aria-current=true]').getAttribute('data-nav-target'), key);
        assert.equal(new URL(page.url()).hash, '#' + key);
      }
      await nav.locator('[data-nav-target=all]').click();
      assert.equal(await visible.count(), 24);
      assert.equal(await openItems.count(), 24);
      const allHeight = await height(page);
      assert(initialHeight < allHeight * .75, 'Default topic is substantially shorter than all questions');
      assert(await main.locator('#who-is-lifeloggerz-for .answer-links a[href="/about/lifeloggerz/"]').isVisible(), 'Mobile How it started link retained');
      assert(await main.locator('#do-you-review-the-data .answer-links a[href*="date=random"]').isVisible(), 'Mobile random day link retained');
      await toggle.click();
      assert.equal(await openItems.count(), 0);
      await visible.first().locator('summary').click();
      assert.equal(await openItems.count(), 1, 'Individual native disclosure works');
      await toggle.click();
      assert.equal(await openItems.count(), 24);

      await nav.locator('[data-nav-target=getting-started]').click();
      await search.fill('Google Sheets');
      assert(await visible.count() > 0 && await visible.count() < 24);
      assert.equal(await visible.count(), await openItems.count(), 'Search returns fully open answers across topics');
      assert(await main.locator('#why-google-sheets').isVisible());
      assert.equal(await nav.locator('[aria-current=true]').count(), 0);
      await search.fill('zzzz-no-match-zzzz');
      assert(await main.locator('#faq-no-results').isVisible());
      assert.equal(await visible.count(), 0);
      assert.equal(await toggle.isVisible(), false);
      await main.locator('#clear-search').click();
      assert.equal(await search.inputValue(), '');
      assert.equal(await openItems.count(), 5);

      await page.keyboard.press('Control+k');
      assert(await search.evaluate(el => document.activeElement === el));
      await search.fill('privacy');
      await page.keyboard.press('Escape');
      assert.equal(await search.inputValue(), '');
      await main.locator('[data-open-question=habit-tracker-difference]').click();
      assert(await main.locator('#habit-tracker-difference[open]').isVisible());
      assert.equal(await groups.first().getAttribute('id'), 'what-i-track');
      await open(page, '/faq/#protect-and-back-up');
      await main.locator('#protect-and-back-up[open]').waitFor();
      assert.equal(await groups.first().getAttribute('id'), 'privacy-data');
      await open(page, '/about/lifeloggerz/?view=faq#faq-why-google-sheets');
      await page.waitForURL(url => url.pathname === '/faq/');
      await main.locator('#why-google-sheets[open]').waitFor();
      assert.equal(await groups.first().getAttribute('id'), 'tools-templates');
      await noOverflow(page);
      console.log('PASS desktop ' + width + ': ' + initialHeight + 'px default vs ' + allHeight + 'px all open; all 24 answers and links accessible');
    } catch (err) {
      failures.push(width + ': ' + err.stack);
      await page.screenshot({ path: output + '/failure-' + width + '.jpg', type: 'jpeg', fullPage: true }).catch(() => {});
    } finally { await page.close(); }
  }

  for (const width of [390, 768, 1024]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    try {
      await open(page, '/faq/?test=preserved#who-is-lifeloggerz-for');
      await page.waitForURL(url => url.pathname === '/about/lifeloggerz/' && url.searchParams.get('view') === 'faq');
      const mobile = page.locator('.mobile-project[data-current-view=faq] [data-mobile-faq]');
      await mobile.waitFor();
      assert.equal(new URL(page.url()).searchParams.get('test'), 'preserved');
      assert.equal(await mobile.locator('[data-faq-item]').count(), 24);
      assert.equal(await mobile.locator('[data-faq-topic]').count(), 6);
      assert.equal(await mobile.locator('[data-faq-item]:visible[open]').count(), 1, 'Mobile still opens just the first question');
      await mobile.locator('[data-faq-topic=privacy-data]').tap();
      assert.equal(await mobile.locator('[data-faq-item]:visible').count(), 3);
      await mobile.locator('[data-faq-toggle]').tap();
      assert.equal(await mobile.locator('[data-faq-item]:visible[open]').count(), 3);
      await noOverflow(page);
      await page.screenshot({ path: output + '/mobile-' + width + '.jpg', type: 'jpeg', quality: 85, fullPage: true });
      console.log('PASS touch ' + width + ': original consolidated FAQ and deep links');
    } catch (err) {
      failures.push('touch ' + width + ': ' + err.stack);
      await page.screenshot({ path: output + '/failure-touch-' + width + '.jpg', type: 'jpeg', fullPage: true }).catch(() => {});
    } finally { await page.close(); }
  }

  const fallback = await browser.newPage({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  await open(fallback, '/faq/');
  assert.equal(await fallback.locator('.faq-item:visible').count(), 24);
  assert.equal(await fallback.locator('.faq-tools').isVisible(), false, 'No nonfunctional search UI without scripts');
  await fallback.locator('#why-google-sheets summary').click();
  assert(await fallback.locator('#why-google-sheets[open] p.faq-wide').isVisible());
  await fallback.close();
  console.log('PASS no-JavaScript: all topics and native question disclosures remain accessible');
} finally { await browser.close(); }
if (failures.length) throw new Error(failures.join('\n'));
