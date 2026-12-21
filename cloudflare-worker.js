/**
 * Fast AI proxy for planner app.
 *
 * Route: site -> this Worker (AI binding) -> Cloudflare AI Gateway "planner" -> Groq.
 * Direct requests to api.groq.com from Cloudflare Workers are blocked with 403 in this
 * account, so the Groq key is stored in AI Gateway (Provider Keys / BYOK), not here.
 *
 * Bindings / variables:
 *   AI binding (Workers AI, name "AI") - required
 *   SHARED_KEY  - variable: password expected in body.k or Bearer token
 *   MODEL       - optional variable, default: openai/gpt-oss-20b
 *   ALLOWED_ORIGIN - optional variable, default: *
 *
 * Request:  { "k": "...", "messages": [...], "max_tokens": 900, "temperature": 0.2, "response_format": {...} }
 * Response: { "text": "..." }
 */
export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, cors);

    let body;
    try { body = await request.json(); }
    catch { return json({ error: 'Invalid JSON body' }, 400, cors); }

    const shared = env.SHARED_KEY || '';
    const provided = body.k || (request.headers.get('Authorization') || '').split(' ').pop();
    if (shared && provided !== shared) return json({ error: 'Unauthorized' }, 401, cors);

    const messages = Array.isArray(body.messages) ? body.messages : null;
    if (!messages || !messages.length) return json({ error: 'messages[] is required' }, 400, cors);

    const model = String(body.model || env.MODEL || 'openai/gpt-oss-20b');
    const input = {
      messages,
      temperature: typeof body.temperature === 'number' ? body.temperature : 0.2,
      max_tokens: typeof body.max_tokens === 'number' ? body.max_tokens : 900,
    };
    if (body.response_format) input.response_format = body.response_format;

    try {
      const out = await env.AI.run(model, input, { gateway: { id: 'planner' } });
      const text = out?.choices?.[0]?.message?.content || out?.response || '';
      return json({ text }, 200, cors);
    } catch (e) {
      return json({ error: String(e?.message || e) }, 502, cors);
    }
  }
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}
