const express = require('express');
const soraWebhookApp = require('./api/sora-webhook');

const app = express();

// Mount the webhook app under /api/sora-webhook for local testing
app.use('/api/sora-webhook', soraWebhookApp);

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Local server running at http://localhost:${port}`);
  console.log(
    `Sora webhook endpoint: http://localhost:${port}/api/sora-webhook`
  );
});

