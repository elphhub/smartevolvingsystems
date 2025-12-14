// AI-9: Review & Reporting Agent
async function run(reportInputs) {
  const { intake, scan, staticAnalysis, deps, plan, codeMod } = reportInputs || {};

  // Build executive summary
  const languages = scan?.languages || [];
  const frameworks = scan?.frameworks || [];
  const largeFiles = staticAnalysis?.largeFiles?.length || 0;
  const vulnerabilities = deps?.audit?.metadata?.vulnerabilities || {};
  const totalVulnerabilities = Object.values(vulnerabilities).reduce((a, b) => a + (b || 0), 0);
  const outdatedDeps = deps?.updates?.length || 0;
  const appliedChanges = codeMod?.diff?.length || 0;
  const improvements = (plan?.improvements || plan?.plan || []).length;

  // Generate human-readable summary
  const summaryParts = [];
  summaryParts.push(`Analyzed ${intake?.name || 'project'}`);
  if (languages.length > 0) summaryParts.push(`(${languages.join(', ')})`);

  const summary = `${summaryParts.join(' ')}. ${largeFiles} code quality issues found, ${totalVulnerabilities} security vulnerabilities, ${outdatedDeps} dependency updates recommended.`;

  // Build detailed findings
  const findings = [];

  // Project structure findings
  findings.push({
    category: 'Project Structure',
    items: [
      `Languages: ${languages.length > 0 ? languages.join(', ') : 'Not detected'}`,
      `Frameworks: ${frameworks.length > 0 ? frameworks.join(', ') : 'None detected'}`,
      `Total Files: ${scan?.files || 'Unknown'}`,
      `Total Lines: ${scan?.lines || 'Unknown'}`,
      `Tests: ${scan?.hasTests ? 'Found' : 'Not found'}`
    ]
  });

  // Code quality findings
  if (staticAnalysis) {
    const qualityItems = [];
    if (largeFiles > 0) qualityItems.push(`${largeFiles} large files (>1000 lines)`);
    const largeFns = staticAnalysis?.largeFunctions?.length || 0;
    if (largeFns > 0) qualityItems.push(`${largeFns} large functions (>50 lines)`);
    const missingErrorHandling = staticAnalysis?.missingErrorHandling?.length || 0;
    if (missingErrorHandling > 0) qualityItems.push(`${missingErrorHandling} files missing error handling`);
    if (qualityItems.length > 0) {
      findings.push({
        category: 'Code Quality',
        severity: 'medium',
        items: qualityItems
      });
    }
  }

  // Security findings
  if (deps && (totalVulnerabilities > 0 || outdatedDeps > 0)) {
    const securityItems = [];
    if (totalVulnerabilities > 0) {
      securityItems.push(`${totalVulnerabilities} security vulnerabilities detected`);
      const critical = vulnerabilities.critical || 0;
      const high = vulnerabilities.high || 0;
      if (critical > 0) securityItems.push(`  - ${critical} critical`);
      if (high > 0) securityItems.push(`  - ${high} high severity`);
    }
    if (outdatedDeps > 0) securityItems.push(`${outdatedDeps} dependencies have updates available`);
    if (deps.riskLevel) securityItems.push(`Overall risk level: ${deps.riskLevel}`);

    findings.push({
      category: 'Security & Dependencies',
      severity: deps.riskLevel === 'high' ? 'high' : deps.riskLevel === 'medium' ? 'medium' : 'low',
      items: securityItems
    });
  }

  // Recommendations
  const recommendations = [];
  if (plan?.improvements && Array.isArray(plan.improvements)) {
    const highPriority = plan.improvements.filter(i => i.priority === 'high' || i.risk === 'high');
    const mediumPriority = plan.improvements.filter(i => i.priority === 'medium' || i.risk === 'medium');
    const lowPriority = plan.improvements.filter(i => i.priority === 'low' || i.risk === 'low');

    if (highPriority.length > 0) {
      recommendations.push({
        priority: 'HIGH',
        count: highPriority.length,
        examples: highPriority.slice(0, 3).map(i => i.title || i.name)
      });
    }
    if (mediumPriority.length > 0) {
      recommendations.push({
        priority: 'MEDIUM',
        count: mediumPriority.length,
        examples: mediumPriority.slice(0, 3).map(i => i.title || i.name)
      });
    }
    if (lowPriority.length > 0) {
      recommendations.push({
        priority: 'LOW',
        count: lowPriority.length,
        examples: lowPriority.slice(0, 3).map(i => i.title || i.name)
      });
    }
  }

  // Calculate overall health score (0-100)
  let overallScore = 75; // baseline
  
  // Deduct for code quality issues
  if (largeFiles > 0) overallScore -= Math.min(10, largeFiles);
  
  // Deduct for security issues
  if (deps?.riskLevel === 'high') {
    overallScore -= 20;
  } else if (deps?.riskLevel === 'medium') {
    overallScore -= 10;
  }
  
  // Bonus for having tests
  if (scan?.hasTests) overallScore += 5;
  
  // Ensure score is within bounds
  overallScore = Math.max(0, Math.min(100, overallScore));

  return {
    summary,
    timestamp: new Date().toISOString(),
    project: {
      name: intake?.name,
      type: intake?.sourceType,
      languages: languages.length > 0 ? languages : ['Unknown'],
      frameworks: frameworks.length > 0 ? frameworks : []
    },
    findings,
    recommendations,
    applied_changes: {
      count: appliedChanges,
      improvements_available: improvements
    },
    overall_score: overallScore,
    details: reportInputs
  };
}

module.exports = { run };
