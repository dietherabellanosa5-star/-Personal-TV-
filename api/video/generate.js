// Xtension video generation endpoint using the public Lightricks LTX Video Fast Space.
// HF_TOKEN stays server-side. Hugging Face ZeroGPU usage is limited by the token owner's quota.
const SPACE = 'https://lightricks-ltx-video-distilled.hf.space';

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

function hfHeaders() {
  const token = process.env.HF_TOKEN || process.env.XTENSION_HF_TOKEN;
  return token ? { authorization: 'Bearer ' + token } : {};
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!await verifyUser(req)) return res.status(401).json({ error: 'Sign in again to start video generation.' });
  if (!(process.env.HF_TOKEN || process.env.XTENSION_HF_TOKEN)) return res.status(503).json({ error: 'Hugging Face is not connected. Add XTENSION_HF_TOKEN to Vercel Production.' });

  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 8000) : '';
  const duration = Number(req.body?.duration);
  const aspectRatio = req.body?.aspectRatio === '9:16' ? '9:16' : '16:9';
  if (!prompt) return res.status(400).json({ error: 'Describe the video before generating.' });
  if (!Number.isFinite(duration) || duration < 0.3 || duration > 8.5) {
    return res.status(400).json({ error: 'This free LTX generator supports clips up to 8.5 seconds. Choose 5 seconds.' });
  }

  try {
    // Resolve the current Gradio function index instead of hard-coding a deployment-specific index.
    const configResponse = await fetch(SPACE + '/config', { headers: hfHeaders() });
    if (!configResponse.ok) return res.status(502).json({ error: 'The Hugging Face video Space is unavailable or waking up. Try again shortly.' });
    const config = await configResponse.json();
    const dependency = config.dependencies?.find(item => item.api_name === 'text_to_video');
    if (!dependency || !Number.isInteger(dependency.id)) {
      return res.status(502).json({ error: 'The Hugging Face Space API changed and could not be initialized.' });
    }

    const sessionHash = crypto.randomUUID().replace(/-/g, '');
    const width = aspectRatio === '9:16' ? 512 : 704;
    const height = aspectRatio === '9:16' ? 704 : 512;
    // Input order follows the Space's published text_to_video handler.
    const data = [
      prompt,
      'worst quality, inconsistent motion, blurry, jittery, distorted',
      null,
      null,
      height,
      width,
      'text-to-video',
      duration,
      9,
      42,
      true,
      1.0,
      true
    ];

    const queued = await fetch(SPACE + '/gradio_api/queue/join', {
      method: 'POST',
      headers: { ...hfHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({ data, fn_index: dependency.id, session_hash: sessionHash })
    });
    const queuedData = await queued.json().catch(() => ({}));
    if (!queued.ok) {
      const detail = queuedData.detail || queuedData.error;
      return res.status(queued.status === 429 ? 429 : 502).json({
        error: typeof detail === 'string' ? detail : 'Hugging Face rejected the request. Your free GPU quota may be exhausted.'
      });
    }
    return res.status(202).json({ requestId: sessionHash, status: 'IN_QUEUE', queuePosition: queuedData.rank ?? null });
  } catch {
    return res.status(502).json({ error: 'Could not connect to the Hugging Face video Space. Try again shortly.' });
  }
}
