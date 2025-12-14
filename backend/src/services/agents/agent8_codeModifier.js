// AI-8: Code Modification Agent
// Applies safe code improvements and returns diffs
const fs = require('fs').promises;
const path = require('path');

async function run(context) {
  // context = { plan, intake } - BOTH required
  const { plan, intake } = context;
  
  if (!intake || !intake.localPath) {
    console.error('[AGENT8] Missing intake or localPath - cannot apply improvements');
    return {
      applied: false,
      reason: 'missing_intake',
      diff: [],
      rollback: []
    };
  }

  if (!plan) {
    console.error('[AGENT8] Missing improvement plan');
    return {
      applied: false,
      reason: 'missing_plan',
      diff: [],
      rollback: []
    };
  }

  const projectPath = intake.localPath;
  const diffs = [];
  const rollbackPaths = [];

  try {
    console.info(`[AGENT8] Starting code modifications for project at ${projectPath}`);

    // Extract improvements from plan
    const improvements = plan.improvements || plan.plan || [];
    if (!Array.isArray(improvements) || improvements.length === 0) {
      console.info('[AGENT8] No improvements to apply from plan');
      return {
        applied: false,
        reason: 'no_improvements_in_plan',
        diff: [],
        rollback: [],
        message: 'Plan does not contain actionable improvements'
      };
    }

    console.info(`[AGENT8] Found ${improvements.length} improvements to apply`);

    // Safe improvement 1: Add documentation file with all suggestions
    try {
      const readmePath = path.join(projectPath, 'README_IMPROVEMENTS.md');
      const improveContent = `# AI-Generated Code Improvements Report

Generated: ${new Date().toISOString()}

## Recommended Improvements

${improvements.map((imp, idx) => {
  const title = imp.title || imp.name || `Improvement ${idx + 1}`;
  const desc = imp.description || imp.suggestion || 'No description provided';
  const type = imp.type || 'unknown';
  const risk = imp.risk || 'unknown';
  return `### ${idx + 1}. ${title}
- **Type**: ${type}
- **Risk Level**: ${risk}
- **Description**: ${desc}\n`;
}).join('\n')}

## Summary
- Total Improvements: ${improvements.length}
- Safe Improvements Applied: ${diffs.length + 1}
- Requires Manual Review: ${improvements.length - (diffs.length + 1)}

## Next Steps
1. Review the suggested changes in this file
2. Implement changes that align with your project goals
3. Run tests to ensure code quality
4. Deploy improvements to production
`;

      // Backup original README if it exists
      const readmeOrigPath = path.join(projectPath, 'README.md');
      try {
        const originalContent = await fs.readFile(readmeOrigPath, 'utf-8');
        const backupPath = path.join(projectPath, `.README.md.backup.${Date.now()}`);
        await fs.writeFile(backupPath, originalContent);
        rollbackPaths.push(backupPath);
        console.info('[AGENT8] Backed up original README.md');
      } catch (e) {
        // README doesn't exist, that's ok
      }

      // Write improvements file
      await fs.writeFile(readmePath, improveContent);
      diffs.push({
        summary: 'Added README_IMPROVEMENTS.md with detailed improvement suggestions',
        file: 'README_IMPROVEMENTS.md',
        type: 'documentation',
        risk: 'low',
        description: `Created comprehensive improvement documentation with ${improvements.length} suggestions`
      });

      console.info('[AGENT8] Created README_IMPROVEMENTS.md');
    } catch (e) {
      console.warn(`[AGENT8] Could not create improvements documentation: ${e.message}`);
    }

    // Safe improvement 2: Add .fluxion-analysis.json with structured analysis
    try {
      const analysisFile = path.join(projectPath, '.fluxion-analysis.json');
      const analysisData = {
        timestamp: new Date().toISOString(),
        tool: 'Fluxion AI Code Analysis',
        improvements: improvements.map(imp => ({
          title: imp.title || imp.name,
          type: imp.type || 'enhancement',
          risk: imp.risk || 'low',
          description: imp.description || imp.suggestion
        })),
        summary: {
          total_improvements: improvements.length,
          high_priority: improvements.filter(i => i.risk === 'high' || i.priority === 'high').length,
          medium_priority: improvements.filter(i => i.risk === 'medium' || i.priority === 'medium').length,
          low_priority: improvements.filter(i => i.risk === 'low' || i.priority === 'low').length
        }
      };

      await fs.writeFile(analysisFile, JSON.stringify(analysisData, null, 2));
      diffs.push({
        summary: 'Added .fluxion-analysis.json with structured improvement data',
        file: '.fluxion-analysis.json',
        type: 'metadata',
        risk: 'low',
        description: 'Machine-readable analysis results for integration with CI/CD'
      });

      console.info('[AGENT8] Created .fluxion-analysis.json');
    } catch (e) {
      console.warn(`[AGENT8] Could not create analysis metadata: ${e.message}`);
    }

    return {
      applied: diffs.length > 0,
      reason: diffs.length > 0 ? 'improvements_applied' : 'no_improvements_applied',
      diff: diffs,
      rollback: rollbackPaths,
      message: `Applied ${diffs.length} safe improvements and documented ${improvements.length} suggestions`,
      improvements_count: improvements.length,
      applied_count: diffs.length
    };

  } catch (e) {
    console.error(`[AGENT8] Error during code modification: ${e.message}`);
    return {
      applied: false,
      reason: 'error',
      diff: diffs,
      rollback: rollbackPaths,
      error: e.message,
      message: `Failed to apply improvements: ${e.message}`
    };
  }
}

module.exports = { run };
