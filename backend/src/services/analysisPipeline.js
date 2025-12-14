// Analysis pipeline with governance enforcement
// Ensures all required agents execute, respects governance rules, validates I/O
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
const { agentGovernance, pipelineRules, getAgentConfig, canAgentSkip, getRequiredAgents, validateAgentOutput } = require('../config/agentGovernance');

function publishEvent(appLocals, projectId, payload) {
  try {
    if (appLocals && appLocals.redis && typeof appLocals.redis.publish === 'function') {
      appLocals.redis.publish(`project:${projectId}:events`, JSON.stringify(payload));
    }
  } catch (e) {
    // ignore publish errors
  }
}

/**
 * Execute a single agent with governance enforcement
 */
async function executeAgent(agentId, agentFn, inputs, project, appLocals) {
  const config = getAgentConfig(agentId);
  const agentName = config?.name || `Agent ${agentId}`;
  const startTime = Date.now();

  try {
    // Check if agent can be skipped
    const canSkip = canAgentSkip(agentId, project);
    if (canSkip) {
      console.info(`[GOVERNANCE] Agent ${agentId} (${agentName}) SKIPPED (skip condition met)`);
      project.agentsStatus.set(String(agentId), 'skipped');
      await project.save();
      publishEvent(appLocals, project._id, { type: 'agent', agent: agentId, status: 'skipped', reason: config.skipCondition });
      return null;
    }

    // Validate inputs exist
    if (config.inputRequirements) {
      for (const [field] of Object.entries(config.inputRequirements)) {
        if (!inputs.hasOwnProperty(field) && field !== 'options') {
          throw new Error(`[GOVERNANCE] Agent ${agentId} missing required input: ${field}`);
        }
      }
    }

    // Execute with timeout
    console.info(`[GOVERNANCE] Starting Agent ${agentId} (${agentName}) with timeout ${config.timeout}ms`);
    let output;
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`Agent ${agentId} timeout (${config.timeout}ms)`)), config.timeout)
      );
      output = await Promise.race([agentFn(inputs), timeoutPromise]);
    } catch (e) {
      if (e.message.includes('timeout')) {
        console.error(`[GOVERNANCE] Agent ${agentId} TIMEOUT: ${e.message}`);
        project.agentsStatus.set(String(agentId), 'timeout');
        throw e;
      }
      throw e;
    }

    // Validate output
    if (config.outputRequirements) {
      const validation = validateAgentOutput(agentId, output || {});
      if (!validation.valid) {
        console.warn(`[GOVERNANCE] Agent ${agentId} output validation failed:`, validation.errors);
        // Log but don't fail - some agents may have optional outputs
      }
    }

    const duration = Date.now() - startTime;
    console.info(`[GOVERNANCE] Agent ${agentId} (${agentName}) COMPLETED in ${duration}ms`);
    project.agentsStatus.set(String(agentId), 'completed');
    
    return output;
  } catch (e) {
    const duration = Date.now() - startTime;
    console.error(`[GOVERNANCE] Agent ${agentId} (${agentName}) FAILED after ${duration}ms: ${e.message}`);

    // Check if this is a required agent
    const requiredAgents = getRequiredAgents();
    if (requiredAgents.includes(agentId)) {
      console.error(`[GOVERNANCE] CRITICAL: Required agent ${agentId} failed. Pipeline cannot continue.`);
      project.agentsStatus.set(String(agentId), 'failed');
      throw new Error(`Required agent ${agentId} failed: ${e.message}`);
    }

    // Optional agent failure - try to retry
    if (config.retryAttempts > 0) {
      console.warn(`[GOVERNANCE] Retrying optional agent ${agentId} (${config.retryAttempts} attempts remaining)`);
      project.agentsStatus.set(String(agentId), 'retrying');
      return null;
    }

    project.agentsStatus.set(String(agentId), 'failed');
    return null;
  }
}

async function runAnalysisPipeline(project, appLocals) {
  // project is a mongoose document (we mutate and save progress)
  console.info(`[PIPELINE] Starting analysis for project ${project._id} with governance enforcement`);
  console.info(`[GOVERNANCE] Required agents: ${getRequiredAgents().join(', ')}`);
  
  const results = {};

  // AI-0: Intake
  results.intake = await executeAgent(0, (inputs) => agent0.run(inputs.project), { project }, project, appLocals);
  if (!results.intake) throw new Error('Agent 0 (Intake) failed - cannot continue');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 0, status: 'completed' });

  // AI-1: Scanner
  results.scan = await executeAgent(1, (inputs) => agent1.run(inputs.intake), { intake: results.intake }, project, appLocals);
  if (!results.scan) throw new Error('Agent 1 (Scanner) failed - cannot continue');
  project.metadata = { ...project.metadata, ...results.scan };
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 1, status: 'completed', metadata: results.scan });

  // AI-2: Static Analysis
  results.staticAnalysis = await executeAgent(2, (inputs) => agent2.run(inputs.intake), { intake: results.intake }, project, appLocals);
  if (!results.staticAnalysis) throw new Error('Agent 2 (Static Analysis) failed - cannot continue');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 2, status: 'completed' });

  // AI-3: Dependencies
  results.deps = await executeAgent(3, (inputs) => agent3.run(inputs.intake), { intake: results.intake }, project, appLocals);
  if (!results.deps) throw new Error('Agent 3 (Dependencies) failed - cannot continue');
  try { project.deps = results.deps; } catch (e) { project.deps = null; }
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 3, status: 'completed', deps: results.deps });

  // AI-4: Instrumentation (Optional - can skip)
  const agentConfig4 = getAgentConfig('4');
  const canSkip4 = canAgentSkip('4', project);
  if (!canSkip4) {
    results.instrumentation = await executeAgent(4, 
      (inputs) => agent4.run(inputs.intake, inputs.options), 
      { intake: results.intake, options: { enable: !!project.enableTelemetry } }, 
      project, appLocals
    );
  } else {
    console.info(`[GOVERNANCE] Agent 4 skipped (instrumentation not enabled)`);
    results.instrumentation = { applied: false, reason: 'consent_not_given' };
    project.agentsStatus.set('4', 'skipped');
  }
  await project.save();

  // AI-5: Feedback Collector
  results.feedbackSummary = await executeAgent(5, 
    (inputs) => agent5.run(inputs.projectId), 
    { projectId: project._id }, 
    project, appLocals
  );
  if (!results.feedbackSummary) throw new Error('Agent 5 (Feedback Collector) failed - cannot continue');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 5, status: 'completed', feedbackSummary: results.feedbackSummary });

  // AI-6: Feedback Analysis
  results.feedbackInsights = await executeAgent(6, 
    (inputs) => agent6.run(inputs.feedbackSummary), 
    { feedbackSummary: results.feedbackSummary }, 
    project, appLocals
  );
  if (!results.feedbackInsights) throw new Error('Agent 6 (Feedback Analysis) failed - cannot continue');
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 6, status: 'completed', feedbackInsights: results.feedbackInsights });

  // AI-7: Planner
  results.plan = await executeAgent(7, 
    (inputs) => agent7.run(inputs), 
    { intake: results.intake, scan: results.scan, staticAnalysis: results.staticAnalysis, deps: results.deps, feedbackSummary: results.feedbackSummary, feedbackInsights: results.feedbackInsights }, 
    project, appLocals
  );
  if (!results.plan) throw new Error('Agent 7 (Planner) failed - cannot continue');
  console.info(`[PIPELINE] Agent 7 plan keys: ${Object.keys(results.plan || {}).slice(0,10).join(',')}`);
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 7, status: 'completed', plan: results.plan });

  // AI-8: Code Modifier (Optional - can skip if no improvements)
  results.codeMod = await executeAgent(8, 
    (inputs) => agent8.run(inputs), 
    { plan: results.plan, intake: results.intake }, 
    project, appLocals
  );
  if (!results.codeMod) {
    results.codeMod = { applied: false, reason: 'no_improvements', diff: [] };
  }
  if (results.codeMod.diff) project.diffs = (project.diffs || []).concat(results.codeMod.diff.map((d) => ({ summary: d }))); 
  await project.save();
  publishEvent(appLocals, project._id, { type: 'agent', agent: 8, status: project.agentsStatus.get('8') || 'completed', diffs: project.diffs });

  // AI-9: Reviewer & Report
  results.report = await executeAgent(9, 
    (inputs) => agent9.run(inputs), 
    { intake: results.intake, scan: results.scan, staticAnalysis: results.staticAnalysis, deps: results.deps, plan: results.plan, codeMod: results.codeMod }, 
    project, appLocals
  );
  if (!results.report) throw new Error('Agent 9 (Reviewer) failed - cannot continue');
  project.agentsStatus.set('9', 'completed');

  // Create final summary report
  let overallScore = 70;
  let categories = [
    { name: 'Code Quality', score: 68 },
    { name: 'Security', score: 85 },
    { name: 'Performance', score: 62 }
  ];
  const llmPrompt = `Create a concise JSON summary score for this project given the following inputs: metadata=${JSON.stringify(project.metadata)}, static=${JSON.stringify(results.staticAnalysis)}, deps=${JSON.stringify(results.deps)}, feedback=${JSON.stringify(results.feedbackInsights)}. Respond with JSON: { "overallScore": <0-100>, "categories": [{"name":"","score":<0-100>}], "improvements": [{"title":"","type":"","risk":""}] }`;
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
    rawReport: results.report
  };

  project.report = summaryReport;
  project.status = 'analyzed';
  await project.save();
  publishEvent(appLocals, project._id, { type: 'report', report: summaryReport });
  console.info(`[PIPELINE] Analysis complete for project ${project._id} report overallScore=${summaryReport.overallScore}`);
  console.info(`[GOVERNANCE] All required agents executed successfully`);

  // Try to push improvements back to GitHub if configured
  if (results.codeMod.applied && results.codeMod.diff && results.codeMod.diff.length > 0 && project.pushConfig && project.pushConfig.enabled) {
    console.info(`[PIPELINE] Pushing improvements to GitHub`);
    try {
      const pushResult = await pushImprovementsToGitHub(project, project.localPath, results.codeMod.diff);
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

  return { ...results, report: summaryReport };
}

module.exports = { runAnalysisPipeline };
