import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../_worker/index.mjs';
import portfolio from '../ask/portfolio.js';
import answer from '../ask/answers.js';
import ai from '../ask/ai.js';

const origin = new URL(portfolio.links.Portfolio).origin;
const repo = portfolio.github.practice;
const metadata = (name, language) => ({
  owner: { login: 'Harshalhellow' }, name, language, visibility: 'public', private: false, fork: false
});
const file = path => ({ path: 'Data Structures & Algorithms/' + path, type: 'blob' });
const get = (headers = { Origin: origin }) => new Request('https://example.test/api/github', { headers });

test('the deployed Worker has the five-minute schedule, snapshot binding and redirect support', () => {
  const config = JSON.parse(readFileSync(new URL('../_worker/wrangler.jsonc', import.meta.url), 'utf8'));
  assert.deepEqual(config.triggers.crons, ['*/5 * * * *']);
  assert.ok(config.kv_namespaces.some(({ binding, id }) => binding === 'GITHUB_INDEX' && id));
  // Without this flag the configured Workers runtime rejects redirect: 'error'
  // before the first GitHub request, even though Node accepts it.
  assert.ok(config.compatibility_flags.includes('fetch_redirect_error'));
});

test('a background refresh feeds the browser and hosted model and a failed refresh keeps the last good data', async t => {
  const values = new Map();
  const env = {
    GITHUB_INDEX: {
      async get(key, type) { assert.equal(type, 'json'); return JSON.parse(values.get(key) || 'null'); },
      async put(key, value) { values.set(key, value); }
    },
    CHAT_LIMIT: { limit: () => ({ success: true }) },
    AI: { run(_, config) {
      assert.match(config.messages[0].content, /orbit-sim.*Rust/);
      assert.match(config.messages[0].content, /Climbing Stairs/);
      assert.doesNotMatch(config.messages[0].content, /secret-repo/);
      return { response: 'GitHub lists Rust for orbit-sim.' };
    } }
  };
  let truncated = false;
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url);
    if (url.startsWith('https://api.github.com/users/Harshalhellow/repos?')) {
      return Response.json([metadata('orbit-sim', 'Rust'), metadata(repo, 'C++'),
        { ...metadata('secret-repo', 'Java'), private: true }]);
    }
    assert.equal(url, 'https://api.github.com/repos/Harshalhellow/' + repo + '/git/trees/HEAD?recursive=1');
    return Response.json({ truncated, tree: [
      file('lru-cache/submission-0.cpp'), file('lru-cache/submission-5.cpp'),
      file('climbing-stairs/submission-2.py')
    ] });
  });
  assert.equal((await worker.fetch(get(), env)).status, 503);
  await worker.scheduled({ scheduledTime: 1000 }, env);
  const response = await worker.fetch(get(), env);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
  const index = await response.json();
  assert.equal(index.checkedAt, 1000);
  assert.deepEqual(index.repositories.map(r => r.name), [repo, 'orbit-sim']);
  const data = { ...portfolio, github: portfolio.github.fromIndex(index) };
  assert.match(answer(data, 'Tell me about orbit-sim').text, /Rust/);
  assert.match(answer(data, 'How many NeetCode questions?').text, /3 submissions.*2 distinct problems/);
  assert.match(answer(data, 'Explain LRU Cache').text, /2 C\+\+ submissions.*doubly linked list/);
  const added = answer(data, 'Explain Climbing Stairs');
  assert.match(added.text, /1 Python submission/);
  assert.match(added.links['View Python submission'], /climbing-stairs\/submission-2\.py$/);
  assert.match(ai.instructions(data, 'device'), /Climbing Stairs/);
  const chat = await worker.fetch(new Request('https://example.test/api/chat', {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Tell me about orbit-sim' }] })
  }), env);
  assert.equal(chat.status, 200);
  assert.equal(calls.length, 2);
  truncated = true;
  await assert.rejects(worker.scheduled({ scheduledTime: 2000 }, env), /Incomplete/);
  assert.deepEqual(await (await worker.fetch(get(), env)).json(), index);
  assert.deepEqual(JSON.parse(values.get('public-github-v1-failure')), { checkedAt: 2000, reason: 'Error' });
  assert.equal((await worker.fetch(get({ Origin: 'https://example.test' }), env)).status, 403);
  assert.equal((await worker.fetch(new Request(get(), { method: 'POST' }), env)).status, 405);
});

test('new files work without reviewed notes and stale topics cannot use deleted submissions', () => {
  const data = { ...portfolio, github: portfolio.github.fromIndex({
    repositories: [{ name: repo, fork: false, language: 'C++' }],
    practice: repo, branch: 'practice/answers', problems: { 'lru-cache': [12], 'house-robber': [1] }
  }) };
  const replaced = answer(data, 'Explain LRU Cache');
  assert.doesNotMatch(replaced.text, /doubly linked/);
  assert.match(replaced.links['View C++ submission'], /practice\/answers.*submission-12.cpp/);
  assert.doesNotThrow(() => answer(data, 'How many?', 'problem:n-queens'));
  assert.doesNotThrow(() => answer(data, 'Show more examples', 'group:Binary trees'));
  assert.match(answer(data, 'House Robber').text, /1 C\+\+ submission/);
  assert.doesNotMatch(ai.instructions(data, 'hosted'), /N-Queens/);
});

test('the scheduled Worker reads the Actions mirror when GitHub rejects anonymous API access', async t => {
  const saved = new Map();
  const env = { GITHUB_INDEX: { put: (key, value) => saved.set(key, JSON.parse(value)) } };
  let valid = true;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.startsWith('https://api.github.com/')) return new Response(null, { status: 403 });
    assert.equal(url, 'https://raw.githubusercontent.com/Harshalhellow/Harshalhellow.github.io/codex/ask-harshal-data/index.json');
    return Response.json(valid ? { repositories: [], practice: repo, problems: {} } : {});
  });
  await worker.scheduled({ scheduledTime: 1000 }, env);
  const previous = saved.get('public-github-v1');
  assert.equal(previous.source, 'actions');
  valid = false;
  await assert.rejects(worker.scheduled({ scheduledTime: 2000 }, env), /Invalid public index/);
  assert.equal(saved.get('public-github-v1'), previous);
});
