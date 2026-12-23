/**
 * Vercel Serverless Function: /api/vertex-analyze
 *
 * Bridges the MedVision AI React frontend on Vercel to Google Cloud Vertex AI
 * using environment variables configured in Vercel Project Settings:
 *   - VERTEX_PROJECT_ID
 *   - VERTEX_LOCATION        (e.g. us-central1)
 *   - VERTEX_ENDPOINT_ID     (deployed Vertex AI model endpoint ID)
 *   - VERTEX_ACCESS_TOKEN    (short-lived OAuth bearer token or gateway token)
 *
 * When credentials are not configured, returns a structured demo response so the
 * Vercel deployment remains safe, transparent, and fully functional.
 */

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const projectId = process.env.VERTEX_PROJECT_ID || '';
  const location = process.env.VERTEX_LOCATION || 'us-central1';
  const endpointId = process.env.VERTEX_ENDPOINT_ID || '';
  const accessToken = process.env.VERTEX_ACCESS_TOKEN || '';

  const payload = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  if (!projectId || !endpointId || !accessToken) {
    return res.status(200).json({
      mode: 'local-ml-analytics',
      vertexConfigured: false,
      message:
        'Vertex AI credentials are not set in Vercel Environment Variables. Showing local ML pattern analysis.',
      expectedEndpoint:
        projectId && endpointId
          ? `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/endpoints/${endpointId}:predict`
          : `https://${location}-aiplatform.googleapis.com/v1/projects/<PROJECT_ID>/locations/${location}/endpoints/<ENDPOINT_ID>:predict`,
      echoedInstanceCount: Array.isArray(payload.instances) ? payload.instances.length : 0,
    });
  }

  const url = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/endpoints/${endpointId}:predict`;

  try {
    const upstream = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        mode: 'vertex-error',
        vertexConfigured: true,
        error: data?.error?.message || `Vertex AI returned HTTP ${upstream.status}`,
      });
    }

    return res.status(200).json({
      mode: 'vertex-ai-live',
      vertexConfigured: true,
      predictions: data.predictions || [],
    });
  } catch (err: any) {
    return res.status(502).json({
      mode: 'vertex-error',
      vertexConfigured: true,
      error: err?.message || 'Failed to reach Vertex AI endpoint.',
    });
  }
}
