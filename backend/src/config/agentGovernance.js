/**
 * AI Agent Governance Configuration
 * 
 * Defines rules, capabilities, and constraints for each agent in the pipeline.
 * Ensures consistent behavior and prevents unauthorized skipping of agents.
 */

const agentGovernance = {
  // AI-0: Project Intake & Validation
  '0': {
    name: 'Project Intake',
    description: 'Validates project structure and prepares metadata',
    required: true,
    canSkip: false,
    canParallelize: false,
    timeout: 5000,
    retryAttempts: 3,
    inputRequirements: {
      project: 'Mongoose project document'
    },
    outputRequirements: {
      projectId: 'ObjectId',
      name: 'string',
      sourceType: 'string (github|zip|local)',
      localPath: 'string (required)'
    },
    responsibilities: [
      'Extract and validate project metadata',
      'Ensure localPath is accessible',
      'Initialize agentsStatus map',
      'Validate source type and structure'
    ],
    canImplement: [
      'Project metadata extraction',
      'File system validation',
      'Directory structure analysis'
    ],
    cannotImplement: [
      'Code analysis',
      'Security scanning',
      'External API calls (except file access)'
    ],
    requiresApiKey: false,
    requiresTools: ['fs', 'path'],
    dependencies: ['none']
  },

  // AI-1: Project Scanner
  '1': {
    name: 'Project Scanner',
    description: 'Detects programming languages, frameworks, and project structure',
    required: true,
    canSkip: false,
    canParallelize: false,
    timeout: 15000,
    retryAttempts: 2,
    inputRequirements: {
      intake: 'Output from Agent 0 with localPath'
    },
    outputRequirements: {
      languages: 'array[string]',
      frameworks: 'array[string]',
      hasTests: 'boolean',
      files: 'number',
      lines: 'number'
    },
    responsibilities: [
      'Identify all programming languages in project',
      'Detect frameworks and libraries',
      'Count files and lines of code',
      'Check for test files',
      'Handle nested project structures'
    ],
    canImplement: [
      'File extension analysis',
      'Dependency file parsing (package.json, requirements.txt, etc)',
      'Framework detection',
      'Directory structure analysis'
    ],
    cannotImplement: [
      'Code quality analysis',
      'Security scanning',
      'Making modifications to project',
      'External API calls'
    ],
    requiresApiKey: false,
    requiresTools: ['fs', 'path', 'node-gyp (optional)'],
    dependencies: ['0']
  },

  // AI-2: Static Code Analysis
  '2': {
    name: 'Static Code Analysis',
    description: 'Analyzes code structure for quality issues across all supported languages',
    required: true,
    canSkip: false,
    canParallelize: true,
    timeout: 30000,
    retryAttempts: 1,
    inputRequirements: {
      intake: 'Output from Agent 0 with localPath'
    },
    outputRequirements: {
      largeFiles: 'array[{file, lines, size_mb}]',
      largeFunctions: 'array[{file, function, startLine, length}]',
      missingErrorHandling: 'array[{file, reason}]',
      by_language: 'array[{language, count, total_lines}]',
      complexity_issues: 'array[{type, file, description}]',
      filesAnalyzed: 'number'
    },
    responsibilities: [
      'Scan all supported languages (JS, Python, Java, Go, Ruby, PHP)',
      'Identify large files (>1000 lines)',
      'Detect large functions (>50 lines)',
      'Flag missing error handling',
      'Measure code metrics by language'
    ],
    canImplement: [
      'File scanning for multiple languages',
      'Complexity metrics',
      'Pattern detection (async/await, try/catch, etc)',
      'Language-specific analysis'
    ],
    cannotImplement: [
      'Making code modifications',
      'Running tests',
      'Security scanning (that\'s agent 3)',
      'External API calls'
    ],
    requiresApiKey: false,
    requiresTools: ['fs', 'path', 'regex'],
    dependencies: ['0', '1'],
    languagesSupported: ['JavaScript', 'TypeScript', 'Python', 'Java', 'Go', 'Ruby', 'PHP']
  },

  // AI-3: Dependency & Security Audit
  '3': {
    name: 'Dependency & Security Audit',
    description: 'Audits dependencies and identifies security vulnerabilities across languages',
    required: true,
    canSkip: false,
    canParallelize: true,
    timeout: 60000,
    retryAttempts: 1,
    inputRequirements: {
      intake: 'Output from Agent 0 with localPath'
    },
    outputRequirements: {
      language: 'string (python|javascript|java)',
      audit: 'object (tool-specific audit results)',
      outdated: 'array[{name, current, wanted, latest}]',
      updates: 'array[{name, from, to}]',
      riskLevel: 'string (low|medium|high)',
      pythonAudit: 'object (optional, for Python projects)'
    },
    responsibilities: [
      'Run language-specific dependency audits',
      'Identify outdated packages',
      'Detect security vulnerabilities',
      'Determine overall risk level',
      'Support multiple languages and package managers'
    ],
    canImplement: [
      'npm audit (for JavaScript)',
      'pip-audit / safety check (for Python)',
      'Maven dependency check (for Java)',
      'Bundler audit (for Ruby)',
      'Composer audit (for PHP)'
    ],
    cannotImplement: [
      'Installing or updating packages',
      'Making code changes',
      'Code quality analysis (that\'s agent 2)',
      'Collecting runtime feedback'
    ],
    requiresApiKey: false,
    requiresTools: ['child_process', 'npm', 'pip-audit (optional)', 'safety (optional)'],
    dependencies: ['0', '1'],
    languagesSupported: ['JavaScript', 'Python', 'Java', 'Ruby', 'PHP', 'Go']
  },

  // AI-4: Instrumentation Injection (Optional)
  '4': {
    name: 'Instrumentation Injection',
    description: 'Optionally injects telemetry/monitoring middleware into project',
    required: false,
    canSkip: true,
    skipCondition: '!project.enableTelemetry',
    canParallelize: false,
    timeout: 10000,
    retryAttempts: 1,
    inputRequirements: {
      intake: 'Output from Agent 0',
      options: '{enable: boolean}'
    },
    outputRequirements: {
      applied: 'boolean',
      reason: 'string (consent_required|applied|error)',
      filesAdded: 'array[string]',
      notes: 'string'
    },
    responsibilities: [
      'Check user consent for instrumentation',
      'Inject safe telemetry code if approved',
      'Document what was instrumented',
      'Provide rollback information'
    ],
    canImplement: [
      'Adding monitoring/telemetry files',
      'Injecting middleware code',
      'Creating instrumentation configuration'
    ],
    cannotImplement: [
      'Making breaking changes',
      'Changing business logic',
      'Making modifications without consent',
      'Collecting data without express permission'
    ],
    requiresApiKey: false,
    requiresTools: ['fs', 'path'],
    dependencies: ['0'],
    mustHaveConsent: true
  },

  // AI-5: Feedback Collector
  '5': {
    name: 'Runtime Feedback Collector',
    description: 'Aggregates runtime feedback and telemetry data from database',
    required: true,
    canSkip: false,
    canParallelize: true,
    timeout: 10000,
    retryAttempts: 2,
    inputRequirements: {
      projectId: 'Mongoose ObjectId'
    },
    outputRequirements: {
      summary: 'object with counts {ERROR, PERFORMANCE, USAGE, SUGGESTION}',
      total: 'number (count of feedback items)',
      feedback_items: 'array[FeedbackInsight documents]',
      has_data: 'boolean',
      note: 'string (optional, explanation if no data)'
    },
    responsibilities: [
      'Query FeedbackInsight database for project feedback',
      'Categorize feedback by type',
      'Handle projects with no feedback gracefully',
      'Aggregate statistics'
    ],
    canImplement: [
      'Database queries for feedback',
      'Data aggregation and counting',
      'Categorization logic'
    ],
    cannotImplement: [
      'Collecting new feedback (that\'s instrumentation)',
      'Making code changes',
      'Generating insights (that\'s agent 6)'
    ],
    requiresApiKey: false,
    requiresTools: ['mongoose', 'FeedbackInsight model'],
    dependencies: ['0'],
    canReadFromDatabase: true
  },

  // AI-6: Feedback Analysis
  '6': {
    name: 'Feedback Analysis',
    description: 'Analyzes feedback patterns and generates actionable insights',
    required: true,
    canSkip: false,
    canParallelize: true,
    timeout: 10000,
    retryAttempts: 1,
    inputRequirements: {
      feedbackSummary: 'Output from Agent 5'
    },
    outputRequirements: {
      0: {
        issue: 'string (description of issue or feedback category)',
        category: 'string',
        priority: 'string (Low|Medium|High)',
        suggestion: 'string (action to take)'
      }
    },
    responsibilities: [
      'Analyze feedback patterns',
      'Generate insights from data',
      'Provide recommendations',
      'Prioritize issues by severity'
    ],
    canImplement: [
      'Pattern detection from feedback',
      'Insight generation',
      'Priority ranking',
      'Recommendation creation'
    ],
    cannotImplement: [
      'Collecting feedback',
      'Making code changes',
      'Using external APIs for analysis'
    ],
    requiresApiKey: false,
    requiresTools: ['analysis logic'],
    dependencies: ['5'],
    gracefullyHandlesEmptyData: true
  },

  // AI-7: Improvement Planner
  '7': {
    name: 'Improvement Planner',
    description: 'Creates prioritized plan for code improvements using LLM',
    required: true,
    canSkip: false,
    canParallelize: false,
    timeout: 30000,
    retryAttempts: 2,
    inputRequirements: {
      intake: 'From Agent 0',
      scan: 'From Agent 1',
      staticAnalysis: 'From Agent 2',
      deps: 'From Agent 3',
      feedbackSummary: 'From Agent 5',
      feedbackInsights: 'From Agent 6'
    },
    outputRequirements: {
      plan: 'string or structured object',
      improvements: 'array[{title, type, risk, description}]',
      priorities: 'ordered by importance',
      raw: 'raw LLM response for debugging'
    },
    responsibilities: [
      'Synthesize all analysis data',
      'Use LLM to generate improvement plan',
      'Prioritize improvements by impact and risk',
      'Create structured improvement list'
    ],
    canImplement: [
      'LLM-based planning',
      'Improvement prioritization',
      'Plan synthesis from multiple sources'
    ],
    cannotImplement: [
      'Modifying code directly',
      'Implementing improvements (that\'s agent 8)',
      'Making decisions without analysis data'
    ],
    requiresApiKey: 'optional (uses stub if not provided)',
    requiresTools: ['llm', 'json parsing'],
    dependencies: ['1', '2', '3', '5', '6'],
    usesLLM: true,
    llmModel: 'process.env.AI_MODEL || gpt-4o-mini'
  },

  // AI-8: Code Modifier
  '8': {
    name: 'Code Modification & Improvement Application',
    description: 'Applies safe, documented code improvements to project',
    required: true,
    canSkip: true,
    skipCondition: '!plan || !plan.improvements || plan.improvements.length === 0',
    canParallelize: false,
    timeout: 30000,
    retryAttempts: 1,
    inputRequirements: {
      plan: 'Output from Agent 7 with improvements',
      intake: 'From Agent 0 with localPath'
    },
    outputRequirements: {
      applied: 'boolean',
      reason: 'string',
      diff: 'array[{summary, file, type, risk, description}]',
      rollback: 'array[file paths for rollback]',
      message: 'string',
      improvements_count: 'number (from plan)',
      applied_count: 'number (actually applied)'
    },
    responsibilities: [
      'Apply safe, low-risk improvements',
      'Create documentation of improvements',
      'Generate detailed diffs',
      'Provide rollback capability',
      'Track what was changed'
    ],
    canImplement: [
      'Adding documentation files',
      'Creating analysis metadata files',
      'Applying safe improvements with clear rollback',
      'Generating structured diffs'
    ],
    cannotImplement: [
      'Risky code transformations without review',
      'Changing business logic without plan',
      'Modifying files without tracking diffs',
      'Skipping safer improvements'
    ],
    requiresApiKey: false,
    requiresTools: ['fs', 'path'],
    dependencies: ['7', '0'],
    mustProvideRollback: true,
    improvementTypes: ['documentation', 'metadata', 'configuration', 'safe-refactor'],
    riskLevels: ['low', 'medium', 'high'],
    lowRiskOnly: true
  },

  // AI-9: Reviewer & Final Report
  '9': {
    name: 'Reviewer & Final Report Generation',
    description: 'Synthesizes all analysis into comprehensive final report',
    required: true,
    canSkip: false,
    canParallelize: false,
    timeout: 15000,
    retryAttempts: 1,
    inputRequirements: {
      intake: 'From Agent 0',
      scan: 'From Agent 1',
      staticAnalysis: 'From Agent 2',
      deps: 'From Agent 3',
      plan: 'From Agent 7',
      codeMod: 'From Agent 8'
    },
    outputRequirements: {
      summary: 'string (1-2 sentence summary)',
      project: '{name, languages, frameworks}',
      findings: 'array[categorized findings]',
      recommendations: 'array[{priority, count, examples}]',
      applied_changes: '{count, improvements_available}',
      overall_score: 'number (0-100)',
      timestamp: 'ISO string'
    },
    responsibilities: [
      'Synthesize all agent findings',
      'Generate human-readable summary',
      'Calculate overall health score',
      'Create actionable recommendations',
      'Provide detailed findings by category'
    ],
    canImplement: [
      'Report generation and synthesis',
      'Score calculation',
      'Finding categorization',
      'Recommendation creation'
    ],
    cannotImplement: [
      'Making code changes',
      'Collecting new data',
      'Running analysis (already done)',
      'Making final decisions'
    ],
    requiresApiKey: false,
    requiresTools: ['analysis logic', 'json formatting'],
    dependencies: ['0', '1', '2', '3', '7', '8'],
    scoringMetrics: [
      'Code quality',
      'Security level',
      'Performance',
      'Test coverage',
      'Documentation'
    ]
  }
};

/**
 * Validation rules for the entire pipeline
 */
const pipelineRules = {
  // Execution order is strict unless explicitly parallelizable
  strictOrdering: true,

  // All required agents must execute
  allRequiredMustExecute: true,

  // Optional agents can be skipped ONLY if their skip condition is met
  skipOnlyIfConditionMet: true,

  // Timeouts per agent should be respected
  enforceTimeouts: true,

  // Each agent must validate its inputs before executing
  validateInputs: true,

  // Each agent must validate its outputs before returning
  validateOutputs: true,

  // No agent can depend on data from non-immediate predecessors
  noSkippingDependencies: true,

  // All status transitions must be recorded
  recordAllStatuses: true,

  // Agents cannot modify project documents without saving
  noUncommittedChanges: true,

  // Maximum retry attempts per agent
  maxRetries: 3,

  // Overall pipeline timeout
  pipelineTimeout: 600000, // 10 minutes
};

/**
 * API Key Requirements
 */
const apiKeyRequirements = {
  AI_API_KEY: {
    description: 'API key for LLM provider (optional for MVP)',
    required: false,
    agents: ['7'], // Only Agent 7 uses LLM
    provider: 'OpenAI (configurable)',
    format: 'string (Bearer token)',
    examples: ['sk-...', 'sk-proj-...'],
    fallback: 'Returns LLM_STUB_RESPONSE if not provided'
  },
  AI_API_URL: {
    description: 'URL for LLM API endpoint',
    required: false,
    agents: ['7'],
    default: 'https://api.openai.com/v1/chat/completions',
    format: 'url',
    fallback: 'Uses default OpenAI endpoint'
  },
  AI_MODEL: {
    description: 'LLM model name',
    required: false,
    agents: ['7'],
    default: 'gpt-4o-mini',
    format: 'string',
    examples: ['gpt-4o-mini', 'gpt-4', 'claude-3-opus', 'llama-2']
  },
  AI_RATE_LIMIT_CAPACITY: {
    description: 'LLM rate limiter token bucket capacity',
    required: false,
    agents: ['7'],
    default: 5,
    format: 'number',
    purpose: 'Prevent API quota exhaustion'
  },
  AI_RATE_LIMIT_RPS: {
    description: 'LLM rate limiter refill rate (tokens per second)',
    required: false,
    agents: ['7'],
    default: 1,
    format: 'number',
    purpose: 'Control request frequency'
  }
};

/**
 * Helper function to get agent config
 */
function getAgentConfig(agentId) {
  return agentGovernance[String(agentId)];
}

/**
 * Helper function to check if agent can skip
 */
function canAgentSkip(agentId, projectConfig) {
  const config = getAgentConfig(agentId);
  if (!config) return false;
  if (!config.canSkip) return false;
  if (!config.skipCondition) return true;

  // Evaluate skip condition
  try {
    // eslint-disable-next-line no-eval
    return eval(config.skipCondition.replace(/project\./g, '(projectConfig.)'));
  } catch (e) {
    console.warn(`[GOVERNANCE] Could not evaluate skip condition for agent ${agentId}: ${e.message}`);
    return false;
  }
}

/**
 * Helper to get all required agents
 */
function getRequiredAgents() {
  return Object.entries(agentGovernance)
    .filter(([_, config]) => config.required)
    .map(([id, _]) => parseInt(id));
}

/**
 * Helper to validate agent output
 */
function validateAgentOutput(agentId, output) {
  const config = getAgentConfig(agentId);
  if (!config || !config.outputRequirements) return { valid: true };

  const errors = [];
  const requirements = config.outputRequirements;

  // Simple type checking for required fields
  for (const [field, requirement] of Object.entries(requirements)) {
    if (!output.hasOwnProperty(field)) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings: []
  };
}

module.exports = {
  agentGovernance,
  pipelineRules,
  apiKeyRequirements,
  getAgentConfig,
  canAgentSkip,
  getRequiredAgents,
  validateAgentOutput
};
