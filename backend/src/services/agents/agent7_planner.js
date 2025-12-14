// AI-7: Improvement Planner Agent (stub)
const llm = require('../llm');

async function run(inputs) {
  // Combine inputs and ask LLM for prioritized plan (stubbed)
  const prompt = `Plan improvements given: ${JSON.stringify(inputs).slice(0,2000)}`;
  const res = await llm.callLLM(prompt);
  return { plan: res.text || 'no-plan-generated', raw: res.raw };
}

module.exports = { run };
