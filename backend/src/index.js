require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Redis = require('ioredis');
const projectsRouter = require('./routes/projects');
const telemetryRouter = require('./routes/telemetry');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

  // simple request logger to surface frontend requests and payloads
  app.use((req, res, next) => {
    try {
      const now = new Date().toISOString();
      console.info(`[REQ] ${now} ${req.method} ${req.originalUrl}`);
      if (req.method !== 'GET' && req.body && Object.keys(req.body).length) {
        const body = JSON.stringify(req.body).slice(0, 2000);
        console.debug(`[REQ BODY] ${req.method} ${req.originalUrl} -> ${body}`);
      }
    } catch (e) {
      // noop
    }
    next();
  });

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/fluxion';
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

async function main() {
  try {
    await mongoose.connect(MONGO_URI, { });
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('Mongo connection error', err);
  }

  const redis = new Redis(REDIS_URL);
  redis.on('connect', () => console.log('Connected to Redis'));
  redis.on('error', (e) => console.error('Redis error', e));

  // attach clients to app for handlers/services
  app.locals.redis = redis;

  app.get('/health', (req, res) => res.json({ ok: true }));

  app.use('/projects', projectsRouter);
  app.use('/telemetry', telemetryRouter);

  // basic error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: err.message || 'server error' });
  });

  app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
}

main();
