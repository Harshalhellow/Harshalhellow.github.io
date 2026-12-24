import portfolio from '../ask/portfolio.js';
import chat from '../ask/ai.js';

const origin = new URL(portfolio.links.Portfolio).origin;
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
  'Vary': 'Origin'
};

function error(status) {
  return new Response(null, { status, headers });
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
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/chat') return error(404);
    if (request.headers.get('Origin') !== origin) return error(403);
    if (request.method === 'OPTIONS') return error(204);
    if (request.method !== 'POST') return error(405);
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return error(415);

    const messages = await readMessages(request).catch(() => null);
    if (!messages) return error(400);
    try {
      const key = request.headers.get('CF-Connecting-IP') || 'anonymous';
      if (!(await env.CHAT_LIMIT.limit({ key })).success) return error(429);
      const result = await env.AI.run('@cf/openai/gpt-oss-20b', {
        messages: [{ role: 'system', content: chat.instructions(portfolio, 'hosted', messages) }, ...messages],
        reasoning_effort: 'low',
        max_tokens: 640
      });
      const choice = result.choices?.[0];
      if (choice?.finish_reason === 'length') return error(503);
      const answer = chat.groundedReply(choice?.message?.content ?? result.response, portfolio, messages);
      return Response.json({ answer }, { headers });
    } catch {
      // A quota error or failed model request should trigger the local answer.
      return error(503);
    }
  }
};
