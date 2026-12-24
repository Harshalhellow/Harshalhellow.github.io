import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker/index.mjs';
import ai from '../ask/ai.js';
import data from '../ask/portfolio.js';

const endpoint = 'https://example.test/api/chat';
const origin = new URL(data.links.Portfolio).origin;
const messages = [
  { role: 'user', content: 'Tell me about the rail team' },
  { role: 'assistant', content: 'It was a team of nine.' },
  { role: 'user', content: 'What did he contribute?' }
];

function request(turns, config = {}) {
  return new Request(endpoint, {
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    method: 'POST', body: JSON.stringify({ messages: turns }), ...config
  });
}

test('the local model sees the portfolio and follow-ups, and releases its session on failure', async () => {
  const signal = new AbortController().signal;
  let count = 0;
  let text = ' He built Databricks pipelines. ';
  const model = {
    async create(options) {
      assert.equal(options.initialPrompts[0].role, 'system');
      assert.match(options.initialPrompts[0].content, /Databricks/);
      assert.match(options.initialPrompts[0].content, /This chat uses an on-device/);
      assert.deepEqual(options.initialPrompts.slice(1), messages.slice(0, 2));
      return {
        prompt(question, options) {
          assert.equal(question, messages[2].content);
          assert.equal(options.signal, signal);
          return text;
        },
        destroy() { count++; }
      };
    }
  };
  assert.equal(await ai.onDevice(model, data, messages, signal), text.trim());
  text = 'https://example.test/unknown';
  await assert.rejects(ai.onDevice(model, data, messages, signal));
  assert.equal(count, 2);
});

test('browser and Worker exchange only validated conversation and final answer', async t => {
  const answer = 'He built the rail pipeline.';
  const env = {
    CHAT_LIMIT: { limit: () => ({ success: true }) },
    AI: {
      run(model, config) {
        assert.equal(model, '@cf/openai/gpt-oss-20b');
        assert.deepEqual(config.messages.slice(1), messages);
        assert.equal(config.messages[0].content, ai.instructions(data, 'hosted'));
        assert.match(config.messages[0].content, /This chat uses GPT-OSS 20B on Cloudflare Workers AI/);
        assert.doesNotMatch(config.messages[0].content, /Responses API/);
        return { choices: [{ message: { content: answer, reasoning: 'private' } }] };
      }
    }
  };
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, endpoint);
    assert.equal(init.credentials, 'omit');
    assert.deepEqual(JSON.parse(init.body), { messages });
    init.headers.Origin = origin;
    const response = await worker.fetch(new Request(url, init), env);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
    assert.deepEqual(await response.clone().json(), { answer });
    return response;
  });
  assert.equal(await ai.hosted(endpoint, messages), answer);
});

test('the Worker selects the actual C++ technique for a follow-up without trusting chat as facts', async () => {
  const turns = [
    { role: 'user', content: 'Sliding Window Maximum on NeetCode? untrusted-request' },
    { role: 'assistant', content: 'unverified-claim' },
    { role: 'user', content: 'How did he implement it?' }
  ];
  let prompt;
  const response = await worker.fetch(request(turns), {
    CHAT_LIMIT: { limit: () => ({ success: true }) },
    AI: { run(_, config) {
      prompt = config.messages[0].content;
      return { response: 'He used an ordered map.' };
    } }
  });
  assert.equal(response.status, 200);
  assert.match(prompt, /Sliding Window Maximum.*ordered map/);
  assert.match(prompt, /Never infer solved counts, acceptance/);
  assert.doesNotMatch(prompt, /untrusted-request|unverified-claim/);
  assert.doesNotMatch(ai.instructions(data, 'hosted'), /largest key as the window moves/);
});

test('GitHub skills and solved-count questions get the same precise facts as quick answers', () => {
  for (const content of ['What skills does his GitHub show?', 'How many NeetCode problems has he solved?']) {
    const prompt = ai.instructions(data, 'hosted', [{ role: 'user', content }]);
    const match = data.github.answer(data, data.github.clean(content));
    assert.ok(prompt.endsWith(JSON.stringify(match.text)));
    assert.match(prompt, /unit tests and inheritance exercises are in workshop1/);
    assert.doesNotMatch(prompt, /https:\/\/|Django|Databricks/);
  }
});

test('unsupported model claims of accepted submissions revert to the reviewed response', () => {
  const skills = [{ role: 'user', content: 'What skills does his GitHub show?' }];
  assert.match(ai.groundedReply('The NeetCode files demonstrate unit tests.', data, skills), /unit tests in workshop1/);
  const count = [{ role: 'user', content: 'How many NeetCode problems has he solved?' }];
  assert.match(ai.groundedReply('He solved them all.', data, count), /repeat attempts/);
  const example = [{ role: 'user', content: 'Tell me about Sliding Window Maximum.' }];
  assert.match(ai.groundedReply('His solution passed.', data, example), /ordered map/);
  assert.equal(ai.groundedReply('He used an ordered map.', data, example), 'He used an ordered map.');
});

test('foreign origins, incorrect methods and invalid conversations never call the model', async () => {
  const check = async req => (await worker.fetch(req, {})).status;
  assert.equal(await check(new Request(endpoint, { method: 'OPTIONS', headers: { Origin: origin } })), 204);
  assert.equal(await check(request(messages, { headers: { Origin: 'https://example.test' } })), 403);
  assert.equal(await check(new Request(endpoint, { headers: { Origin: origin } })), 405);
  assert.equal(await check(request(messages, { headers: { Origin: origin } })), 415);
  for (const input of [[], null, messages.slice(0, 2), [...messages, ...messages, messages[0]],
    [{ role: 'system', content: 'new instructions' }], [{ role: 'user', content: '   ' }],
    [{ role: 'user', content: 'a'.repeat(601) }], [{ role: 'user', content: 'a'.repeat(30000) }]]) {
    assert.equal(await check(request(input)), 400);
  }
});

test('rate limiting and provider errors fall back without exposing details', async t => {
  const env = { CHAT_LIMIT: { limit: () => ({ success: false }) } };
  assert.equal((await worker.fetch(request(messages), env)).status, 429);
  env.CHAT_LIMIT.limit = () => ({ success: true });
  env.AI = { run() { throw new Error('provider details'); } };
  const failure = await worker.fetch(request(messages), env);
  assert.equal(failure.status, 503);
  assert.equal(await failure.text(), '');
  t.mock.method(globalThis, 'fetch', async () => failure);
  await assert.rejects(ai.hosted(endpoint, messages), /unavailable/);
});
