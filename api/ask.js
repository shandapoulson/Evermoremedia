// Evermore HQ → "Ask Claude" tab.
// Runs on Vercel as a serverless function at /api/ask.
// Needs these Environment Variables in Vercel (Project → Settings → Environment Variables):
//   ANTHROPIC_API_KEY   your key from console.anthropic.com
//   SUPABASE_URL        same as in assets/hq/config.js
//   SUPABASE_ANON_KEY   same as in assets/hq/config.js
// Optional:
//   ANTHROPIC_MODEL     defaults to claude-sonnet-5-5
//   HQ_MEMBERS          comma-separated emails; defaults to Shanda's and Summer's

const DEFAULT_MEMBERS = ['shanda@itsevermoremedia.com', 'summer@itsevermoremedia.com'];
const MAX_PROMPT = 40000;

function members() {
  const list = (process.env.HQ_MEMBERS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return list.length ? list : DEFAULT_MEMBERS;
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  return {};
}

module.exports = async (req, res) => {
  const { ANTHROPIC_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  const configured = Boolean(ANTHROPIC_API_KEY && SUPABASE_URL && SUPABASE_ANON_KEY);

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, configured });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!configured) {
    return res.status(503).json({ error: 'Ask Claude is not set up yet.' });
  }

  // Only signed-in team members.
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Sign in first.' });
  let email = '';
  try {
    const who = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY }
    });
    if (!who.ok) return res.status(401).json({ error: 'Sign in again.' });
    const user = await who.json();
    email = String(user.email || '').toLowerCase();
  } catch (e) {
    return res.status(502).json({ error: 'Could not check your sign-in.' });
  }
  if (!members().includes(email)) return res.status(403).json({ error: 'Team members only.' });

  const body = await readBody(req);
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt) return res.status(400).json({ error: 'Nothing to ask.' });
  if (prompt.length > MAX_PROMPT) return res.status(413).json({ error: 'That is too long. Try a shorter message.' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
        max_tokens: 2500,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (r.status === 429) return res.status(429).json({ error: 'Claude is busy. Try again in a minute.' });
    if (!r.ok) return res.status(502).json({ error: 'Claude could not answer right now.' });
    const data = await r.json();
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(502).json({ error: 'Claude could not answer right now.' });
  }
};
