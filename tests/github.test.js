const test = require('node:test');
const assert = require('node:assert/strict');
const answer = require('../ask/answers');
const data = require('../ask/portfolio');
const { repositories, problems, practice } = require('../ask/github-index');
const notes = require('../ask/neetcode');
const ai = require('../ask/ai');

const ask = (q, previous) => answer(data, q, previous);
const root = data.links.GitHub + '/';
const repo = root + practice;

test('every public repository is listed, linked by name and available to both models', () => {
  const list = ask('List all GitHub repositories');
  const facts = data.github.facts(data.projects, []);
  assert.equal(facts.repositoryCount, repositories.length);
  for (const { name } of repositories) {
    assert.ok(list.text.includes(name), name);
    assert.ok(Object.hasOwn(facts.publicRepositories, name), name);
    const reply = ask('Tell me about the repository ' + name);
    assert.ok(Object.values(reply.links).some(link => link.startsWith(root + name)), name);
  }
  assert.match(ask('Rohan-Soni').text, /fork/);
  assert.match(ask('calander-application').text, /README/);
  assert.match(ask('website repository').text, /empty/);
  assert.match(ask('What is the GitHub repo for this website?').text, /Ask Harshal/);
  assert.match(ask('How much Unreal experience?').links['Unreal project'], /Valobutbetter\/tree\/master$/);
  assert.match(ask('Has he used inheritance?').links['Inheritance in Ship.h'], /workshop12\/Ship.h$/);
});

test('skill and language questions include code beyond the featured projects', () => {
  assert.match(ask('What are his skills?').text, /data structures and algorithms.*NeetCode/s);
  assert.match(ask('What skills does Harshal’s GitHub show?').text, /workshop1.*NeetCode.*Python.*JavaScript/s);
  assert.match(ask('C++ projects').text, /Farming simulator.*2048.*C\+\+ workshops.*NeetCode/s);
  const cpp = ask('Which GitHub repositories use C++?');
  assert.match(cpp.text, /NeetCode.*Unreal.*workshop1/s);
  assert.doesNotMatch(cpp.text, /Robot battle simulator|fork|empty/);
  const python = ask('Show Python projects on GitHub');
  assert.match(python.text, /Robot battle simulator.*SadTalker/s);
  assert.doesNotMatch(python.text, /C\+\+|C3L/);
});

test('counts describe different problems and attempts without implying acceptance or a LeetCode profile', () => {
  const total = Object.values(problems).flat().length;
  const response = ask('How many NeetCode problems has he solved?');
  assert.ok(response.text.includes(total + ' C++ submissions across ' + Object.keys(problems).length + ' distinct problems'));
  assert.match(response.text, /repeat attempts/);
  assert.equal(response.links.NeetCode, repo);
  assert.match(ask('Has he done LeetCode?').text, /can’t verify a separate LeetCode/);
  assert.match(ask('How many did he pass?', response.topic).text, /repeat attempts/);
  assert.match(ask('Explain Two Sum II').text, /two pointers/);
  assert.match(ask('Explain Two Sum').text, /hash map/);
  assert.match(ask('Does he know about binary search trees?').text, /binary trees/);
  assert.match(ask('Does he know heaps?').text, /max-heap.*min-heap/);
});

test('each problem resolves to its own indexed C++ submission and reviewed technique', () => {
  const reviewed = Object.assign({}, ...Object.values(notes));
  for (const [key, ids] of Object.entries(problems)) {
    const question = 'How did Harshal approach ' + key.replaceAll('-', ' ') + ' on NeetCode?';
    const reply = ask(question);
    assert.equal(reply.topic, 'problem:' + key, question);
    const [id, approach] = reviewed[key] || [ids.at(-1)];
    assert.ok(ids.includes(id), key);
    assert.equal(reply.links['View C++ submission'],
      repo + '/blob/main/Data%20Structures%20%26%20Algorithms/' + key + '/submission-' + id + '.cpp');
    if (approach) {
      assert.ok(reply.text.includes(approach), key);
      assert.ok(ai.instructions(data, 'device', [{ role: 'user', content: question }]).includes(approach), key);
    }
  }
  assert.equal(ask('What is his phone number?').localOnly, true);
  assert.equal(ask('Give me his phone after Combinations of a Phone Number').localOnly, true);
});

test('practice follow-ups keep the matched code and allow a new subject', () => {
  const first = ask('Does Harshal know linked lists?');
  assert.match(first.text, /LRU Cache/);
  const second = ask(first.prompts[0], first.topic);
  assert.match(second.text, /hash map.*doubly linked list/);
  assert.deepEqual(ask('Show me the code', second.topic).links, second.links);
  assert.equal(ask('What did he do at C3L?', second.topic).topic, 'chatmate');
  assert.equal(ask('Show all GitHub repositories', second.topic).topic, 'github');
  assert.match(ask('What other problems did he solve?', second.topic).text, /linked lists/);
});
