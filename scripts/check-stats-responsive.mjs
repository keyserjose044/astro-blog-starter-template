import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.HOME_QA_URL || 'http://127.0.0.1:4173';
const out = 'stats-responsive-audit';
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.HOME_QA_CHROMIUM ? { executablePath: process.env.HOME_QA_CHROMIUM } : {});
const failures = [];
// Deterministic synthetic data used exclusively inside the browser test. No
// fixture data is shipped to the homepage or written into the public archive.
const rows = [2025, 2026].flatMap(year => Array.from({ length: 64 }, (_, i) => {
  const date = new Date(Date.UTC(year, 8, 19 + i)).toISOString().slice(0, 10);
  return {
    date, status: 'complete', schemaVersion: 1, day: null, dayEvent: null,
    sleep: { hours: 6 + i % 3, napHours: 0, category: null },
    weather: { highF: 78, lowF: 55, flags: [] },
    food: { breakfastType: 'Breakfast', lunchType: null, dinnerType: null },
    diary: { words: 500 + i * 7 }, work: { hours: 4 + i % 6, category: 'Work' },
    hobbies: { bibleChapter: null, dictionaryPage: 30, languageMinutes: 20 + i % 7, runningMiles: i % 4,
      treadmillMinutes: 60, treadmillMiles: 2, totalDistanceMiles: 2 + i % 4,
      guitarMinutes: 45 + i % 5, danceMinutes: 12 + i % 2 },
    audiobook: { title: 'QA book ' + (i % 2 + 1), started: false, timestamp: null, minutes: 80 + i % 10 },
    public: { summary: 'Synthetic archive test entry.', workDescription: null, breakfast: null, lunch: null,
      dinner: null, sleepTime: null, wakeTime: null },
  };
}));
const last = rows.at(-1);
const prior = rows.at(-2);
const meta = { schemaVersion: 1, availableYears: [2025,2026], dataThrough: last.date,
  latestCompleteDate: last.date, timeZone: 'America/Chicago', updatedAt: last.date,
  recordCount: rows.length, supportedViews: [], supportedMetrics: [] };

try {
  for (const width of [320,390,767,768,1024,1440,1920]) {
    const mobile = width < 768;
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const json = data => route.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } });
      if (url.origin === origin) return route.continue();
      if (url.hostname === 'script.google.com') {
        switch (url.searchParams.get('view')) {
          case 'meta': return json(meta);
          case 'day': return json(rows.find(row => row.date === url.searchParams.get('date')) || last);
          case 'year': return json(rows.filter(row => row.date.startsWith(url.searchParams.get('year') || '2026')));
          case 'same-date': return json(rows.filter(row => Number(row.date.slice(5,7)) === Number(url.searchParams.get('month')) && Number(row.date.slice(8,10)) === Number(url.searchParams.get('day'))));
          default: return json({ diaryWords: 50000 });
        }
      }
      return route.abort();
    });
    try {
      await page.goto(origin + '/stats/', { waitUntil: 'domcontentloaded' });
      const dashboard = page.locator('.stats-dashboard');
      const graph = dashboard.locator('#graphs');
      const day = dashboard.locator('#daily');
      const previews = dashboard.locator('.archive-features');
      assert.equal(await previews.locator('.archive-story:visible').count(), 3);
      assert.equal(await previews.locator('a[href="/stories/march-2026/"]').count(), 1);
      assert.equal(await previews.locator('.current').count(), 2);
      assert(await previews.evaluate(section => {
        const cards = [...section.querySelectorAll('.archive-story')].map(c => c.getBoundingClientRect());
        const [month, year, story] = cards;
        return month.top === year.top && Math.abs(month.width - year.width) < 1 &&
          (innerWidth <= 700 ? story.top > year.bottom && Math.abs(story.right-year.right)<1 : story.top === year.top);
      }), 'Responsive archive cards');
      await graph.locator('.sev2-chart svg').waitFor();
      if (width === 1440 || width === 390) {
        const plot = graph.locator('.sev2-chart svg').first();
        const marks = plot.locator('.sev2-point');
        await marks.first().waitFor();
        assert(await marks.count() > 1);
        assert.equal(await plot.locator('[tabindex="0"]').count(), 1);
        await marks.first().focus();
        await page.keyboard.press('ArrowRight');
        assert(await marks.nth(1).evaluate(p => p === document.activeElement));
        await page.keyboard.press('End');
        assert(await marks.last().evaluate(p => p === document.activeElement));
        await page.keyboard.press('Home');
        assert(await marks.first().evaluate(p => p === document.activeElement));
        await page.keyboard.press('Tab');
        assert(await plot.evaluate(el => !el.contains(document.activeElement)));
        await page.keyboard.press('Shift+Tab');
        assert(await marks.first().evaluate(p => p === document.activeElement));
        await page.keyboard.press('Escape');
        assert(await page.locator('.sev2-tooltip').isHidden());
        await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
      }
      await page.waitForFunction(() => document.querySelectorAll('[data-day-metrics] button').length === 8);
      if (!mobile) await page.waitForFunction(() => document.querySelectorAll('.stats-support-chart svg').length === 2);
      assert.equal(await dashboard.locator('.stats-desktop-daily').count(), 0);
      assert.equal(await graph.locator('[data-activity-view]:visible').count(), 4);
      for (const selector of ['#daily','#hobby-time','#correlations','#personal-records','#milestones','#system']) {
        assert.equal(await dashboard.locator(selector).isVisible(), !mobile, selector + ' at ' + width);
      }
      if (!mobile) {
        assert.equal(await day.locator('[data-stats-day-panel]:visible').count(), 3);
        assert.equal(await dashboard.locator('.lifetime-tiles button:visible').count(), 12);
        assert.equal(await dashboard.locator('.system-desktop-steps li:visible').count(), 4);
        assert.equal(await dashboard.locator('.stats-hero__actions a:visible').count(), 5);
        if (width >= 1440) assert(await dashboard.locator('.stats-compare').evaluate(el => {
          const a = el.querySelector('#hobby-time').getBoundingClientRect();
          const b = el.querySelector('#correlations').getBoundingClientRect();
          return a.top === b.top && a.right <= b.left;
        }), 'desktop pattern charts appear side by side');
      }
      await page.screenshot({ path: out + '/stats-' + width + '.png', fullPage: true });
      await graph.locator('[data-activity-view="changes"]').click();
      assert(await graph.locator('.sev2-periods').isVisible());
      await graph.locator('[data-activity-view="years"]').click();
      assert.equal(await graph.locator('.sev2-year-row').count(), 2);
      await graph.locator('[data-activity-view="weekdays"]').click();
      assert.equal(await graph.locator('.sev2-week button:visible').count(), 7);
      await graph.locator('[data-activity-view="timeline"]').click();
      if (mobile) await dashboard.locator('[data-stats-view="days"]').click();
      await day.locator('[data-day-previous]').click();
      await page.waitForFunction(date => document.querySelector('#day-date').value === date, prior.date);
      await page.waitForFunction(() => document.querySelector('[data-day-explorer]').getAttribute('aria-busy') === 'false');
      assert.equal(await previews.locator('[data-open-month]').getAttribute('href'),
        '/months/?month=' + prior.date.slice(0,7) + '&day=' + prior.date.slice(8));
      assert.equal(await previews.locator('[data-open-year]').getAttribute('href'),
        '/years/?year=' + prior.date.slice(0,4) + '&month=' + prior.date.slice(5,7) + '&day=' + prior.date.slice(8));
      await day.locator('.day-metric-tile').first().click();
      assert(await day.locator('[data-metric-detail]').isVisible());
      if (mobile) {
        await day.locator('[aria-controls="mobile-day-context"]').click();
        assert.equal(await day.locator('[data-stats-day-panel]:visible').count(), 1);
        await dashboard.locator('[data-stats-view="patterns"]').click();
      }
      await dashboard.locator('#hobby-time .stats-support-chart svg').waitFor();
      await dashboard.locator('[data-hobby-mobile-toggle]').first().click();
      if (mobile) await dashboard.locator('.compare-switch [aria-controls="correlations"]').click();
      await dashboard.locator('#correlations .stats-support-chart svg').waitFor();
      await dashboard.locator('[data-swap-axes]').click();
      if (mobile) await dashboard.locator('[data-stats-view="lifetime"]').click();
      assert(await previews.isVisible(), 'Archive remains available in Lifetime');
      await dashboard.locator('[data-lifetime-key="guitar"]').click();
      assert(await dashboard.locator('#lifetime-guitar').isVisible());
      assert(await dashboard.locator('#lifetime-guitar [data-record-day]').isVisible());
      await dashboard.locator('#lifetime-guitar [data-open-metric]').click();
      assert(await graph.locator('[data-sev2-metric="guitar"][aria-pressed="true"]').isVisible());
      await page.evaluate(() => { location.hash = 'patterns'; });
      await graph.locator('.sev2-periods').waitFor();
      assert.equal(await graph.locator('[data-activity-view="changes"]').getAttribute('aria-pressed'), 'true');
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no page-level horizontal overflow');
      console.log('PASS ' + width);
    } catch (error) {
      failures.push(width + ': ' + error.stack);
      await page.screenshot({ path: out + '/failure-' + width + '.png', fullPage: true }).catch(() => {});
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
if (failures.length) throw new Error(failures.join('\n'));
