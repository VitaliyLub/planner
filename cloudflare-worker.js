/**
 * Fast AI proxy for planner app (Cloudflare Worker).
 *
 * Required env var:
 *   GROQ_API_KEY  - API key from https://console.groq.com/
 * Optional env vars:
 *   MODEL         - default: llama-3.1-8b-instant (very fast)
 *   SHARED_KEY    - if set, requests must include matching "k" field / Bearer token
 *   ALLOWED_ORIGIN - default: * (set to your GitHub Pages origin for stricter CORS)
 *
 * Request body (same as planner app):
 *   { "k": "...", "messages": [...], "max_tokens": 900, "temperature": 0.2, "response_format": {"type":"json_object"} }
 * Response:
 *   { "text": "..." }
 */
export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || '*';
    const cors = {
      'Access-Control-Allow-Origin': origin,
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
    const provided = body.k || (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (shared && provided !== shared) return json({ error: 'Unauthorized' }, 401, cors);

    const messages = Array.isArray(body.messages) ? body.messages : null;
    if (!messages || messages.length === 0) return json({ error: 'messages[] is required' }, 400, cors);

    const model = body.model || env.MODEL || 'llama-3.1-8b-instant';
    const payload = {
      model,
      messages,
      temperature: typeof body.temperature === 'number' ? body.temperature : 0.2,
      max_tokens: typeof body.max_tokens === 'number' ? body.max_tokens : 900,
    };
    if (body.response_format) payload.response_format = body.response_format;

    const apiKey = env.GROQ_API_KEY;
    if (!apiKey) return json({ error: 'GROQ_API_KEY is not configured' }, 500, cors);

    const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const msg = data?.error?.message || data?.error || upstream.statusText || 'Upstream error';
      return json({ error: String(msg) }, upstream.status, cors);
    }

    const text = data?.choices?.[0]?.message?.content || '';
    return json({ text }, 200, cors);
  }
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}