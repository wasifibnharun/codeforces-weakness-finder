const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');

const url = 'http://localhost:4173/';
const tags = ['binary search', 'constructive algorithms', 'data structures', 'implementation'];
const history = ['A', 'B', 'C', 'D', 'E'].flatMap((index, i) => [
  { id: 10 + i, verdict: 'OK', problem: { contestId: 101, index, rating: 1200, tags } },
  { id: 5 + i, verdict: 'WRONG_ANSWER', problem: { contestId: 101, index, rating: 1200, tags } }
]);
history.push({ id: 20, verdict: 'TESTING', problem: { contestId: 101, index: 'F', rating: 1300, tags } });
const problems = [1500, 1600, 1700].map((rating, i) => ({
  contestId: 102, index: String(i + 1), name: 'Example problem ' + (i + 1), rating, tags
}));
const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');

async function exercise(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    permissions: ['clipboard-read', 'clipboard-write']
  });
  try {
    const page = await context.newPage();
    const pageErrors = [];
    const unexpected = [];
    let catalogRequests = 0;
    let catalogUnavailable = false;
    page.on('pageerror', (error) => pageErrors.push(error.message));

    // Serve the app unchanged and control all external I/O used in this smoke test.
    await page.route('**/*', async (route) => {
      const request = new URL(route.request().url());
      if (request.href === url) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
      if (request.hostname === 'codeforces.com' && request.pathname.startsWith('/api/')) {
        const endpoint = request.pathname.split('/').pop();
        const handle = request.searchParams.get('handles') || request.searchParams.get('handle');
        let result;
        let failure;
        let status = 200;
        if (endpoint === 'user.info') {
          if (handle === 'missing') {
            status = 400;
            failure = 'User not found';
          } else {
            result = [{ handle, ...(handle === 'empty' ? {} : { rating: 1300, maxRating: 1399 }) }];
          }
        }
        if (endpoint === 'user.status') result = handle === 'empty' ? [] : history;
        if (endpoint === 'problemset.problems') {
          catalogRequests += 1;
          if (catalogUnavailable) {
            status = 503;
            failure = 'Service unavailable';
          } else {
            result = { problems, problemStatistics: problems.map((p) => ({ ...p, solvedCount: 42 })) };
          }
        }
        return route.fulfill({
          status,
          headers: { 'access-control-allow-origin': '*' },
          json: failure ? { status: 'FAILED', comment: failure } : { status: 'OK', result }
        });
      }
      if (!['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'localhost'].includes(request.hostname)) {
        unexpected.push(request.href);
      }
      return route.abort();
    });

    await page.goto(url);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'handleInput');
    await page.keyboard.press('Enter');
    assert.match(await page.locator('#errorBanner').innerText(), /enter a Codeforces handle/i);

    async function analyze(handle) {
      await page.locator('#handleInput').fill(handle);
      await page.locator('#handleInput').press('Enter');
      await page.waitForFunction(() => !document.getElementById('analyzeBtn').disabled);
    }

    await analyze('rated');
    assert.equal(await page.locator('#resultsSection').isVisible(), true);
    assert.equal(await page.locator('#statSolved').innerText(), '5');
    assert.match(await page.locator('#profileRetries').innerText(), /5 solved after a judged failure/);
    assert.match(await page.locator('#weakTagsList').innerText(), /5\/5 eventually solved/);
    assert.match(await page.locator('#radarEmpty').innerText(), /chart is unavailable/);
    assert.match(await page.locator('#radarRows').innerText(), /constructive algorithms/);
    assert.match(await page.locator('#difficultyRows').innerText(), /1200\s+5/);
    assert.match(await page.locator('#targetRangePill').innerText(), /1400–1500/);
    assert.equal(await page.locator('.problem-card').count(), 3);
    assert.equal(await page.getByText('Outside target', { exact: false }).count(), 2);
    await page.locator('#copyBtn').click();
    await page.getByText('Summary copied.', { exact: true }).waitFor();
    assert.equal(await page.locator('#copyStatus').innerText(), 'Summary copied.');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await page.locator('#shareText').innerText());
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PNG' }).click();
    const image = await downloading;
    assert.equal(image.suggestedFilename(), 'weakness-finder-rated.png');
    const png = readFileSync(await image.path());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);

    await page.setViewportSize({ width: 320, height: 850 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);

    await analyze('empty');
    assert.match(await page.locator('#targetRangePill').innerText(), /800–1000/);
    assert.match(await page.locator('#shareText').innerText(), /No practice focus/);
    assert.equal(catalogRequests, 1);
    await analyze('missing');
    assert.match(await page.locator('#errorBanner').innerText(), /handle not found/i);

    await page.evaluate(() => localStorage.clear());
    catalogUnavailable = true;
    await analyze('rated');
    assert.equal(await page.locator('#resultsSection').isVisible(), true);
    assert.equal(await page.locator('#profileHandle').innerText(), 'rated');
    assert.match(await page.locator('#recommendationNote').innerText(), /catalog is unavailable/);
    assert.equal(await page.locator('.problem-card').count(), 0);
    assert.deepEqual(unexpected, []);
    assert.deepEqual(pageErrors, []);
    console.log('Chromium smoke passed: keyboard, data tables, recommendations, clipboard, PNG export, mobile, cache and catalog outage.');
  } finally {
    await context.close();
  }
}

async function main() {
  const executablePath = process.env.WEAKNESS_BROWSER_EXECUTABLE || undefined;
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    await exercise(browser);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
