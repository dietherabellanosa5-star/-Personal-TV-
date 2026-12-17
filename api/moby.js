// Vercel serverless endpoint. Keep OPENAI_API_KEY in Vercel server environment variables only.
async function verifyUser(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\\s+/i, '');
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!token || !supabaseUrl || !anonKey) return false;
  try {
    const response = await fetch(supabaseUrl.replace(/\\/$/, '') + '/auth/v1/user', {
      headers: { apikey: anonKey, authorization: 'Bearer ' + token }
    });
    return response.ok;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  if (!await verifyUser(req)) return res.status(401).json({ error: 'Sign in again to use Moby.' });\n\n  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Moby AI is not configured yet. An authorized project owner must add OPENAI_API_KEY to Vercel and redeploy.'
    });
  }

  const page = typeof req.body?.page === 'string' ? req.body.page.slice(0, 80) : 'Workspace';
  const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [{ role: 'user', content: req.body?.message }];
  const messages = incoming.slice(-20).filter(item => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string').map(item => ({ role: item.role, content: item.content.trim().slice(0, 6000) })).filter(item => item.content);
  if (!messages.length || messages[messages.length - 1].role !== 'user') return res.status(400).json({ error: 'Send a message to Moby first.' });
  if (messages.some(item => item.content.length > 6000)) return res.status(413).json({ error: 'A message is too long. Keep each under 6,000 characters.' });

  try {
    const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        max_completion_tokens: 900,
        messages: [
          { role: 'system', content: 'You are Moby, the practical AI operator inside Xtension by Velocity. You are powered by OpenAI. Be clear, capable, calm, and concise. Help with creative planning, video production workflows, editing concepts, troubleshooting, and navigating Xtension. You can reason and guide the user, but never claim you operated their device, generated a video, uploaded a file, or published content unless a connected tool confirms it. Explain product limits honestly. Screen access, file access, social publishing, and destructive actions require explicit user permission and confirmation. Current workspace page: ' + page + '.' },
          ...messages
        ]
      })
    });

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = payload?.error?.message || 'OpenAI returned an error.';
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: detail });
    }
    const reply = typeof payload.choices?.[0]?.message?.content === 'string'
      ? payload.choices[0].message.content.trim()
      : '';
    if (!reply) return res.status(502).json({ error: 'Moby received an empty response. Try again.' });
    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(502).json({ error: 'Moby could not reach OpenAI. Check the server connection and try again.' });
  }
}
