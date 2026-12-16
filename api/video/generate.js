// Xtension video generation endpoint. FAL_KEY must be configured server-side in Vercel.
const MODEL = 'alibaba/happy-wan/prime/text-to-video';
const APP = 'alibaba/happy-wan/prime';

async function verifyUser(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!token || !supabaseUrl || !anonKey) return false;
  const response = await fetch(supabaseUrl.replace(/\/$/, '') + '/auth/v1/user', {
    headers: { apikey: anonKey, authorization: 'Bearer ' + token }
  });
  return response.ok;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!await verifyUser(req)) return res.status(401).json({ error: 'Sign in again to start video generation.' });
  const key = process.env.FAL_KEY;
  if (!key) return res.status(503).json({ error: 'Video generation is not connected yet. The project owner must configure FAL_KEY securely in Vercel.' });

  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 8000) : '';
  const duration = Number(req.body?.duration);
  const aspectRatio = req.body?.aspectRatio === '9:16' ? '9:16' : '16:9';
  if (!prompt) return res.status(400).json({ error: 'Describe the video before generating.' });
  if (!Number.isInteger(duration) || duration < 2 || duration > 45) return res.status(400).json({ error: 'Choose a duration between 2 and 45 seconds.' });

  try {
    const upstream = await fetch('https://queue.fal.run/' + MODEL, {
      method: 'POST',
      headers: { authorization: 'Key ' + key, 'content-type': 'application/json' },
      body: JSON.stringify({
        prompt,
        resolution: '720p',
        aspect_ratio: aspectRatio,
        duration,
        audio: false,
        enable_safety_checker: true
      })
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = payload.detail || payload.error || 'The video provider rejected the request.';
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: typeof detail === 'string' ? detail : 'Video provider error.' });
    }
    if (!payload.request_id) return res.status(502).json({ error: 'The video provider did not return a job ID.' });
    return res.status(202).json({ requestId: payload.request_id, status: 'IN_QUEUE', queuePosition: payload.queue_position ?? null });
  } catch {
    return res.status(502).json({ error: 'Could not reach the video generation provider. Try again later.' });
  }
}
