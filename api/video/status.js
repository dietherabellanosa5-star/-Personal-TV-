// Xtension video generation status endpoint. FAL_KEY must remain server-side.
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
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!await verifyUser(req)) return res.status(401).json({ error: 'Sign in again to check this generation.' });
  const key = process.env.FAL_KEY;
  if (!key) return res.status(503).json({ error: 'Video generation is not connected. Configure FAL_KEY in Vercel.' });
  const requestId = typeof req.query?.requestId === 'string' ? req.query.requestId : '';
  if (!/^[a-f0-9-]{20,64}$/i.test(requestId)) return res.status(400).json({ error: 'Invalid generation ID.' });

  try {
    const base = 'https://queue.fal.run/' + APP + '/requests/' + encodeURIComponent(requestId);
    const statusResponse = await fetch(base + '/status', { headers: { authorization: 'Key ' + key } });
    const statusData = await statusResponse.json().catch(() => ({}));
    if (!statusResponse.ok) return res.status(502).json({ error: statusData.detail || 'Could not read generation status.' });
    const status = statusData.status || 'IN_PROGRESS';
    if (status === 'COMPLETED') {
      const resultResponse = await fetch(base, { headers: { authorization: 'Key ' + key } });
      const result = await resultResponse.json().catch(() => ({}));
      if (!resultResponse.ok) return res.status(502).json({ error: 'The job completed, but its video result could not be retrieved.' });
      const videoUrl = result.video?.url || result.output?.video?.url || result.video_url;
      if (typeof videoUrl !== 'string' || !/^https:\/\//i.test(videoUrl)) {
        return res.status(502).json({ error: 'The provider completed the job but returned no playable video URL.' });
      }
      return res.status(200).json({ status, videoUrl, duration: result.duration || null });
    }
    if (status === 'FAILED') return res.status(200).json({ status, error: statusData.error || 'Video generation failed. Try a different prompt.' });
    return res.status(200).json({ status, queuePosition: statusData.queue_position ?? null });
  } catch {
    return res.status(502).json({ error: 'Could not reach the video provider to check progress.' });
  }
}
