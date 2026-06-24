import express from 'express';
import { config } from './config.js';
import { webhookRouter } from './routes/webhook.js';

const app = express();

// Generous body limit — payloads carry URLs, not the images themselves.
app.use(express.json({ limit: '1mb' }));

// Health check.
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api', webhookRouter);

// Centralized error handler (e.g. malformed JSON bodies).
app.use((err, _req, res, _next) => {
  console.error('[server] Unhandled error:', err.message);
  res.status(err.status || 500).json({ error: 'Internal server error', detail: err.message });
});

app.listen(config.port, () => {
  console.log(`Auto Body Intake backend listening on http://localhost:${config.port}`);
  console.log(`  Webhook:  POST /api/webhook`);
  console.log(`  Model:    ${config.gemini.model}`);
});
