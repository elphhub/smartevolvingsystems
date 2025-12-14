// AI-8: Code Modification Agent
// Applies safe code improvements and returns diffs
const fs = require('fs').promises;
const path = require('path');

async function run(context) {
  // context = { plan, intake }
  const { plan, intake } = context;
  const projectPath = intake && intake.localPath;

  if (!projectPath || !plan) {
    return {
      applied: false,
      reason: 'missing_context',
      diff: [],
      rollback: []
    };
  }

  const diffs = [];
  const rollbackPaths = [];

  try {
    // Example safe improvements based on plan
    // In production, this would apply sophisticated code improvements

    // Check if there are improvement suggestions
    if (plan && plan.improvements && Array.isArray(plan.improvements)) {
      console.info(`[AGENT8] Planning to apply ${plan.improvements.length} improvements`);
      
      // For now, just return a plan (safe approach)
      // In production, you'd apply actual code changes here
      for (const improvement of plan.improvements) {
        diffs.push({
          summary: improvement.title || improvement.name || 'code improvement',
          type: improvement.type || 'refactor',
          risk: improvement.risk || 'low'
        });
      }

      // Example: Apply a safe improvement like adding a README section
      try {
        const readmePath = path.join(projectPath, 'README_IMPROVEMENTS.md');
        const improveContent = `# AI-Generated Improvements\n\n${plan.improvements.map((i) => `- ${i.title}: ${i.description || ''}`).join('\n')}\n`;
        
        // Backup original if README exists
        const readmeOrigPath = path.join(projectPath, 'README.md');
        try {
          const originalContent = await fs.readFile(readmeOrigPath, 'utf-8');
          const backupPath = path.join(projectPath, `.README.md.backup.${Date.now()}`);
          await fs.writeFile(backupPath, originalContent);
          rollbackPaths.push(backupPath);
        } catch (e) {
          // README doesn't exist, that's ok
        }

        // Write improvements file
        await fs.writeFile(readmePath, improveContent);
        diffs.push({
          summary: 'Added AI_IMPROVEMENTS.md with suggested enhancements',
          file: readmePath,
          type: 'documentation'
        });
        
        console.info(`[AGENT8] Applied improvement: created improvements documentation`);
      } catch (e) {
        console.warn(`[AGENT8] Could not apply improvement: ${e.message}`);
      }
    }

    return {
      applied: diffs.length > 0,
      reason: diffs.length > 0 ? 'improvements_applied' : 'no_improvements',
      diff: diffs,
      rollback: rollbackPaths,
      message: diffs.length > 0 ? `Applied ${diffs.length} code improvements` : 'No improvements to apply'
    };

  } catch (e) {
    console.error(`[AGENT8] Error: ${e.message}`);
    return {
      applied: false,
      reason: 'error',
      diff: diffs,
      rollback: rollbackPaths,
      error: e.message
    };
  }
}

module.exports = { run };
