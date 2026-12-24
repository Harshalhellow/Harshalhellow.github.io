const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { Script } = require('node:vm');

const script = new Script(readFileSync(require.resolve('../battle/showdown'), 'utf8'));
const html = readFileSync(require.resolve('../battle.html'), 'utf8');
const challenge = 'https://play.pokemonshowdown.com/challenge-randsearchr9';
const flush = () => new Promise(resolve => setImmediate(resolve));

function openPage(base = 'https://bot.test/') {
  const requests = [];
  const timers = new Map();
  const nodes = {};
  let now = 0;
  const root = {
    dataset: { botBase: base },
    querySelector: selector => nodes[selector] ??= {
      hidden: true, dataset: {}, textContent: '',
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
    window: { addEventListener(name, fn) { this[name] = fn; } },
    setTimeout(fn, ms) { timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    async fetch(url, options) {
      requests.push({ url, ...options });
      if (page.reply instanceof Error) throw page.reply;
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
  app.reply = 'ready';
  app.play.click();
  await flush();
  assert.equal(app.requests[0].url, origin + '/status');
  assert.equal(app.frame.src, challenge);
});

test('the Showdown frame is opt-in and the manual link works without a bot host', () => {
  assert.doesNotMatch(html.match(/<iframe[^>]+>/)[0], /\bsrc=/);
  assert.ok(html.includes('href="' + challenge + '" target="_blank"'));
  const app = openPage('');
  app.link.click();
  assert.equal(app.frame.src, undefined);
  app.play.click();
  assert.equal(app.frame.src, challenge);
  assert.equal(app.status.textContent, 'Availability unknown');
  assert.equal(app.requests.length, 0);
  app.stop.click();
  assert.equal(app.frame.src, undefined);
  assert.equal(app.document.activeElement, app.play);
});

test('cold starts and occupied games wait for ready, then keep the same frame through a battle', async () => {
  const app = openPage();
  assert.equal(app.requests.length, 0);
  app.reply = new Error('cold start');
  app.play.click();
  await flush();
  assert.equal(app.requests[0].url, 'https://bot.test/status');
  assert.equal(app.requests[0].credentials, 'omit');
  await app.tick('starting', 80000);
  await app.tick('busy');
  assert.equal(app.status.dataset.state, 'busy');
  assert.equal(app.frame.src, undefined);
  await app.tick('ready');
  assert.equal(app.frame.src, challenge);
  app.frame.src = 'match in progress';
  for (let i = 0; i < 9; i++) await app.tick('busy');
  await app.tick('ready');
  assert.equal(app.frame.src, 'match in progress');
  await app.tick('ready', 300000);
  assert.equal(app.timers.size, 0);
  app.window.pagehide();
  assert.equal(app.frame.src, undefined);
});

test('cancelling an in-flight check prevents a late response opening Showdown', async () => {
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

test('offline timeout allows retry and a new-tab request wakes the bot without embedding', async () => {
  const app = openPage();
  app.reply = 'offline';
  app.play.click();
  await flush();
  await app.tick('offline', 120000);
  assert.equal(app.status.dataset.state, 'error');
  assert.equal(app.timers.size, 0);
  assert.equal(app.play.hidden, false);
  app.reply = 'ready';
  app.link.click();
  await flush();
  assert.equal(app.status.dataset.state, 'ready');
  assert.equal(app.frame.src, undefined);
  app.stop.click();
  assert.equal(app.timers.size, 0);
});
