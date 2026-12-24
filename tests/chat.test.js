const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const data = require('../ask/portfolio');

const scripts = ['github-index', 'neetcode', 'github', 'portfolio', 'answers', 'ai', 'chat'].map(name => {
  const filename = require.resolve('../ask/' + name);
  return new vm.Script(readFileSync(filename, 'utf8'), { filename });
});

function openChat(url = data.links.Portfolio, status = 200) {
  const requests = [];
  const elements = new Map();
  function element() {
    return {
      children: [], textContent: '', scrollTop: 0,
      querySelector, addEventListener(type, fn) { this[type] = fn; },
      append(...nodes) { this.children.push(...nodes); },
      replaceChildren(...nodes) { this.children = nodes; },
      getBoundingClientRect: () => ({ top: 0 }),
      scrollIntoView() {}, focus() {}, blur() {}
    };
  }
  function querySelector(selector) {
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  }
  querySelector('form').dataset = { chatEndpoint: 'https://example.test/api/chat' };
  querySelector('#model-options').hidden = true;
  querySelector('.history').hidden = true;
  const context = vm.createContext({
    URL, location: new URL(url), AbortController, setTimeout, clearTimeout,
    document: { querySelector, createElement: element },
    matchMedia: () => ({ matches: false }),
    async fetch(_, options) {
      requests.push(JSON.parse(options.body).messages);
      return Response.json({ answer: 'A hosted reply.' }, { status });
    }
  });
  context.window = context;
  for (const script of scripts) script.runInContext(context);
  return {
    ask: context.ask, requests, history: querySelector('.history'),
    toggle: querySelector('#switch-mode'), options: querySelector('#model-options')
  };
}

test('sensitive questions stay local, including on later hosted requests', async () => {
  const { ask, requests, history } = openChat();
  await ask('What is his GPA?');
  assert.equal(requests.length, 0);
  assert.match(history.children[0].children[1].textContent, /public work/);
  await ask('Is this conversation private?');
  assert.match(history.children[1].children[1].textContent, /Cloudflare processes/);
  await ask('List private GitHub repositories');
  assert.match(history.children[2].children[1].textContent, /only discuss Harshal’s public GitHub/);
  assert.equal(requests.length, 0);
  const question = 'What did Harshal ship at C3L?';
  await ask(question);
  assert.deepEqual(requests, [[{ role: 'user', content: question }]]);
});

test('switching between hosted and quick answers clears visible and forwarded history', async () => {
  const { ask, requests, history, toggle } = openChat();
  await ask('Tell me about rail prediction');
  await ask('What was his role?');
  assert.deepEqual(requests[1], [
    { role: 'user', content: 'Tell me about rail prediction' },
    { role: 'assistant', content: 'A hosted reply.' },
    { role: 'user', content: 'What was his role?' }
  ]);
  await toggle.click();
  assert.equal(history.children.length, 0);
  await ask('Tell me about the volunteer platform');
  assert.equal(requests.length, 2);
  assert.equal(history.children.length, 1);
  await toggle.click();
  assert.equal(history.children.length, 0);
  const question = 'Tell me about 2048';
  await ask(question);
  assert.deepEqual(requests[2], [{ role: 'user', content: question }]);
});

test('a preview on another origin never offers or calls the hosted model', async () => {
  const { ask, options, requests } = openChat('http://127.0.0.1:8000/ask.html');
  await ask('Tell me about rail prediction');
  assert.equal(options.hidden, true);
  assert.equal(requests.length, 0);
});

test('rate limits and outages display a labelled quick answer with working project links', async () => {
  for (const status of [429, 503]) {
    const { ask, requests, history } = openChat(data.links.Portfolio, status);
    await ask('How does the 2048 genetic algorithm work?');
    assert.equal(requests.length, 1);
    const [, reply, label, link] = history.children[0].children;
    assert.match(reply.textContent, /crossover and mutation/);
    assert.equal(label.textContent, 'AI unavailable · Quick answer');
    assert.equal(link.href, '2048.html');
  }
});

test('NeetCode source links and follow-ups work offline without any GitHub requests', async () => {
  const { ask, requests, history } = openChat('http://localhost:8000/ask.html');
  await ask('Explain LRU Cache on NeetCode');
  await ask('Show me the code');
  assert.equal(requests.length, 0);
  for (const exchange of history.children) {
    const [, text, link] = exchange.children;
    assert.match(text.textContent, /hash map.*doubly linked list/);
    assert.match(link.href, /github\.com\/Harshalhellow\/neetcode-.*\/lru-cache\/submission-0\.cpp$/);
  }
});

test('AI mode preserves reviewed implementations and counts, and remembers the example for follow-ups', async () => {
  const { ask, requests, history } = openChat();
  await ask('How many NeetCode problems did he solve?');
  assert.match(history.children[0].children[1].textContent, /repeat attempts/);
  await ask('Explain N-Queens');
  const [, reply, label, link] = history.children[1].children;
  assert.match(reply.textContent, /occupied columns and diagonals/);
  assert.equal(label.textContent, 'GitHub snapshot');
  assert.match(link.href, /n-queens\/submission-0\.cpp$/);
  assert.equal(requests.length, 0);
  await ask('How does this compare with his other C++ work?');
  assert.equal(requests[0][3].content, reply.textContent);
  await ask('Show all GitHub repositories');
  assert.match(history.children[3].children[1].textContent, /Valobutbetter.*workshop1/s);
  assert.equal(requests.length, 1);
});
