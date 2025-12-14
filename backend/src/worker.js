// Worker process: listens to Redis queue and runs analysis jobs.
const Redis = require('ioredis');
const mongoose = require('mongoose');
const Project = require('./models/Project');
const { runAnalysisPipeline } = require('./services/analysisPipeline');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/fluxion';

async function main() {
  await mongoose.connect(MONGO_URI, {});
  const redis = new Redis(REDIS_URL);
  console.log('Worker connected to Redis, waiting for jobs...');

  while (true) {
    try {
      // BRPOP returns [queue, payload]
      const res = await redis.brpop('analysis_queue', 0);
      if (!res) continue;
      const payload = JSON.parse(res[1]);
      console.log('Worker got job', payload);
      const project = await Project.findById(payload.projectId);
      if (!project) {
        console.warn('project not found for job', payload);
        continue;
      }
      // attempt with retries/backoff
      const AuditLog = require('./models/AuditLog');
      const maxTries = 3;
      let attempt = 0;
      let success = false;
      let lastError = null;
      while (attempt < maxTries && !success) {
        try {
          console.info(`[WORKER] Running analysis attempt ${attempt + 1} for project ${project._id}`);
          attempt += 1;
          await AuditLog.create({ projectId: project._id, action: 'analysis_attempt', status: 'started', meta: { attempt } });
          const result = await runAnalysisPipeline(project, { redis });
          console.info(`[WORKER] Analysis attempt ${attempt} completed for project ${project._id}`);
          success = true;
          await AuditLog.create({ projectId: project._id, action: 'analysis_attempt', status: 'completed', meta: { attempt } });
          console.log('Analysis completed for', project._id.toString());
          project.status = 'analyzed:worker';
          await project.save();
        } catch (e) {
          lastError = e;
          await AuditLog.create({ projectId: project._id, action: 'analysis_attempt', status: 'error', message: String(e), meta: { attempt } });
          const backoffMs = Math.pow(2, attempt) * 1000;
          console.warn(`[WORKER] Analysis attempt ${attempt} failed for ${project._id}, backoff ${backoffMs}ms`, e && e.message);
          await new Promise((r) => setTimeout(r, backoffMs));
        }
      }
      if (!success) {
        console.error('Analysis permanently failed for', project._id.toString(), lastError);
        project.status = 'error';
        await project.save();
      }
    } catch (e) {
      console.error('Worker error', e);
      // small delay to avoid hot loop on persistent errors
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
