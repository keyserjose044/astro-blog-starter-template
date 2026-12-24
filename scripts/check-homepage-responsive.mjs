import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.HOME_QA_URL || 'http://127.0.0.1:4173';
const out = 'homepage-responsive-audit';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const failures = [];
try {
  for (const width of [320, 390, 700, 701, 768, 1024, 1440, 1920]) {
    const mobile = width <= 700;
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: 'reduce',
    });
    // This tests layout and controls even if an external public feed is temporarily offline.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === origin ? route.continue() : route.abort();
    });
    try {
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
      const main = page.locator('main.home-main');
      await main.locator('.guide-card').first().waitFor();
      const pulse = main.locator('[data-live-archive-pulse]');
      const snapshot = main.locator('[data-mobile-snapshot]');
      const guides = main.locator('.guide-grid');
      assert.equal(await pulse.isVisible(), false, `pulse visibility at ${width}`);
      assert.equal(await snapshot.isVisible(), true, `daily snapshot visibility at ${width}`);
      assert.equal(await main.locator('[data-home-activity]').isVisible(), true);
      assert.equal(await main.locator('[data-home-panels]').isVisible(), true);
      for (const selector of ['.featured-section', '.phone-explore', '.phone-family']) {
        assert(await main.locator(selector).isVisible(), `${selector} at ${width}`);
      }
      const layout = await main.evaluate(root => {
        const get = selector => root.querySelector(selector).getBoundingClientRect();
        return {
          scroll: document.documentElement.scrollWidth,
          width: document.documentElement.clientWidth,
          pulseTop: get('.archive-pulse').top,
          guideTop: get('.featured-section').top,
          guideCards: [...root.querySelectorAll('.guide-card')].map(el => ({
            left: el.getBoundingClientRect().left, top: el.getBoundingClientRect().top,
          })),
          photo: get('.about-photo-feature').left, bio: get('#behind-title').left,
          exploreTop: get('.phone-explore').top, familyTop: get('.phone-family').top,
          archiveDay: get('.pulse-card--day').left, album: get('.pulse-card--album').left,
        };
      });
      assert(layout.scroll <= layout.width + 2, `horizontal page overflow at ${width}: ${layout.scroll}`);
      assert(layout.exploreTop > layout.guideTop && layout.familyTop > layout.exploreTop);
      if (!mobile) {
        assert(await main.locator('[data-home-activity]').evaluate(el => el.open), 'Activity is open');
        assert(await main.locator('#home-patterns').isVisible(), 'Patterns is open');
        assert(await main.locator('#home-lifetime').isVisible(), 'Lifetime Stats is open');
        assert(layout.guideCards.every(card => Math.abs(card.top - layout.guideCards[0].top) < 2), 'Guides share a row');
        assert(layout.photo < layout.bio, 'Photo and biography side by side');

        for (const href of ['/books/', '/albums/', '/art/', '/stats/', '/timeline/', '/faq/', '/about/', '/months/may-2025/', '/guess-the-year/']) {
          assert(await main.locator(`a[href="${href}"]:visible`).count(), `Missing visible link ${href} at ${width}`);
        }
        assert.equal(await main.locator('.template-action:visible').count(), 3);
      } else {
        assert.equal(await main.locator('.desktop-archive-links').isVisible(), false);
        assert.equal(await main.locator('.desktop-mission').isVisible(), false);
        assert(await guides.evaluate(el => el.scrollWidth > el.clientWidth), 'Mobile guides remain swipeable');
      }
      // Full-page screenshots do not necessarily trigger below-the-fold lazy images.
      // Scroll through the guide and personal sections and let their local previews decode.
      for (const img of await main.locator('.guide-media img, .about-photo-img').all()) {
        await img.scrollIntoViewIfNeeded();
        await img.evaluate(el => el.decode());
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      if (!mobile) {
        assert.equal(await main.locator('.destinations .culture').evaluate(el => getComputedStyle(el).display), 'grid');
        assert.equal(await main.locator('.destinations .pursuits').evaluate(el => getComputedStyle(el).display), 'grid');
      }
      await page.screenshot({ path: `${out}/home-${width}.png`, fullPage: true, animations: 'disabled' });
      if (width === 390 || width === 1440) {
        const zoom = main.locator('.sheet-zoom').nth(mobile ? 1 : 0);
        await zoom.click();
        assert(await page.locator('#sheet-viewer').isVisible(), 'Spreadsheet viewer opens');
        await page.locator('#sheet-viewer [data-close]').click();
        assert(!(await page.locator('#sheet-viewer').isVisible()), 'Spreadsheet viewer closes');
        const who = main.locator('button[data-whos-who]');
        await who.click();
        assert.equal(await who.getAttribute('aria-pressed'), 'true');
        await who.click();
        assert.equal(await who.getAttribute('aria-pressed'), 'false');
      }
      console.log(`PASS homepage at ${width}px`);
    } catch (error) {
      failures.push(`${width}px: ${error.message}`);
      console.error(`FAIL homepage at ${width}px`, error);
      await page.screenshot({ path: `${out}/home-${width}-failure.png`, fullPage: true, animations: 'disabled' }).catch(() => {});
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

assert.equal(failures.length, 0, failures.join('\n'));

