const express = require('express');
const OpenAI = require('openai');

const app = express();

// Use raw bodies so we can verify the signature before parsing JSON
app.use(
  express.raw({
    type: 'application/json',
    limit: '1mb',
  })
);

const OPENAI_WEBHOOK_SECRET = process.env.OPENAI_WEBHOOK_SECRET;

if (!OPENAI_WEBHOOK_SECRET) {
  throw new Error(
    'OPENAI_WEBHOOK_SECRET must be set before starting the webhook server.'
  );
}

const openaiClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  webhookSecret: OPENAI_WEBHOOK_SECRET,
});

// Helper to build full download URL from video ID
function buildVideoDownloadUrl(videoId) {
  // Use OpenAI Videos API content endpoint
  return `https://api.openai.com/v1/videos/${videoId}/content?variant=video`;
}

// Handle all POST requests to this function
app.post('*', async (req, res) => {
  const rawBody = req.body ? req.body.toString('utf-8') : '';

  let event;
  try {
    event = await openaiClient.webhooks.unwrap(rawBody, req.headers);
  } catch (error) {
    console.error('[Sora Webhook] Invalid webhook signature:', error);
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  const { type, data } = event;

  const videoId = data && data.id;

  if (!type || !videoId) {
    console.warn(
      '[Sora Webhook] Invalid payload received:',
      JSON.stringify(event)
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
