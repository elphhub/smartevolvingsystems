// AI-6: Feedback Analysis Agent
async function run(feedbackSummary) {
  // feedbackSummary should come from agent5 with actual data
  const { summary, feedback_items, has_data, note } = feedbackSummary || {};

  // If no feedback data, return explanation
  if (!has_data) {
    return [{
      issue: 'No runtime feedback available',
      category: 'information',
      priority: 'Low',
      suggestion: 'Enable instrumentation and run your application to collect runtime feedback. Feedback data will be analyzed in future runs.'
    }];
  }

  const insights = [];

  // Analyze error patterns
  if (summary?.ERROR > 0) {
    insights.push({
      issue: `${summary.ERROR} error events detected`,
      category: 'error_handling',
      priority: 'High',
      suggestion: 'Review error logs and implement additional error handling for critical paths'
    });
  }

  // Analyze performance issues
  if (summary?.PERFORMANCE > 0) {
    insights.push({
      issue: `${summary.PERFORMANCE} performance/timeout issues detected`,
      category: 'performance',
      priority: 'High',
      suggestion: 'Profile code for bottlenecks. Consider caching, database indexes, or async operations'
    });
  }

  // Analyze usage patterns
  if (summary?.USAGE > 0) {
    insights.push({
      issue: `${summary.USAGE} usage/feature requests detected`,
      category: 'features',
      priority: 'Medium',
      suggestion: 'Review user feature requests and prioritize enhancements'
    });
  }

  // Analyze general suggestions
  if (summary?.SUGGESTION > 0) {
    insights.push({
      issue: `${summary.SUGGESTION} general suggestions provided`,
      category: 'improvements',
      priority: 'Low',
      suggestion: 'Review feedback items for optimization opportunities'
    });
  }

  // If we have specific feedback items, analyze top issues
  if (feedback_items && feedback_items.length > 0) {
    // Group by priority and find top issues
    const highPriority = feedback_items.filter(f => f.priority === 'High').slice(0, 2);
    const mediumPriority = feedback_items.filter(f => f.priority === 'Medium').slice(0, 2);

    if (highPriority.length > 0) {
      highPriority.forEach((item) => {
        insights.push({
          issue: item.issue,
          category: 'reported_issue',
          priority: 'High',
          suggestion: item.suggestion || 'Address this high-priority issue'
        });
      });
    }

    if (mediumPriority.length > 0 && insights.length < 5) {
      mediumPriority.forEach((item) => {
        insights.push({
          issue: item.issue,
          category: 'reported_issue',
          priority: 'Medium',
          suggestion: item.suggestion || 'Consider addressing this issue'
        });
      });
    }
  }

  // If we have insights, return them; otherwise return a note about lack of data
  return insights.length > 0 ? insights : [{
    issue: 'Minimal feedback data',
    category: 'information',
    priority: 'Low',
    suggestion: 'Collect more runtime data to generate actionable insights'
  }];
}

module.exports = { run };
