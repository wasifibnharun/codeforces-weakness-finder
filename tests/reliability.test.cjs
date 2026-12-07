const assert = require('node:assert/strict');
const test = require('node:test');
const { loadApp } = require('./load-app.cjs');

const entries = [
  'cfApiCall', 'getRetryDelay', 'readProblemsetCache', 'getProblemsetProblems',
  'handleAnalyze', 'handleCopyShare', 'renderShareCard', 'analyzeSubmissions'
];
const day = 86_400_000;
const item = { c: 101, i: 'A', n: 'A', r: 1200, t: ['dp'], s: 20 };

function response(result, { status = 200, retryAfter = null, body = { status: 'OK', result } } = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => retryAfter },
    json: async () => body
  };
}

function clock() {
  let now = Date.UTC(2026, 0, 1);
  const delays = [];
  return {
    delays,
    now: () => now,
    Date: class extends Date { static now() { return now; } },
    setTimeout(callback, delay) {
      delays.push(delay);
      if (delay < 15000) {
        now += delay;
        queueMicrotask(callback);
      }
      return 1;
    },
    clearTimeout() {}
  };
}

test('all network requests use direct, credential-free Codeforces access and pace request starts', async () => {
  const time = clock();
  const requests = [];
  const { app } = loadApp(entries, {
    ...time,
    fetch: async (url, options) => {
      requests.push({ url, options, started: time.now() });
      return response([]);
    }
  });
  await app.cfApiCall('user.info?handles=demo', 'Profile');
  await app.cfApiCall('user.status?handle=demo', 'Submissions');
  assert.deepEqual(requests.map(({ url }) => new URL(url).host), ['codeforces.com', 'codeforces.com']);
  assert.equal(requests[1].started - requests[0].started, 2100);
  assert.equal(requests[0].options.credentials, 'omit');
  assert.ok(requests[0].options.signal instanceof AbortSignal);
});

test('HTTP and JSON rate limits are retried at most once with the server delay when exposed', async () => {
  const time = clock();
  const requests = [];
  const { app } = loadApp(entries, {
    ...time,
    fetch: async () => {
      requests.push(time.now());
      return requests.length === 1
        ? response(null, { status: 429, retryAfter: '3' })
        : response(null, { body: { status: 'FAILED', comment: 'Call limit exceeded' } });
    }
  });
  await assert.rejects(app.cfApiCall('user.status?handle=demo', 'Submissions'), /limiting requests/);
  assert.equal(requests.length, 2);
  assert.equal(requests[1] - requests[0], 3000);
});

test('a long Retry-After skips automatic retry and gates an immediate repeat analysis', async () => {
  const time = clock();
  let requests = 0;
  const { app } = loadApp(entries, {
    ...time,
    fetch: async () => {
      requests += 1;
      return response(null, { status: 429, retryAfter: '60' });
    }
  });
  const check = () => app.cfApiCall('user.info?handles=demo', 'Profile');
  await assert.rejects(check(), /limiting requests/);
  await assert.rejects(check(), /limiting requests/);
  assert.equal(requests, 1);
});

test('the request deadline covers both the connection and the response body', async () => {
  for (const receivingBody of [false, true]) {
    let deadline;
    const { app } = loadApp(entries, {
      setTimeout: (callback, delay) => { assert.equal(delay, 15000); deadline = callback; return 1; },
      clearTimeout() {},
      fetch: (url, { signal }) => {
        const wait = () => new Promise((resolve, reject) => {
          if (signal.aborted) reject(signal.reason);
          else signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        });
        return receivingBody ? Promise.resolve({ status: 200, ok: true, json: wait }) : wait();
      }
    });
    const pending = app.cfApiCall('user.info?handles=demo', 'Profile');
    await Promise.resolve();
    deadline();
    await assert.rejects(pending, /took too long/);
  }
});

test('HTTP failures, unreadable payloads and unexpected success shapes give a friendly error', async () => {
  const cases = [
    [response([], { status: 503 }), /HTTP 503/],
    [{ status: 200, ok: true, json: async () => { throw new SyntaxError(); } }, /unreadable/],
    [response(null, { body: { status: 'OK' } }), /unexpected/],
    [response(null, { status: 400, body: { status: 'FAILED', comment: 'User not found' } }), /handle not found/]
  ];
  for (const [res, message] of cases) {
    const { app } = loadApp(entries, { fetch: async () => res });
    await assert.rejects(app.cfApiCall('user.info?handles=missing', 'Profile'), message);
  }
  const { app } = loadApp(entries, { fetch: async () => { throw new TypeError('Network error'); } });
  await assert.rejects(app.cfApiCall('user.info?handles=demo', 'Profile'), /Could not connect/);
});

test('cache validates timestamps and every row, and leaves storage failures recoverable', () => {
  const time = clock();
  let cached;
  const { app } = loadApp(entries, {
    ...time,
    localStorage: { getItem: () => {
      if (cached instanceof Error) throw cached;
      return JSON.stringify(cached);
    } }
  });
  for (const invalid of [
    { items: [item] }, { savedAt: time.now() + 1, items: [item] },
    { savedAt: time.now() - 8 * day, items: [item] },
    { savedAt: time.now(), items: [item, null] },
    { savedAt: time.now(), items: [{ ...item, t: ['dp', 1] }] },
    { savedAt: time.now(), items: [] }, new Error('Storage blocked')
  ]) {
    cached = invalid;
    assert.equal(app.readProblemsetCache(), null);
  }
  cached = { savedAt: time.now() - day, items: [item] };
  assert.equal(app.readProblemsetCache().stale, true);
  cached.savedAt += 1;
  assert.equal(app.readProblemsetCache().stale, false);
});

test('an unavailable catalog can use a validated stale copy', async () => {
  const time = clock();
  const { app } = loadApp(entries, {
    ...time,
    localStorage: { getItem: () => JSON.stringify({ savedAt: time.now() - day, items: [item] }) },
    fetch: async () => response(null, { status: 503 })
  });
  const catalog = await app.getProblemsetProblems();
  assert.equal(catalog.stale, true);
  assert.equal(catalog.items[0].i, 'A');
});

test('catalog errors preserve the profile and analysis, malformed submissions are reported', async () => {
  for (const invalidSubmissions of [false, true]) {
    const time = clock();
    const { app, element } = loadApp(entries, {
      ...time,
      fetch: async (url) => {
        if (url.includes('user.info')) return response([{ handle: 'demo' }]);
        if (url.includes('user.status')) return response(invalidSubmissions ? {} : []);
        return response(null, { status: 503 });
      }
    });
    element('handleInput').value = 'demo';
    await app.handleAnalyze({ preventDefault() {} });
    assert.equal(element('resultsSection').classList.contains('hidden'), invalidSubmissions);
    assert.equal(element('analyzeBtn').disabled, false);
    if (invalidSubmissions) {
      assert.match(element('errorBanner').innerHTML, /unexpected submission data/);
    } else {
      assert.equal(element('profileHandle').textContent, 'demo');
      assert.match(element('recommendationNote').textContent, /catalog is unavailable/);
    }
  }
});

test('clipboard feedback reflects the actual result and removes its temporary field', async () => {
  for (const legacySuccess of [false, true]) {
    let removed = false;
    const { app, element, context } = loadApp(entries, {
      navigator: { clipboard: { writeText: async () => { throw new Error('Denied'); } } }
    });
    Object.assign(context.document, {
      body: { appendChild() {} },
      createElement: () => ({ style: {}, select() {}, remove() { removed = true; } }),
      execCommand: () => legacySuccess
    });
    app.renderShareCard({}, app.analyzeSubmissions([]));
    await app.handleCopyShare();
    assert.equal(element('copyBtn').textContent, legacySuccess ? 'Copied!' : 'Copy text');
    assert.match(element('copyStatus').textContent, legacySuccess ? /Summary copied/ : /Could not copy/);
    assert.equal(removed, true);
  }
});
