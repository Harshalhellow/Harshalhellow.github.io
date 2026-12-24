import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIndex } from '../scripts/update-github.mjs';
import languages from '../ask/submission-languages.js';

const practice = 'neetcode-submissions-lze8wxlb';
const pages = 'users/Harshalhellow/repos?type=owner&per_page=100&page=';
const treePath = `repos/Harshalhellow/${practice}/git/trees/HEAD?recursive=1`;
const repo = (name, extra = {}) => ({
  name, owner: { login: 'Harshalhellow' }, private: false, visibility: 'public',
  language: 'C++', fork: false, description: 'Untrusted description', ...extra
});

test('pagination uses the full page size before filtering to public repositories owned by Harshal', async () => {
  const first = Array.from({ length: 97 }, (_, i) => repo('private-' + i, { private: true }));
  first.push(repo('other', { owner: { login: 'someone-else' } }),
    repo('internal', { visibility: 'internal' }), repo('sample', { fork: true }));
  const index = await buildIndex(async path => {
    if (path === pages + 1) return first;
    if (path === pages + 2) return [repo('original')];
    assert.fail('Unexpected request ' + path);
  });
  assert.deepEqual(index, {
    repositories: [
      { name: 'original', language: 'C++', fork: false },
      { name: 'sample', language: 'C++', fork: true }
    ],
    practice, problems: {}
  });
});

test('a missing, private or forked practice repository skips the tree request', async () => {
  for (const rows of [[], [repo(practice, { private: true })], [repo(practice, { fork: true })]]) {
    const index = await buildIndex(async path => {
      assert.equal(path, pages + 1);
      return rows;
    });
    assert.deepEqual(index.problems, {});
  }
});

test('only recognised submission files in the expected folders enter the problem index', async () => {
  const file = (path, type = 'blob') => ({ type, path: 'Data Structures & Algorithms/' + path, sha: 'ignored' });
  const index = await buildIndex(async path => {
    if (path === pages + 1) return [repo(practice)];
    assert.equal(path, treePath);
    return { truncated: false, tree: [
      file('two-sum/submission-11.cpp'), file('two-sum/submission-2.cpp'),
      file('3sum/submission-7.cpp'), file('two-sum/submission-3.py'),
      file('two-sum/submission-10.ts'), file('two-sum/submission-1.js'),
      file('constructor/submission-1.cpp'), file('constructor/submission-3.java'),
      file('binary-tree/submission-2.rs'), file('two-sum/submission-3.constructor'),
      file('two-sum/submission-5.json'), file('two-sum/submission-5.cpp.bak'),
      { ...file('two-sum/submission-5.cpp'), mode: '120000' },
      file('two-sum/submission-4.cpp', 'tree'), file('two-sum/submission-x.cpp'),
      file('two-sum/nested/submission-5.cpp'), file('two-sum/README.md'),
      { type: 'blob', path: 'other/two-sum/submission-6.cpp' }
    ] };
  });
  assert.deepEqual(index.problems, { 'two-sum': [2, 11], '3sum': [7], constructor: [1] });
  assert.deepEqual(index.otherSubmissions, {
    'two-sum': ['submission-1.js', 'submission-3.py', 'submission-10.ts'],
    constructor: ['submission-3.java'], 'binary-tree': ['submission-2.rs']
  });
  assert.equal(languages.py, 'Python');
  assert.equal(languages.cpp, 'C++');
});

test('new repository tags and a non-main default branch are kept without arbitrary descriptions', async () => {
  const index = await buildIndex(async path => {
    if (path === pages + 1) return [
      repo(practice, { default_branch: 'work/practice' }),
      repo('demo', { topics: ['web', 'cpp', 'web', 'invalid text', 'a'.repeat(51), '<script>', null] })
    ];
    assert.equal(path, treePath);
    return { truncated: false, tree: [] };
  });
  assert.equal(index.branch, 'work/practice');
  assert.deepEqual(index.repositories[0], { name: 'demo', language: 'C++', fork: false, topics: ['cpp', 'web'] });
  assert.equal(index.otherSubmissions, undefined);
});

test('malformed pages and trees fail the refresh instead of silently discarding data', async () => {
  for (const rows of [null, {}, [null], [repo('missing', { fork: null })], [repo('dup'), repo('dup')]]) {
    await assert.rejects(buildIndex(async () => rows), /GitHub repository/);
  }
  for (const invalid of [null, { tree: [] }, { truncated: false }, { truncated: false, tree: [{}] }]) {
    await assert.rejects(buildIndex(async path => path === pages + 1 ? [repo(practice)] : invalid), /NeetCode tree/);
  }
});

test('public reads enforce timeouts and reject partial, redirected and rate-limited responses', async t => {
  let status = 206;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://api.github.com/' + pages + 1);
    assert.equal(init.redirect, 'error');
    assert.ok(init.signal instanceof AbortSignal);
    assert.equal(new Headers(init.headers).has('Authorization'), false);
    return Response.json([], { status });
  });
  for (status of [206, 302, 403, 429]) await assert.rejects(buildIndex(), /GitHub returned/);
});

test('a truncated tree fails the refresh instead of returning partial counts', async () => {
  await assert.rejects(buildIndex(async path => {
    if (path === pages + 1) return [repo(practice)];
    assert.equal(path, treePath);
    return { truncated: true, tree: [] };
  }), /Incomplete NeetCode tree/);
});
