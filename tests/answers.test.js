const test = require('node:test');
const assert = require('node:assert/strict');
const answer = require('../ask/answers');
const data = require('../ask/portfolio');

function ask(question, previous) {
  return answer(data, question, previous);
}

test('recruiter questions lead to relevant examples and public links', () => {
  const experience = ask('What did Harshal ship at C3L?');
  assert.match(experience.text, /10\+ tickets.*word limits.*filters/);
  assert.equal(experience.links['View experience'], data.links.Portfolio + '#chatmate');
  assert.match(ask('Which projects use machine learning?').text, /Rail Break Prediction.*colon cancer.*SadTalker/s);
  assert.match(ask('What did Harshal build in Python?').text, /Chatmate.*Showdown/s);
  assert.doesNotMatch(ask('What did Harshal build in Python?').text, /Ask Harshal/);
  assert.match(ask('What was his role?').text, /Assistant Researcher and Software Developer/);
  assert.match(ask('What tools did he use?').text, /Python.*Django.*PyTorch/s);
  assert.match(ask('Which roles suit Harshal?').text, /graduate software engineering and applied AI/);
  assert.equal(ask('How do I contact Harshal?').links.LinkedIn, data.links.LinkedIn);
});

test('the public demo describes Cloudflare, quick answers and the separate Python server', () => {
  const demo = ask('How does Ask Harshal work?');
  assert.equal(demo.topic, 'ask');
  assert.match(demo.text, /GPT‑OSS 20B runs on Cloudflare Workers AI/);
  assert.match(demo.text, /prepared portfolio facts.*your browser.*separate Python version.*Responses API/);
  assert.match(demo.links['View demo code'], /github\.com\/Harshalhellow\/Harshalhellow\.github\.io\/tree\/main\/ask$/);
  assert.equal(ask('Is this GPT?').topic, 'ask');
  assert.equal(ask('How does this work?').topic, 'ask');
  assert.equal(ask('Where does Cloudflare fit in?').topic, 'ask');
});

test('training and evaluation questions link to the 2048 example', () => {
  assert.equal(ask('Can I train the bot?').topic, '2048');
  assert.equal(ask('How does the bot work?', '2048').topic, '2048');
  assert.match(ask('What are the 2048 results?').text, /seed 42.*32 unseen games.*10\.6%.*higher or lower/);
});

test('each project supports follow-ups and a topic change', () => {
  for (const p of data.projects) {
    const reply = ask('Tell me about ' + p.title);
    assert.equal(reply.topic, p.id);
    assert.ok(reply.text.includes(p.summary));
    assert.ok(Object.values(reply.links).includes(p.url));
    if (p.code) assert.ok(Object.values(reply.links).includes(p.code));
    const role = ask('What was his role?', reply.topic);
    assert.equal(role.text, p.role);
    const tools = ask('What tools did he use?', role.topic);
    for (const name of p.tech) assert.ok(tools.text.includes(name));
    assert.ok(ask('How does it work?', tools.topic).text.includes(p.details));
    assert.equal(ask('Show other projects', p.id).topic, null);
    assert.equal(ask('Which roles suit Harshal?', p.id).topic, null);
    assert.equal(ask('Where has he worked?', p.id).topic, 'chatmate');
  }
});

test('aliases, skill search, team roles and education stay distinct', () => {
  assert.match(ask('Python projects').text, /Pokémon Showdown/);
  assert.match(ask('What tools did he use on rail?').text, /MLflow/);
  assert.match(ask('Which database does the volunteering site use?').text, /MySQL/);
  assert.match(ask('Which projects use C++?').text, /Farming simulator.*2048 genetic algorithm/s);
  assert.match(ask('How does the genetic algorithm work?').text, /crossover and mutation/);
  assert.match(ask('Where did he study?').text, /University of Adelaide/);
  assert.match(ask('Tell me about his AI research.').text, /CT scans/);
  assert.match(ask('Tell me about teamwork.').text, /nine-person team.*Volunteer platform/s);
  assert.equal(ask('Can I see his résumé?').links['View résumé'], data.links.Résumé);
  assert.equal(ask('How does the pokemon agent score moves?').topic, 'showdown');
});

test('unavailable personal details, unsupported performance figures and unknown topics', () => {
  assert.match(ask('What is his GPA?').text, /public work/);
  assert.match(ask('What is the rail model accuracy?').text, /doesn’t report/);
  assert.match(ask('What is its win rate?', 'showdown').text, /doesn’t report/);
  assert.match(ask('Does Harshal fly helicopters?').text, /couldn’t match/);
});

test('visitors can launch each browser demo from chat and follow up about it', () => {
  const demos = ask('Which projects can I try here?');
  assert.deepEqual(Object.values(demos.links), ['projects.html#rail-demo', 'battle.html', 'volunteer.html', 'games.html#farming', '2048.html', 'games.html#tiles']);
  assert.deepEqual(Object.values(ask('What can I play?').links), ['battle.html', 'games.html#farming', '2048.html', 'games.html#tiles']);
  for (const { id, demo } of data.projects.filter(p => p.demo)) {
    const reply = ask(demo.label);
    assert.equal(reply.topic, id);
    assert.equal(reply.links[demo.label], demo.path);
    assert.equal(ask('Can I try it?', id).links[demo.label], demo.path);
  }
});
