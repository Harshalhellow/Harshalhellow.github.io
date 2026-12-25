const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { Script } = require('node:vm');

const script = new Script(readFileSync(require.resolve('../battle/showdown'), 'utf8'));
const html = readFileSync(require.resolve('../battle.html'), 'utf8');
const challenge = 'https://play.pokemonshowdown.com/challenge-randsearchr9';
const flush = () => new Promise(resolve => setImmediate(resolve));

function openPage(base = 'https://bot.test/', hostname = 'harshalhellow.github.io') {
  const requests = [];
  const timers = new Map();
  const nodes = {};
  let now = 0;
  const root = {
    dataset: { botBase: base },
    querySelector: selector => nodes[selector] ??= {
      hidden: true, dataset: {}, textContent: '',
      scrollIntoView(options) { this.scrolled = options.block; },
      addEventListener(name, fn) { this[name] = fn; },
      removeAttribute(name) { delete this[name]; },
      focus() { document.activeElement = this; }
    }
  };
  const document = { getElementById: () => root };
  const link = root.querySelector('#challenge-link');
  link.href = challenge;
  const status = root.querySelector('#bot-status');
  status.textContent = 'Availability unknown';
  const page = {
    document, AbortController, Date: { now: () => now },
    window: { location: { hostname }, addEventListener(name, fn) { this[name] = fn; } },
    setTimeout(fn, ms) { timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    async fetch(url, options) {
      requests.push({ url, ...options });
      if (page.reply instanceof Error) throw page.reply;
      if (page.reply === 'timeout') {
        return new Promise((_, reject) => options.signal.addEventListener('abort', () => reject(options.signal.reason)));
      }
      if (page.reply === 503) return { ok: false };
      const status = await page.reply;
      return { ok: true, json: () => ({ status }) };
    }
  };
  script.runInNewContext(page);
  return Object.assign(page, {
    play: nodes['#play-here'], stop: nodes['#end-session'], frame: nodes['#showdown-client'],
    link, status, requests, timers,
    async tick(reply, elapsed) {
      assert.equal(timers.size, 1);
      const [[fn, ms]] = timers;
      timers.delete(fn);
      now += elapsed ?? ms;
      page.reply = reply;
      fn();
      await flush();
    }
  });
}

test('the portfolio connects to the deployed bot only after a visitor clicks', async () => {
  const origin = html.match(/data-bot-base="([^"]+)"/)[1];
  assert.equal(origin, 'https://randsearchr9.onrender.com');
  const app = openPage(origin);
  assert.equal(app.requests.length, 0);
  assert.equal(app.frame.src, undefined);
  app.reply = 'ready';
  app.play.click();
  assert.equal(app.frame.src, challenge);
  assert.equal(app.frame.hidden, false);
  assert.equal(app.frame.scrolled, 'nearest');
  assert.equal(app.stop.textContent, 'Close game');
  await flush();
  assert.equal(app.requests[0].url, origin + '/status');
  assert.equal(app.status.dataset.state, 'ready');
});

test('the frame and new-tab link work without checks in a local preview or with no bot host', () => {
  assert.doesNotMatch(html.match(/<iframe[^>]+>/)[0], /\bsrc=/);
  assert.ok(html.includes('href="' + challenge + '" target="_blank"'));
  for (const app of [openPage(''), openPage(undefined, '127.0.0.1'), openPage(undefined, 'localhost')]) {
    app.link.click();
    assert.equal(app.frame.src, undefined);
    app.play.click();
    assert.equal(app.frame.src, challenge);
    assert.match(app.status.textContent, /unavailable/);
    assert.equal(app.requests.length, 0);
    app.stop.click();
    assert.equal(app.frame.src, undefined);
    assert.equal(app.document.activeElement, app.play);
  }
});

test('network errors, cold starts, busy games and readiness changes leave the client running', async () => {
  const app = openPage();
  assert.equal(app.requests.length, 0);
  app.reply = new Error('cold start');
  app.play.click();
  assert.equal(app.frame.src, challenge);
  app.frame.src = 'match in progress';
  await flush();
  assert.equal(app.status.dataset.state, 'error');
  assert.equal(app.requests[0].url, 'https://bot.test/status');
  assert.equal(app.requests[0].credentials, 'omit');
  await app.tick('starting', 80000);
  assert.equal(app.status.dataset.state, 'starting');
  await app.tick('busy');
  assert.equal(app.status.dataset.state, 'busy');
  await app.tick('ready');
  assert.equal(app.frame.src, 'match in progress');
  assert.equal(app.status.dataset.state, 'ready');
  for (let i = 0; i < 9; i++) await app.tick('busy');
  await app.tick('ready');
  assert.equal(app.frame.src, 'match in progress');
  await app.tick('ready', 300000);
  assert.equal(app.timers.size, 0);
  app.window.pagehide();
  assert.equal(app.frame.src, undefined);
});

test('closing the client aborts a pending check and ignores a late response', async () => {
  const app = openPage();
  let respond;
  app.reply = new Promise(resolve => { respond = resolve; });
  app.play.click();
  app.stop.click();
  assert.ok(app.requests[0].signal.aborted);
  respond('ready');
  await flush();
  assert.equal(app.frame.src, undefined);
  assert.equal(app.timers.size, 0);
});

test('an unresponsive status host and HTTP errors never block the official client', async () => {
  const app = openPage();
  app.reply = 'timeout';
  app.play.click();
  assert.equal(app.frame.src, challenge);
  await app.tick();
  assert.ok(app.requests[0].signal.aborted);
  assert.match(app.status.textContent, /verify/);
  await app.tick(503, 120000);
  assert.equal(app.timers.size, 0);
  assert.equal(app.status.dataset.state, 'error');
  assert.doesNotMatch(app.status.textContent, /offline/);
  assert.equal(app.frame.src, challenge);
  assert.equal(app.stop.hidden, false);
});

test('offline timeout leaves the game open and a new-tab request checks again without embedding', async () => {
  const app = openPage();
  app.reply = 'offline';
  app.play.click();
  await flush();
  await app.tick('offline', 120000);
  assert.equal(app.status.dataset.state, 'error');
  assert.match(app.status.textContent, /offline/);
  assert.equal(app.timers.size, 0);
  assert.equal(app.frame.src, challenge);
  app.stop.click();
  assert.equal(app.play.hidden, false);
  app.reply = 'ready';
  app.link.click();
  await flush();
  assert.equal(app.status.dataset.state, 'ready');
  assert.equal(app.frame.src, undefined);
  assert.equal(app.stop.textContent, 'Stop checking');
  app.stop.click();
  assert.equal(app.timers.size, 0);
});
