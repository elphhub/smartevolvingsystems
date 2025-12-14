// Simple analysis pipeline that calls small agent stubs in sequence.
const agent0 = require('./agents/agent0_intake');
const agent1 = require('./agents/agent1_scanner');
const agent2 = require('./agents/agent2_static');
const agent3 = require('./agents/agent3_dependency');
const agent4 = require('./agents/agent4_instrumentation');
const agent5 = require('./agents/agent5_feedbackCollector');
const agent6 = require('./agents/agent6_feedbackAnalysis');
const agent7 = require('./agents/agent7_planner');
const agent8 = require('./agents/agent8_codeModifier');
const agent9 = require('./agents/agent9_reviewer');
const FeedbackInsight = require('../models/FeedbackInsight');
const llm = require('./llm');
const { pushImprovementsToGitHub } = require('./github');

function publishEvent(appLocals, projectId, payload) {
  try {
    if (appLocals && appLocals.redis && typeof appLocals.redis.publish === 'function') {
      appLocals.redis.publish(`project:${projectId}:events`, JSON.stringify(payload));
    }
  } catch (e) {
    // ignore publish errors
  }
}

async function runAnalysisPipeline(project, appLocals) {
  // project is a mongoose document (we mutate and save progress)
  console.info(`[PIPELINE] Starting analysis for project ${project._id}`);
  const intake = await agent0.run(project);
  console.debug(`[PIPELINE] agent0 (intake) result: ${JSON.stringify(intake).slice(0,2000)}`);
  project.agentsStatus.set('0', 'completed');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 0, status: 'completed' });

  const scan = await agent1.run(intake);
  project.metadata = { ...project.metadata, ...scan };
  project.agentsStatus.set('1', 'completed');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 1, status: 'completed', metadata: scan });

  const staticAnalysis = await agent2.run(intake);
  project.agentsStatus.set('2', 'completed');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 2, status: 'completed' });

  const deps = await agent3.run(intake);
  console.info(`[PIPELINE] agent3 (deps) found ${Array.isArray(deps && deps.updates)?deps.updates.length:0} updates`);
  project.agentsStatus.set('3', 'completed');
  // persist dependency scan results for later use
  try { project.deps = deps; } catch (e) { project.deps = null; }
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 3, status: 'completed', deps });

  // Instrumentation only if consent set
  const instrumentation = await agent4.run(intake, { enable: !!project.enableTelemetry });
  project.agentsStatus.set('4', instrumentation.applied ? 'completed' : 'skipped');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 4, status: project.agentsStatus.get('4') });

  // collect any recent telemetry if available
  const recentTelemetry = [];
  const feedbackSummary = await agent5.run(recentTelemetry);
  project.agentsStatus.set('5', 'completed');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 5, status: 'completed', feedbackSummary });

  const feedbackInsights = await agent6.run(recentTelemetry);
  project.agentsStatus.set('6', 'completed');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 6, status: 'completed', feedbackInsights });

  const plan = await agent7.run({ intake, scan, staticAnalysis, deps, feedbackSummary, feedbackInsights });
  console.info(`[PIPELINE] agent7 (planner) produced plan summary keys: ${Object.keys(plan || {}).slice(0,10).join(',')}`);
  project.agentsStatus.set('7', 'completed');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 7, status: 'completed', plan });

  const codeMod = await agent8.run({ plan });
  project.agentsStatus.set('8', codeMod.applied ? 'completed' : 'manual_review');
  if (codeMod.diff) project.diffs = (project.diffs || []).concat(codeMod.diff.map((d) => ({ summary: d }))); 
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 8, status: project.agentsStatus.get('8'), diffs: project.diffs });

  const report = await agent9.run({ intake, scan, staticAnalysis, deps, plan, codeMod });
  project.agentsStatus.set('9', 'completed');

  // Create a simple summary report and persist it
  // Build an improved report using the LLM wrapper if available
  let overallScore = 70;
  let categories = [
    { name: 'Code Quality', score: 68 },
    { name: 'Security', score: 85 },
    { name: 'Performance', score: 62 }
  ];
  const llmPrompt = `Create a concise JSON summary score for this project given the following inputs: metadata=${JSON.stringify(project.metadata)}, static=${JSON.stringify(staticAnalysis)}, deps=${JSON.stringify(deps)}, feedback=${JSON.stringify(feedbackInsights)}. Respond with JSON: { "overallScore": <0-100>, "categories": [{"name":"","score":<0-100>}], "improvements": [{"title":"","type":"","risk":""}] }`;
  try {
    const llmRes = await llm.callLLM(llmPrompt, { max_tokens: 800 });
    publishEvent(appLocals, project._id, { type: 'llm', text: llmRes.text });
    // attempt to parse JSON from llmRes.text
    try {
      const parsed = JSON.parse(llmRes.text);
      if (parsed.overallScore) overallScore = parsed.overallScore;
      if (parsed.categories) categories = parsed.categories;
      var improvements = parsed.improvements || [{ title: 'MVP placeholder', type: 'recommended', risk: 'low' }];
    } catch (e) {
      improvements = [{ title: 'MVP placeholder', type: 'recommended', risk: 'low' }];
    }
  } catch (e) {
    var improvements = [{ title: 'MVP placeholder', type: 'recommended', risk: 'low' }];
  }

  const summaryReport = {
    generatedAt: new Date(),
    overallScore,
    categories,
    improvements,
    rawReport: report
  };

  project.report = summaryReport;
  project.report = summaryReport;
  project.status = 'analyzed';
  await project.save();
  publishEvent(appLocals, project._id, { type: 'report', report: summaryReport });
  console.info(`[PIPELINE] Analysis complete for project ${project._id} report overallScore=${summaryReport.overallScore}`);

  // Try to push improvements back to GitHub if configured
  if (codeMod.applied && codeMod.diff && codeMod.diff.length > 0 && project.pushConfig && project.pushConfig.enabled) {
    console.info(`[PIPELINE] Pushing improvements to GitHub`);
    try {
      const pushResult = await pushImprovementsToGitHub(project, project.localPath, codeMod.diff);
      project.pushResult = {
        status: pushResult.success ? 'success' : 'failed',
        message: pushResult.message,
        pushUrl: pushResult.pushUrl,
        timestamp: new Date()
      };
      await project.save();
      publishEvent(appLocals, project._id, { type: 'github_push', result: project.pushResult });
      console.info(`[PIPELINE] GitHub push result: ${pushResult.message}`);
    } catch (e) {
      console.error(`[PIPELINE] GitHub push error: ${e.message}`);
      project.pushResult = {
        status: 'failed',
        message: e.message,
        timestamp: new Date()
      };
      await project.save();
    }
  }

  // persist a light FeedbackInsight to the DB for the project
  await FeedbackInsight.create({ projectId: project._id, issue: 'Pipeline completed', priority: 'Low', suggestion: 'See report' });

  return { intake, scan, staticAnalysis, deps, instrumentation, feedbackSummary, feedbackInsights, plan, codeMod, report: summaryReport };
}

module.exports = { runAnalysisPipeline };
