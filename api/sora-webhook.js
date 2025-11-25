const express = require('express');

const app = express();

// Parse JSON bodies
app.use(express.json());

// Helper to build full download URL from video ID
function buildVideoDownloadUrl(videoId) {
  const base =
    process.env.VIDEO_DOWNLOAD_BASE_URL || 'https://example.com/videos';

  // Ensure no trailing slash on base
  const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${normalizedBase}/${videoId}`;
}

// Handle all POST requests to this function
app.post('*', (req, res) => {
  const payload = req.body || {};
  const { type, data } = payload;

  const videoId = data && data.id;

  if (!type || !videoId) {
    console.warn(
      '[Sora Webhook] Invalid payload received:',
      JSON.stringify(payload)
    );
    return res.status(400).json({ error: 'Invalid payload' });
  }

  if (type === 'video.completed') {
    const downloadUrl = buildVideoDownloadUrl(videoId);
    console.log(
      `[Sora Webhook] video.completed id=${videoId} download_url=${downloadUrl}`
    );
  } else if (type === 'video.failed') {
    console.log(`[Sora Webhook] video.failed id=${videoId}`);
  } else {
    console.log(
      `[Sora Webhook] Unhandled event type=${type} id=${videoId}`
    );
  }

  res.status(200).json({ received: true });
});

// Export Express app as the handler for Vercel
module.exports = app;

