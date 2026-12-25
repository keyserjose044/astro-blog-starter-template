import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.HOME_QA_URL || 'http://127.0.0.1:4173';
const output = 'inspirations-responsive-audit';
await mkdir(output, { recursive: true });
const browser = await chromium.launch(process.env.HOME_QA_CHROMIUM ? { executablePath: process.env.HOME_QA_CHROMIUM } : {});
const ids = ['phil-von-stade', 'michael-phelps', 'quantified-self', 'perfice', 'vegantechnomad',
  'efficiency-is-everything', 'raptitude', 'feltron', 'ryot'];
const failures = [];
let desktopHeight;
const layouts = [
  { width: 320 }, { width: 390 }, { width: 768 }, { width: 769 },
  { width: 1024, touch: true }, { width: 1024 }, { width: 1100 },
  { width: 1440 }, { width: 1920 },
];

try {
  for (const { width, touch = false } of layouts) {
    const name = String(width) + (touch ? '-touch' : '');
    const mobile = width <= 768 || (width <= 1024 && touch);
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
    const activate = locator => touch ? locator.tap() : locator.click();
    page.setDefaultTimeout(10000);
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    try {
      await page.goto(origin + '/inspirations/', { waitUntil: 'domcontentloaded' });
      const main = page.locator('.inspirations-page[data-reader]');
      await main.waitFor();
      const tiles = main.locator('.inspiration-tile');
      const pager = main.locator('.story-pager');
      const selected = main.locator('.inspiration-card[data-selected]');
      const storyParagraphs = selected.locator('.card-paragraphs p');
      assert.equal(await tiles.count(), 9);
      assert.equal(await main.locator('.inspiration-tile:visible').count(), 9);
      assert.equal(await main.locator('.inspiration-card:visible').count(), 1);
      assert.equal(await selected.getAttribute('id'), ids[0]);
      assert.equal(await main.locator('.inspiration-tile[aria-current=true]').count(), 1);
      assert.equal(await storyParagraphs.first().isVisible(), !mobile);
      assert.equal(await selected.locator('.story-actions button').isVisible(), mobile);
      assert.equal(await main.locator('.closing-panel').isVisible(), !mobile);
      assert.equal(await main.locator('.page-hero').isVisible(), !mobile);
      if (!mobile) {
        assert.equal(await main.locator('.chapter-heading:visible').count(), 1);
        assert.equal(await main.locator('.story-position').textContent(), 'Story 1 of 9');
        assert.equal(await main.locator('.story-position').isVisible(), true);
        if (width >= 1100) {
          const a = await main.locator('#idea-map').boundingBox();
          const b = await main.locator('.inspiration-reader').boundingBox();
          assert(a.x + a.width <= b.x + 1, 'map and reader share the row');
          assert(Math.abs(a.y-b.y) <= 2, 'map and reader aligned at top');
        }
      } else {
        assert.equal(await main.locator('.story-position').isVisible(), false);
        assert.equal(await main.locator('.inspiration-intro').isVisible(), true);
      }
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.querySelectorAll('.inspiration-tile img, .inspiration-card[data-selected] img')].map(img => img.decode().catch(() => {})));
      });
      assert(await main.locator('.inspiration-tile img').evaluateAll(imgs => imgs.every(img => img.complete && img.naturalWidth > 0)), 'all gallery images loaded');
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      if (width === 1440) desktopHeight = height;
      // Full-page screenshots may temporarily override device emulation in Chromium.
      // Capture the touchscreen only after verifying its interactions.
      if (!touch) await page.screenshot({ path: output + '/inspirations-' + name + '.png', fullPage: true });
      for (let i = 0; i < ids.length; i++) {
        await activate(main.locator('.inspiration-tile[href="#' + ids[i] + '"]'));
        assert.equal(await selected.getAttribute('id'), ids[i]);
        assert.equal(await main.locator('.inspiration-tile[aria-current=true]').getAttribute('href'), '#' + ids[i]);
        assert.equal(new URL(page.url()).hash, '#' + ids[i]);
        assert.equal(await main.locator('.inspiration-card:visible').count(), 1);
        assert.equal(await storyParagraphs.first().isVisible(), !mobile, 'story presentation after selecting ' + ids[i] + '; media=' + await page.evaluate(() => JSON.stringify({ width: innerWidth, coarse: matchMedia('(pointer: coarse)').matches, fine: matchMedia('(pointer: fine)').matches, touch: navigator.maxTouchPoints })));
        if (!mobile) {
          assert.equal(await selected.locator('.takeaway').isVisible(), true);
          assert.equal(await selected.locator('.external-link').isVisible(), true);
          assert.equal(await selected.locator('.card-paragraphs p').count(), 2);
          assert(await selected.locator('.internal-link').count() > 0);
          assert.equal(await main.locator('.story-position').textContent(), 'Story ' + (i + 1) + ' of 9');
        }
      }
      // RYOT's links survive, and the pager wraps in both directions.
      if (mobile) {
        await activate(selected.locator('.story-actions button'));
        assert(await storyParagraphs.first().isVisible());
        assert.equal(await selected.locator('.story-actions button').getAttribute('aria-expanded'), 'true');
        assert.equal(await selected.locator('.internal-link:visible').count(), 3);
        await activate(selected.locator('.story-actions button'));
        assert.equal(await storyParagraphs.first().isVisible(), false);
      } else {
        assert.equal(await selected.locator('.internal-link:visible').count(), 3);
        if (width === 1440) await page.screenshot({ path: output + '/inspirations-ryot-desktop.png', fullPage: true });
      }
      await activate(pager.locator('[data-step="1"]'));
      assert.equal(await selected.getAttribute('id'), ids[0]);
      await activate(pager.locator('[data-step="-1"]'));
      assert.equal(await selected.getAttribute('id'), ids[8]);
      await page.evaluate(() => { location.hash = 'optimize-experiment'; });
      await main.locator('#efficiency-is-everything[data-selected]').waitFor();
      await page.goto(origin + '/inspirations/#feltron', { waitUntil: 'domcontentloaded' });
      await main.locator('#feltron[data-selected]').waitFor();
      assert.equal(await main.locator('.inspiration-tile[aria-current=true]').getAttribute('href'), '#feltron');
      if (width === 1440) {
        await page.setViewportSize({ width: 390, height: 900 });
        await selected.locator('.story-actions button').waitFor();
        assert.equal(await selected.getAttribute('id'), 'feltron');
        assert.equal(await storyParagraphs.first().isVisible(), false);
        await page.setViewportSize({ width: 1440, height: 900 });
        await storyParagraphs.first().waitFor();
        assert.equal(await selected.getAttribute('id'), 'feltron');
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal page overflow');
      if (touch) {
        await page.goto(origin + '/inspirations/', { waitUntil: 'domcontentloaded' });
        await main.waitFor();
        await page.screenshot({ path: output + '/inspirations-' + name + '.png', fullPage: true });
      }
      console.log('PASS ' + name + ': initial height ' + height + 'px');
    } catch (error) {
      failures.push(name + ': ' + error.stack);
      await page.screenshot({ path: output + '/failure-' + name + '.png', fullPage: true }).catch(() => {});
    } finally { await page.close(); }
  }

  // A script-disabled browser must still be able to browse every original story.
  const fallback = await browser.newPage({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  await fallback.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await fallback.goto(origin + '/inspirations/', { waitUntil: 'domcontentloaded' });
  assert.equal(await fallback.locator('.inspiration-card:visible').count(), 9);
  assert.equal(await fallback.locator('.card-paragraphs p:visible').count(), 18);
  const fallbackHeight = await fallback.locator('body').evaluate(el => el.scrollHeight);
  if (desktopHeight) {
    assert(desktopHeight < fallbackHeight * .5, 'desktop reader is less than half as tall as all nine stories');
    console.log('1440px desktop reader: ' + desktopHeight + 'px versus ' + fallbackHeight + 'px sequential fallback');
  }
  await fallback.close();
} finally { await browser.close(); }
if (failures.length) throw new Error(failures.join('\n'));
