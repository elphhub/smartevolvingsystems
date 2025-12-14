const express = require('express');
const multer = require('multer');
const Project = require('../models/Project');
const { runAnalysisPipeline } = require('../services/analysisPipeline');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Create project via GitHub URL
router.post('/', async (req, res, next) => {
  try {
    const { name, sourceType, repoUrl } = req.body;
    if (!name || !sourceType) return res.status(400).json({ error: 'name and sourceType required' });
    const project = await Project.create({ name, sourceType, repoUrl });
    res.json(project);
  } catch (err) { next(err); }
});

// Upload ZIP
const storage = require('../utils/storage');

router.post('/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'file required' });
    console.info(`[PROJECTS] Upload received: filename=${req.file.originalname}, size=${req.file.size}`);
    const project = await Project.create({ name: req.file.originalname, sourceType: 'zip', status: 'uploaded' });
    // extract zip to projects/<id>
    try {
      const localPath = await storage.saveZip(req.file.buffer, project._id);
      project.localPath = localPath;
      project.status = 'queued';
      await project.save();
      
      // Trigger analysis pipeline asynchronously
      setImmediate(async () => {
        try {
          console.info(`[PROJECTS] Starting analysis pipeline for project ${project._id}`);
          await runAnalysisPipeline(project, req.app.locals);
        } catch (pipelineErr) {
          console.error(`[PROJECTS] Pipeline error for ${project._id}:`, pipelineErr.message);
          project.status = 'error';
          await project.save();
        }
      });
    } catch (e) {
      console.error('zip extraction failed', e);
      project.status = 'error';
      await project.save();
      return res.status(500).json({ error: 'failed to extract zip' });
    }
    res.json(project);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: 'not found' });
    res.json(project);
  } catch (err) { next(err); }
});

// List all projects (simple)
router.get('/', async (req, res, next) => {
  try {
    const list = await Project.find({}).sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) { next(err); }
});

// Patch project (e.g., enableTelemetry, metadata)
router.patch('/:id', async (req, res, next) => {
  try {
    const updates = {};
    if (typeof req.body.enableTelemetry !== 'undefined') updates.enableTelemetry = !!req.body.enableTelemetry;
    if (req.body.metadata) updates.metadata = req.body.metadata;
    const project = await Project.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).lean();
    if (!project) return res.status(404).json({ error: 'not found' });
    res.json(project);
  } catch (err) { next(err); }
});

// Get per-agent statuses
router.get('/:id/agents', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: 'not found' });
    res.json({ agentsStatus: project.agentsStatus || {} });
  } catch (err) { next(err); }
});

// Progress summary
router.get('/:id/progress', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: 'not found' });
    const agents = project.agentsStatus || {};
    const total = 10; // agents 0..9
    let done = 0;
    Object.values(agents).forEach((s) => { if (s === 'completed') done += 1; });
    const percent = Math.round((done / total) * 100);
    res.json({ percent, total, done, agents });
  } catch (err) { next(err); }
});

// Get report
router.get('/:id/report', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: 'not found' });
    if (!project.report) return res.status(404).json({ error: 'report not found' });
    res.json(project.report);
  } catch (err) { next(err); }
});

router.post('/:id/report/export', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: 'not found' });
    const report = project.report;
    if (!report) return res.status(404).json({ error: 'report not found' });

    // generate PDF using pdfkit
    let PDFDocument;
    try {
      PDFDocument = require('pdfkit');
    } catch (e) {
      // pdfkit not installed
      const filename = `${(project.name||'project')}-report-${new Date().toISOString()}.json`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', 'application/json');
      return res.send(JSON.stringify(report, null, 2));
    }

    const doc = new PDFDocument({ autoFirstPage: true });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${(project.name||'project')}-report.pdf"`);
    doc.pipe(res);

    doc.fontSize(20).text(`Report: ${project.name}`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Generated: ${new Date(report.generatedAt || Date.now()).toLocaleString()}`);
    doc.moveDown();

    doc.fontSize(14).text('Overall Score: ' + (report.overallScore || 'N/A'));
    doc.moveDown(0.5);

    if (report.categories && Array.isArray(report.categories)) {
      doc.fontSize(12).text('Category Scores:');
      report.categories.forEach((c) => {
        doc.text(` - ${c.name}: ${c.score}%`);
      });
      doc.moveDown();
    }

    if (report.improvements && Array.isArray(report.improvements)) {
      doc.fontSize(12).text('Improvements:');
      report.improvements.forEach((imp) => {
        doc.text(` - ${imp.title} (${imp.type}, risk=${imp.risk})`);
      });
      doc.moveDown();
    }

    doc.addPage();
    doc.fontSize(12).text('Raw report JSON:', { underline: true });
    doc.fontSize(8).text(JSON.stringify(report.rawReport || report, null, 2));

    // Attach feedback insights if any
    try {
      const FeedbackInsight = require('../models/FeedbackInsight');
      const insights = await FeedbackInsight.find({ projectId: req.params.id }).lean();
      if (insights && insights.length) {
        doc.addPage();
        doc.fontSize(14).text('Feedback Insights', { underline: true });
        insights.forEach((ins, i) => {
          doc.moveDown(0.2);
          doc.fontSize(12).text(`${i + 1}. ${ins.issue} [${ins.priority}]`);
          if (ins.suggestion) doc.fontSize(10).text(`Suggestion: ${ins.suggestion}`);
        });
      }
    } catch (e) {
      // ignore feedback fetch errors
    }

    doc.end();
  } catch (err) { next(err); }
});

// SSE stream for project events via Redis pub/sub
router.get('/:id/stream', async (req, res, next) => {
  const projectId = req.params.id;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  // Avoid setting the 'Connection' header which is HTTP/1.1 specific and
  // can cause HTTP/2 protocol errors when proxied. Disable proxy buffering.
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders && res.flushHeaders();

  const Redis = require('ioredis');
  const sub = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
  const channel = `project:${projectId}:events`;

  const onMessage = (channelName, message) => {
    // SSE format
    res.write(`data: ${message}\n\n`);
  };

  sub.subscribe(channel).then(() => {
    sub.on('message', onMessage);
  }).catch((e) => {
    console.error('SSE subscribe error', e);
    res.end();
  });

  // send initial ping
  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

  req.on('close', () => {
    try { sub.unsubscribe(channel); sub.quit(); } catch (e) { }
  });
});

// Get diffs/rollback copies
router.get('/:id/diffs', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: 'not found' });
    res.json({ diffs: project.diffs || [] });
  } catch (err) { next(err); }
});

router.post('/:id/run-analysis', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'not found' });
    // enqueue job for background worker
    const redis = req.app.locals.redis;
    if (!redis) return res.status(500).json({ error: 'redis not configured' });
    console.info(`[PROJECTS] Enqueue analysis for project ${project._id}`);
    await redis.lpush('analysis_queue', JSON.stringify({ projectId: String(project._id) }));
    project.status = 'queued';
    await project.save();
    res.json({ ok: true, queued: true });
  } catch (err) { next(err); }
});

// Create project via GitHub URL (clones repo)
router.post('/clone', async (req, res, next) => {
  try {
    const { name, repoUrl } = req.body;
    if (!repoUrl) return res.status(400).json({ error: 'repoUrl required' });
    const project = await Project.create({ name: name || repoUrl.split('/').pop(), sourceType: 'github', repoUrl, status: 'cloning' });
    try {
      console.info(`[PROJECTS] Cloning repo ${repoUrl} into project ${project._id}`);
      const localPath = await storage.cloneRepo(repoUrl, project._id);
      project.localPath = localPath;
      project.status = 'queued';
      await project.save();
      
      // Trigger analysis pipeline asynchronously
      setImmediate(async () => {
        try {
          console.info(`[PROJECTS] Starting analysis pipeline for project ${project._id}`);
          await runAnalysisPipeline(project, req.app.locals);
        } catch (pipelineErr) {
          console.error(`[PROJECTS] Pipeline error for ${project._id}:`, pipelineErr.message);
          project.status = 'error';
          await project.save();
        }
      });
      
      return res.json(project);
    } catch (e) {
      console.error('git clone failed', e);
      project.status = 'error';
      await project.save();
      return res.status(500).json({ error: 'failed to clone repo', detail: e.message });
    }
  } catch (err) { next(err); }
});

router.get('/:id/feedback', async (req, res, next) => {
  try {
    // simple placeholder to return generated insights if any
    const FeedbackInsight = require('../models/FeedbackInsight');
    const list = await FeedbackInsight.find({ projectId: req.params.id }).lean();
    res.json(list);
  } catch (err) { next(err); }
});

// Apply dependency updates for a project (safe, non-automatic by default)
router.post('/:id/updates/apply', async (req, res, next) => {
  const { approved } = req.body || {}; // optional list of package names/updates in future
  try {
    console.info(`[PROJECTS] Apply updates request for project ${req.params.id} approved=${Array.isArray(approved)?approved.length:0}`);
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'not found' });
    if (!project.localPath) return res.status(400).json({ error: 'project has no localPath' });

    // refresh dependency scan (agent3)
    const agent3 = require('../services/agents/agent3_dependency');
    const intake = { localPath: project.localPath };
    const deps = await agent3.run(intake);

    const updates = (deps && deps.updates) || [];
    if (!updates.length) return res.json({ ok: true, message: 'no updates available' });

    // prepare backup
    const fs = require('fs');
    const path = require('path');
    const util = require('util');
    const exec = util.promisify(require('child_process').exec);
    const backupDir = `${project.localPath}_backup_${Date.now()}`;
    try {
      await fs.promises.cp(project.localPath, backupDir, { recursive: true });
    } catch (e) {
      console.warn('backup failed, continuing', e && e.message);
    }

    const results = [];
    for (const u of updates) {
      try {
        // if `approved` array provided, skip others
        if (Array.isArray(approved) && approved.length && !approved.includes(u.name)) {
          results.push({ update: u, status: 'skipped' });
          continue;
        }
        const cmd = `npm install ${u.name}@${u.to} --no-audit --no-fund`;
        const execRes = await exec(cmd, { cwd: project.localPath, timeout: 120_000 });
        results.push({ update: u, status: 'applied', stdout: execRes.stdout || '', stderr: execRes.stderr || '' });
      } catch (e) {
        results.push({ update: u, status: 'error', message: String(e) });
      }
    }

    // record the applied updates as a diff-like entry and audit
    const AuditLog = require('../models/AuditLog');
    await AuditLog.create({ projectId: project._id, action: 'apply_updates', status: 'completed', meta: { count: results.length } });
    project.diffs = (project.diffs || []).concat(results.map(r => ({ summary: `update ${r.update.name} -> ${r.update.to}`, status: r.status })));
    await project.save();

    // enqueue re-analysis so pipeline can verify impact
    const redis = req.app.locals.redis;
    if (redis && typeof redis.lpush === 'function') {
      await redis.lpush('analysis_queue', JSON.stringify({ projectId: String(project._id), trigger: 'post-update' }));
    }

    res.json({ ok: true, results });
  } catch (err) { next(err); }
});

// Configure GitHub push for a project
router.post('/:id/github-push/enable', async (req, res, next) => {
  const { repoUrl, gitHubToken, branch, createPullRequest, prTitle } = req.body;
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'not found' });
    
    if (!repoUrl || !gitHubToken) {
      return res.status(400).json({ error: 'repoUrl and gitHubToken required' });
    }

    project.pushConfig = {
      enabled: true,
      repoUrl,
      gitHubToken,
      branch: branch || 'main',
      createPullRequest: createPullRequest !== false,
      prTitle: prTitle || 'AI-Powered Code Improvements'
    };

    await project.save();
    console.info(`[PROJECTS] GitHub push enabled for project ${project._id}`);
    res.json({ ok: true, message: 'GitHub push enabled', pushConfig: { repoUrl, branch: project.pushConfig.branch, createPullRequest: project.pushConfig.createPullRequest } });
  } catch (err) { next(err); }
});

// Disable GitHub push for a project
router.post('/:id/github-push/disable', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'not found' });
    
    project.pushConfig = { enabled: false };
    await project.save();
    
    res.json({ ok: true, message: 'GitHub push disabled' });
  } catch (err) { next(err); }
});

// Get GitHub push status
router.get('/:id/github-push/status', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: 'not found' });
    
    res.json({
      pushConfig: project.pushConfig || {},
      pushResult: project.pushResult || { status: 'pending', message: 'Not yet pushed' }
    });
  } catch (err) { next(err); }
});

// Manual trigger for analysis pipeline (useful for stuck projects)
router.post('/:id/analyze', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'not found' });
    if (!project.localPath) return res.status(400).json({ error: 'project has no localPath' });
    
    console.info(`[PROJECTS] Manual analyze triggered for project ${project._id}`);
    project.status = 'queued';
    project.agentsStatus = new Map();
    await project.save();
    
    // Trigger analysis pipeline asynchronously
    setImmediate(async () => {
      try {
        console.info(`[PROJECTS] Starting analysis pipeline for project ${project._id}`);
        await runAnalysisPipeline(project, req.app.locals);
      } catch (pipelineErr) {
        console.error(`[PROJECTS] Pipeline error for ${project._id}:`, pipelineErr.message);
        project.status = 'error';
        await project.save();
      }
    });
    
    res.json({ ok: true, message: 'Analysis pipeline triggered', project });
  } catch (err) { next(err); }
});

module.exports = router;


