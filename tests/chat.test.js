const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const data = require('../ask/portfolio');

const scripts = ['github-index', 'submission-languages', 'github-source', 'neetcode', 'github', 'portfolio', 'answers', 'ai', 'chat'].map(name => {
  const filename = require.resolve('../ask/' + name);
  return new vm.Script(readFileSync(filename, 'utf8'), { filename });
});

function openChat(url = data.links.Portfolio, status = 200, snapshot = () => new Response(null, { status: 503 }), githubEndpoint = '/api/github') {
  const requests = [];
  let now = Date.now();
  let refresh;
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
  querySelector('form').dataset = { chatEndpoint: 'https://example.test/api/chat', githubEndpoint };
  querySelector('#model-options').hidden = true;
  querySelector('.history').hidden = true;
  const context = vm.createContext({
    URL, location: new URL(url), AbortController, setTimeout, clearTimeout,
    Date: class extends Date { static now() { return now; } },
    setInterval(fn, delay) { refresh = () => { now += delay; fn(); }; },
    document: { querySelector, createElement: element, addEventListener() {} },
    matchMedia: () => ({ matches: false }),
    async fetch(_, options) {
      if (options.method === 'GET') return snapshot(_, options);
      requests.push(JSON.parse(options.body).messages);
      return Response.json({ answer: 'A hosted reply.' }, { status });
    }
  });
  context.window = context;
  for (const script of scripts) script.runInContext(context);
  return {
    ask: context.ask, requests, history: querySelector('.history'),
    githubStatus: querySelector('#github-status'),
    advanceInterval: refresh,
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

test('published figures, thesis and demo links stay current between Worker and Pages deployments', async () => {
  const { ask, requests, history } = openChat();
  await ask('What can I play?');
  await ask('How do I challenge RandSearchr9?');
  await ask('Can I read the Honours thesis?');
  await ask('How do I RSVP on Good Hands?');
  await ask('What did the final 2048 bot reach on the 32 unseen games of seed 42?');
  await ask('What was the average score?');
  assert.equal(requests.length, 0);
  const [demos, battle, paper, volunteer, results, followup] = history.children;
  assert.equal(demos.children[3].href, 'battle.html');
  assert.match(battle.children[1].textContent, /Play here.*Gen 9.*RandSearchr9/);
  assert.equal(battle.children[3].href, 'battle.html');
  assert.ok(paper.children.some(link => link.href === 'thesis.pdf'));
  assert.equal(volunteer.children[3].href, 'volunteer.html');
  const facts = data.projects.find(p => p.id === '2048').results;
  for (const reply of [results, followup]) {
    assert.equal(reply.children[1].textContent, facts);
    assert.equal(reply.children[2].textContent, 'Portfolio facts');
  }
  await ask('How does the genetic algorithm work?');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].at(-2).content, facts);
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

test('a fresh index arrives before the first answer and never receives visitor messages', async () => {
  const index = {
    practice: data.github.practice, checkedAt: Date.now(), problems: { 'house-robber': [2] },
    repositories: [{ name: data.github.practice, language: 'C++' }, { name: 'orbit-sim', language: 'Rust' }]
  };
  const reads = [];
  const { ask, requests, history, toggle } = openChat(data.links.Portfolio, 200, (url, options) => {
    reads.push([url.href, options.method, options.body, options.credentials, options.referrerPolicy]);
    return Response.json(index);
  });
  await ask('Explain House Robber');
  assert.match(history.children[0].children[1].textContent, /1 C\+\+ submission for House Robber/);
  await toggle.click();
  await ask('What has he used Rust for?');
  assert.match(history.children[0].children[1].textContent, /orbit-sim.*Rust/);
  assert.deepEqual(reads, [['https://example.test/api/github', 'GET', undefined, 'omit', 'no-referrer']]);
  assert.deepEqual(requests, []);
});

test('an unavailable Worker falls back to public GitHub metadata and protects fresh facts from stale AI replies', async () => {
  const urls = [];
  const { ask, requests, history, githubStatus } = openChat(data.links.Portfolio, 200, (url, options) => {
    urls.push(String(url));
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'no-referrer');
    assert.equal(options.body, undefined);
    if (urls.length === 1) return new Response(null, { status: 503 });
    return Response.json(['planet-renderer', data.github.practice].map(name => ({
      owner: { login: 'Harshalhellow' }, name, fork: name === data.github.practice,
      private: false, visibility: 'public', language: 'Rust', topics: ['graphics']
    })));
  });
  await ask('Tell me about planet-renderer');
  assert.match(history.children[0].children[1].textContent, /Rust.*graphics/);
  assert.match(githubStatus.textContent, /2 public repositories/);
  assert.deepEqual(urls, ['https://example.test/api/github', 'https://api.github.com/users/Harshalhellow/repos?type=owner&per_page=100&page=1']);
  assert.equal(requests.length, 0);
});

test('an open chat picks up new repositories, problem attempts and removals and survives a rate limit', async () => {
  let version = 0;
  const { ask, requests, history, advanceInterval, githubStatus } = openChat(data.links.Portfolio, 200, url => {
    if (version === 2) return new Response(null, { status: 429 });
    if (url.includes('/users/')) {
      return Response.json([data.github.practice, version ? 'orbit-sim' : 'old-project'].map(name => ({
        owner: { login: 'Harshalhellow' }, name, fork: false,
        private: false, visibility: 'public', language: name === data.github.practice ? 'C++' : 'Rust'
      })));
    }
    const files = ['two-integer-sum/submission-3.cpp'];
    if (version) files.push('two-integer-sum/submission-6.cpp', 'house-robber/submission-0.py');
    return Response.json({ truncated: false, tree: files.map(path => ({
      path: 'Data Structures & Algorithms/' + path, type: 'blob'
    })) });
  }, '');
  await ask('How many NeetCode problems?');
  assert.match(history.children[0].children[1].textContent, /1 C\+\+ submission across 1 distinct problem/);
  version++;
  advanceInterval();
  await ask('List all repositories');
  assert.match(history.children[1].children[1].textContent, /orbit-sim/);
  assert.doesNotMatch(history.children[1].children[1].textContent, /old-project/);
  await ask('How many NeetCode submissions?');
  assert.match(history.children[2].children[1].textContent, /3 submissions.*2 distinct problems/);
  assert.match(githubStatus.textContent, /2 NeetCode problems/);
  version++;
  advanceInterval();
  await ask('Explain House Robber');
  assert.match(history.children[3].children[1].textContent, /Python submission/);
  assert.equal(requests.length, 0);
});
