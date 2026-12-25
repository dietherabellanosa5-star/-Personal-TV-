// Xtension video status endpoint for the Lightricks LTX Video Fast Space.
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

function getVideoUrl(output) {
  const first = output?.data?.[0];
  const file = first?.video || first;
  if (typeof file === 'string' && /^https:\/\//i.test(file)) return file;
  if (typeof file?.url === 'string') {
    return /^https:\/\//i.test(file.url) ? file.url : SPACE + (file.url.startsWith('/') ? file.url : '/' + file.url);
  }
  if (typeof file?.path === 'string' && file.path.startsWith('/')) {
    return SPACE + '/gradio_api/file=' + encodeURIComponent(file.path);
  }
  return '';
}

function parseSseBlock(block) {
  const eventMatch = block.match(/^event:\s*(\S+)/m);
  const dataMatch = block.match(/^data:\s*([\s\S]+)$/m);
  if (!dataMatch) return null;
  try {
    const data = JSON.parse(dataMatch[1]);
    return { event: eventMatch?.[1] || data.msg || '', data };
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!await verifyUser(req)) return res.status(401).json({ error: 'Sign in again to check this generation.' });
  if (!(process.env.HF_TOKEN || process.env.XTENSION_HF_TOKEN)) return res.status(503).json({ error: 'Hugging Face is not connected. Add XTENSION_HF_TOKEN to Vercel Production.' });

  const requestId = typeof req.query?.requestId === 'string' ? req.query.requestId : '';
  if (!/^[a-f0-9]{24,64}$/i.test(requestId)) return res.status(400).json({ error: 'Invalid generation ID.' });

  try {
    const response = await fetch(SPACE + '/gradio_api/queue/data?session_hash=' + encodeURIComponent(requestId), {
      headers: { ...hfHeaders(), accept: 'text/event-stream' },
      signal: AbortSignal.timeout(7000)
    });
    if (!response.ok || !response.body) {
      return res.status(502).json({ error: 'Could not read the Hugging Face generation queue.' });
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let latestRank = null;
    let latestStatus = 'IN_PROGRESS';
    let completed = null;
    let failed = '';

    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() || '';
        for (const block of blocks) {
          const parsed = parseSseBlock(block);
          if (!parsed) continue;
          const event = parsed.event;
          const data = parsed.data;
          if (event === 'estimation' || data.msg === 'estimation') {
            if (Number.isFinite(data.rank)) latestRank = data.rank;
            latestStatus = 'IN_QUEUE';
          } else if (event === 'process_starts' || data.msg === 'process_starts') {
            latestStatus = 'IN_PROGRESS';
          } else if (event === 'process_completed' || data.msg === 'process_completed') {
            if (data.success === false || data.output?.error) {
              failed = data.output?.error || data.error || 'The video model could not complete this request.';
            } else {
              completed = data.output;
            }
          } else if (event === 'unexpected_error' || data.msg === 'unexpected_error') {
            failed = data.error || 'The Hugging Face video model encountered an error.';
          }
        }
        if (completed || failed) break;
      }
    } catch {
      // The stream is intentionally short-lived; return the latest queue state and poll again.
    } finally {
      try { await reader.cancel(); } catch {}
    }

    if (failed) return res.status(200).json({ status: 'FAILED', error: String(failed).slice(0, 500) });
    if (completed) {
      const videoUrl = getVideoUrl(completed);
      if (!videoUrl || !/^https:\/\//i.test(videoUrl)) {
        return res.status(502).json({ error: 'The model finished but returned no accessible MP4 URL.' });
      }
      return res.status(200).json({ status: 'COMPLETED', videoUrl });
    }
    return res.status(200).json({ status: latestStatus, queuePosition: latestRank });
  } catch {
    return res.status(502).json({ error: 'Could not connect to Hugging Face to check generation progress.' });
  }
}
