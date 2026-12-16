// Vercel serverless endpoint. Keep ANTHROPIC_API_KEY in Vercel server environment variables only.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Moby AI is not configured yet. Add ANTHROPIC_API_KEY to the Vercel project environment, then redeploy.'
    });
  }

  const page = typeof req.body?.page === 'string' ? req.body.page.slice(0, 80) : 'Workspace';
  const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [{ role: 'user', content: req.body?.message }];
  const messages = incoming.slice(-20).filter(item => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string').map(item => ({ role: item.role, content: item.content.trim().slice(0, 6000) })).filter(item => item.content);
  if (!messages.length || messages[messages.length - 1].role !== 'user') return res.status(400).json({ error: 'Send a message to Moby first.' });
  if (messages.some(item => item.content.length > 6000)) return res.status(413).json({ error: 'A message is too long. Keep each under 6,000 characters.' });

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
        max_tokens: 900,
        system: 'You are Moby, the practical AI companion inside Xtension by Velocity. Be clear, capable, calm, and concise. Help with creative planning, video production workflows, editing concepts, troubleshooting, and navigating Xtension. Never claim you have operated the user device, generated a video, uploaded a file, or published content unless a connected tool confirms it. Explain current product limits honestly. Screen access, file access, social publishing, and destructive actions require explicit user permission and confirmation. Current workspace page: ' + page + '.',
        messages
      })
    });

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = payload?.error?.message || 'The AI provider returned an error.';
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: detail });
    }
    const reply = Array.isArray(payload.content)
      ? payload.content.filter(part => part.type === 'text').map(part => part.text).join('\n').trim()
      : '';
    if (!reply) return res.status(502).json({ error: 'Moby received an empty response. Try again.' });
    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(502).json({ error: 'Moby could not reach the AI provider. Check the server connection and try again.' });
  }
}
