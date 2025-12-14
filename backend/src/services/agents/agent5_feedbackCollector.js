// AI-5: Runtime Feedback Collector Agent
const FeedbackInsight = require('../../models/FeedbackInsight');

async function run(projectId) {
  // projectId should be provided to fetch real feedback from database
  const counts = { ERROR: 0, PERFORMANCE: 0, USAGE: 0, SUGGESTION: 0 };
  let feedback = [];

  try {
    if (projectId) {
      // Query real feedback from database for this project
      feedback = await FeedbackInsight.find({ projectId }).lean();
      console.info(`[AGENT5] Found ${feedback.length} feedback items for project ${projectId}`);
      
      // Aggregate by type/priority
      feedback.forEach((item) => {
        const priority = item.priority || 'Low';
        const issue = item.issue || '';
        
        // Simple categorization by keywords
        if (issue.toLowerCase().includes('error') || issue.toLowerCase().includes('exception')) {
          counts.ERROR++;
        } else if (issue.toLowerCase().includes('slow') || issue.toLowerCase().includes('performance') || issue.toLowerCase().includes('timeout')) {
          counts.PERFORMANCE++;
        } else if (issue.toLowerCase().includes('usage') || issue.toLowerCase().includes('feature')) {
          counts.USAGE++;
        } else {
          counts.SUGGESTION++;
        }
      });
    } else {
      console.info('[AGENT5] No projectId provided - no live feedback available for new projects');
    }
  } catch (e) {
    console.error(`[AGENT5] Error fetching feedback: ${e.message}`);
  }

  return {
    summary: counts,
    total: feedback.length,
    feedback_items: feedback,
    has_data: feedback.length > 0,
    note: feedback.length === 0 ? 'No runtime feedback available yet - feedback requires instrumentation and live data' : undefined
  };
}

module.exports = { run };
