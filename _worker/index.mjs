import portfolio from '../ask/portfolio.js';
import chat from '../ask/ai.js';
import buildIndex from '../ask/github-source.js';

const snapshotKey = 'public-github-v1';
const mirror = 'https://raw.githubusercontent.com/Harshalhellow/Harshalhellow.github.io/codex/ask-harshal-data/index.json';
const origin = new URL(portfolio.links.Portfolio).origin;
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
  'Vary': 'Origin'
};

function error(status) {
  return new Response(null, { status, headers });
}

async function loadSnapshot(env) {
  try {
    return await env.GITHUB_INDEX?.get(snapshotKey, 'json');
  } catch {
    // The bundled snapshot remains usable while KV is unavailable.
    return null;
  }
}

// GitHub's anonymous API quota can be shared with other Cloudflare users.
// The site's GitHub Actions job uses the same indexer with a job-scoped token.
async function refreshIndex() {
  try {
    return { ...await buildIndex(), source: 'api' };
  } catch (cause) {
    if (!/^GitHub returned (403|429) /.test(cause.message)) throw cause;
    const response = await fetch(mirror, { redirect: 'error', signal: AbortSignal.timeout(10000) });
    if (response.status !== 200) throw new Error('Mirror HTTP ' + response.status);
    const index = await response.json();
    if (index?.practice !== portfolio.github.practice || !Array.isArray(index.repositories) ||
        !index.problems || Array.isArray(index.problems)) throw new Error('Invalid public index');
    portfolio.github.fromIndex(index);
    return { ...index, source: 'actions' };
  }
}

// Limit bytes even when Content-Length is absent. Only pass alternating chat
// messages to the model. Instructions and facts always come from the bundle.
async function readMessages(request) {
  let size = 0;
  const body = request.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      size += chunk.length;
      if (size > 24576) throw new Error('Too large');
      controller.enqueue(chunk);
    }
  }));
  const { messages } = await new Response(body).json();
  if (!Array.isArray(messages) || ![1, 3, 5].includes(messages.length)) return null;
  if (!messages.every((turn, i) =>
    turn?.role === (i % 2 ? 'assistant' : 'user') &&
    typeof turn.content === 'string' && turn.content.trim() &&
    turn.content.length <= (i % 2 ? 1800 : 600))) return null;
  return messages.map(({ role, content }) => ({ role, content }));
}

export default {
  async scheduled(controller, env) {
    // Only a complete refresh replaces the previous value. Public requests
    // can never trigger GitHub traffic or supply their own repository data.
    const checkedAt = controller.scheduledTime;
    try {
      const index = await refreshIndex();
      await env.GITHUB_INDEX.put(snapshotKey, JSON.stringify({ ...index, checkedAt }));
    } catch (cause) {
      // Distinguish a missed invocation from GitHub rate limiting without
      // persisting response bodies or exposing diagnostics on the public route.
      const status = /^GitHub returned (\d+)/.exec(cause.message)?.[1];
      await env.GITHUB_INDEX.put(snapshotKey + '-failure', JSON.stringify({
        checkedAt, reason: status ? 'GitHub HTTP ' + status : cause.name
      }), { expirationTtl: 3600 });
      throw cause;
    }
  },

  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname !== '/api/chat' && pathname !== '/api/github') return error(404);
    if (request.headers.get('Origin') !== origin) return error(403);
    if (request.method === 'OPTIONS') return error(204);
    if (pathname === '/api/github') {
      if (request.method !== 'GET') return error(405);
      const snapshot = await loadSnapshot(env);
      return snapshot ? Response.json(snapshot, { headers }) : error(503);
    }
    if (request.method !== 'POST') return error(405);
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return error(415);

    const messages = await readMessages(request).catch(() => null);
    if (!messages) return error(400);
    try {
      const key = request.headers.get('CF-Connecting-IP') || 'anonymous';
      if (!(await env.CHAT_LIMIT.limit({ key })).success) return error(429);
      const snapshot = await loadSnapshot(env);
      const data = snapshot ? { ...portfolio, github: portfolio.github.fromIndex(snapshot) } : portfolio;
      const result = await env.AI.run('@cf/openai/gpt-oss-20b', {
        messages: [{ role: 'system', content: chat.instructions(data, 'hosted', messages) }, ...messages],
        reasoning_effort: 'low',
        max_tokens: 640
      });
      const choice = result.choices?.[0];
      if (choice?.finish_reason === 'length') return error(503);
      const answer = chat.groundedReply(choice?.message?.content ?? result.response, data, messages);
      return Response.json({ answer }, { headers });
    } catch {
      // A quota error or failed model request should trigger the local answer.
      return error(503);
    }
  }
};
