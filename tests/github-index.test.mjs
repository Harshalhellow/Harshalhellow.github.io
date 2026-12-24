import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIndex } from '../scripts/update-github.mjs';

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

test('only C++ submission IDs in the expected folders enter the problem index', async () => {
  const file = (path, type = 'blob') => ({ type, path: 'Data Structures & Algorithms/' + path, sha: 'ignored' });
  const index = await buildIndex(async path => {
    if (path === pages + 1) return [repo(practice)];
    assert.equal(path, treePath);
    return { truncated: false, tree: [
      file('two-sum/submission-11.cpp'), file('two-sum/submission-2.cpp'),
      file('3sum/submission-7.cpp'), file('two-sum/submission-3.py'),
      file('two-sum/submission-4.cpp', 'tree'), file('two-sum/submission-x.cpp'),
      file('two-sum/nested/submission-5.cpp'), file('two-sum/README.md'),
      { type: 'blob', path: 'other/two-sum/submission-6.cpp' }
    ] };
  });
  assert.deepEqual(index.problems, { 'two-sum': [2, 11], '3sum': [7] });
});

test('a truncated tree fails the refresh instead of returning partial counts', async () => {
  await assert.rejects(buildIndex(async path => {
    if (path === pages + 1) return [repo(practice)];
    assert.equal(path, treePath);
    return { truncated: true, tree: [] };
  }), /Incomplete NeetCode tree/);
});
