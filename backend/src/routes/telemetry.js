const express = require('express');
const TelemetryEvent = require('../models/TelemetryEvent');
const Project = require('../models/Project');
const AuditLog = require('../models/AuditLog');

const router = express.Router();

function scrubPII(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const out = Array.isArray(obj) ? [] : {};
  for (const k of Object.keys(obj)) {
    try {
      const v = obj[k];
      if (typeof v === 'string') {
        // redact emails
        let s = v.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]');
        // redact long tokens
        s = s.replace(/([A-Za-z0-9_\-]{40,})/g, '[REDACTED_TOKEN]');
        out[k] = s;
      } else if (typeof v === 'object' && v !== null) {
        out[k] = scrubPII(v);
      } else {
        out[k] = v;
      }
    } catch (e) {
      out[k] = '[UNPARSEABLE]';
    }
  }
  return out;
}

router.post('/', async (req, res, next) => {
  try {
    const { projectId, type, payload } = req.body;
    if (!projectId || !type) return res.status(400).json({ error: 'projectId and type required' });
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ error: 'project not found' });
    if (!project.enableTelemetry) {
      await AuditLog.create({ projectId, action: 'telemetry_ingest', status: 'rejected', message: 'telemetry disabled for project' });
      return res.status(403).json({ error: 'telemetry not enabled for this project' });
    }

    const safePayload = scrubPII(payload);
    console.info(`[TELEMETRY] Ingest project=${projectId} type=${type}`);
    const event = await TelemetryEvent.create({ projectId, type, payload: safePayload });
    await AuditLog.create({ projectId, action: 'telemetry_ingest', status: 'accepted', meta: { type } });
    // enqueue analysis job so feedback-driven loop can react to new telemetry
    try {
      const redis = req.app && req.app.locals && req.app.locals.redis;
      if (redis && typeof redis.lpush === 'function') {
        await redis.lpush('analysis_queue', JSON.stringify({ projectId, trigger: 'telemetry' }));
        await AuditLog.create({ projectId, action: 'telemetry_enqueue', status: 'queued' });
      }
    } catch (e) {
      // non-fatal
      console.error('telemetry enqueue error', e);
    }
    res.json(event);
  } catch (err) { next(err); }
});

module.exports = router;
