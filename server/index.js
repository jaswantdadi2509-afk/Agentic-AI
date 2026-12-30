import express from 'express';
import cors from 'cors';
import { config, validateStartupEnv } from './config/env.js';
import { connectDB } from './db/index.js';
import authRoutes from './routes/auth.js';
import shipmentsRoutes from './routes/shipments.js';
import optimizerRoutes from './routes/optimizer.js';

const app = express();

app.use(
  cors({
    origin:
      config.clientOrigin === '*'
        ? true
        : [config.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'RoutePulse AI API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/shipments', shipmentsRoutes);
app.use('/api/optimizer', optimizerRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, _next) => {
  console.error('[Server Error]', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    error: status === 500 ? 'Internal server error.' : err.message,
  });
});

async function start() {
  validateStartupEnv();
  const db = await connectDB();
  console.log(`Database connected (${db.type.toUpperCase()}).`);

  app.listen(config.port, () => {
    console.log(`RoutePulse AI server running on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
