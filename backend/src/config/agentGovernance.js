/**
 * AI Agent Governance Configuration - Version 2
 * 
 * CRITICAL: ALL agents now require AI_API_KEY for execution
 * 
 * Each agent:
 * - Uses LLM for intelligent decision-making
 * - Must follow rules defined in backend/src/rules/
 * - Must pass standards defined in backend/src/rules/code-standards.json
 * - Cannot exceed defined capabilities and constraints
 * - Reports execution status and decisions
 */

const fs = require('fs');
const path = require('path');

// Load rules from external files
let agentRules = {};
let codeStandards = {};

try {
  const rulesPath = path.join(__dirname, '..', 'rules', 'agent-rules.json');
  const standardsPath = path.join(__dirname, '..', 'rules', 'code-standards.json');
  
  agentRules = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
  codeStandards = JSON.parse(fs.readFileSync(standardsPath, 'utf8'));
} catch (error) {
  console.error('Warning: Could not load rules files:', error.message);
}

const agentGovernance = {
  /**
   * CRITICAL REQUIREMENT: All agents require valid AI_API_KEY
   */
  globalRequirements: {
    apiKeyRequired: true,
    apiKeyEnvironmentVariable: 'AI_API_KEY',
    apiKeyValidation: 'Must be checked before agent execution',
    apiKeyFailureAction: 'Terminate immediately - no fallback',
    rateLimiting: {
      enabled: true,
      capacity: process.env.AI_RATE_LIMIT_CAPACITY || 100,
      rps: process.env.AI_RATE_LIMIT_RPS || 10
    },
    rulesLoading: 'Dynamic loading from backend/src/rules/',
    standardsEnforcement: 'Mandatory - blocks if violated'
  },

  // AI-0: Project Intake & Validation
  '0': {
    name: 'Project Intake & Validation',
    description: 'Analyzes project structure and prepares metadata',
    agentNumber: 0,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'High - Analyzes project metadata and structure',
    maxTokens: 2000,
    rulesFile: 'agent-rules.json -> agent_0_intake',
    rules: agentRules.agent_0_intake || {},
    timeout: 5000,
    retryAttempts: 3,
    inputRequirements: {
      project: 'Project document with metadata',
      localPath: 'Valid filesystem path to project'
    },
    outputRequirements: {
      projectId: 'string',
      name: 'string',
      localPath: 'string',
      sourceType: 'string'
    }
  },

  // AI-1: Project Scanner
  '1': {
    name: 'Code Scanner',
    description: 'Detects languages, frameworks, and project structure',
    agentNumber: 1,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'High - Categorizes languages and frameworks',
    maxTokens: 4000,
    rulesFile: 'agent-rules.json -> agent_1_scanner',
    rules: agentRules.agent_1_scanner || {},
    timeout: 15000,
    retryAttempts: 2,
    inputRequirements: {
      localPath: 'Valid project path from Agent 0'
    },
    outputRequirements: {
      languages: 'array[string]',
      frameworks: 'array[string]',
      files: 'number',
      lines: 'number'
    }
  },

  // AI-2: Static Code Analysis
  '2': {
    name: 'Static Code Analysis',
    description: 'Analyzes code quality across all languages',
    agentNumber: 2,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'High - Identifies patterns and code smells',
    maxTokens: 8000,
    rulesFile: 'agent-rules.json -> agent_2_static_analysis',
    rules: agentRules.agent_2_static_analysis || {},
    timeout: 30000,
    retryAttempts: 1,
    inputRequirements: {
      languages: 'array[string] from Agent 1'
    },
    outputRequirements: {
      issues: 'array with severity, file, line, message'
    }
  },

  // AI-3: Dependency Analyzer
  '3': {
    name: 'Dependency Analyzer',
    description: 'Analyzes dependencies and security vulnerabilities',
    agentNumber: 3,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'Medium - Analyzes vulnerability patterns',
    maxTokens: 6000,
    rulesFile: 'agent-rules.json -> agent_3_dependencies',
    rules: agentRules.agent_3_dependencies || {},
    timeout: 20000,
    retryAttempts: 2,
    inputRequirements: {
      languages: 'array[string] from Agent 1'
    },
    outputRequirements: {
      dependencies: 'array with name, version, vulnerability',
      vulnerabilities: 'array with CVE, severity, fix'
    }
  },

  // AI-4: Instrumentation & Telemetry
  '4': {
    name: 'Instrumentation & Telemetry',
    description: 'Suggests logging and monitoring instrumentation',
    agentNumber: 4,
    required: true,
    canSkip: 'Only if project.enableTelemetry === false',
    skipAuthorizationLevel: 'Optional',
    requiresApiKey: true,
    llmUsage: 'Medium - Suggests instrumentation points',
    maxTokens: 5000,
    rulesFile: 'agent-rules.json -> agent_4_instrumentation',
    rules: agentRules.agent_4_instrumentation || {},
    timeout: 10000,
    inputRequirements: {
      languages: 'array[string] from Agent 1'
    },
    outputRequirements: {
      recommendations: 'array with type, location, code'
    }
  },

  // AI-5: Feedback Loop & Analysis
  '5': {
    name: 'Feedback Loop & Analysis',
    description: 'Synthesizes feedback patterns into insights',
    agentNumber: 5,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'High - Synthesizes feedback patterns',
    maxTokens: 5000,
    rulesFile: 'agent-rules.json -> agent_5_feedback_loop',
    rules: agentRules.agent_5_feedback_loop || {},
    timeout: 10000,
    inputRequirements: {
      projectId: 'string from Agent 0'
    },
    outputRequirements: {
      themes: 'array with frequency, priority',
      improvements: 'array with impact assessment'
    }
  },

  // AI-6: Complex Analysis & Planning
  '6': {
    name: 'Complex Analysis & Planning',
    description: 'Synthesizes all data into improvement roadmap',
    agentNumber: 6,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'High - Synthesizes all agent findings',
    maxTokens: 10000,
    rulesFile: 'agent-rules.json -> agent_6_analysis',
    rules: agentRules.agent_6_analysis || {},
    timeout: 20000,
    inputRequirements: {
      agentResults: 'Results from Agents 0-5'
    },
    outputRequirements: {
      roadmap: 'structured plan with phases',
      risks: 'array with mitigation'
    }
  },

  // AI-7: AI Planner & Strategy
  '7': {
    name: 'AI Planner & Strategy',
    description: 'Creates detailed implementation specifications',
    agentNumber: 7,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'VERY HIGH - Creates specs and strategies',
    maxTokens: 12000,
    rulesFile: 'agent-rules.json -> agent_7_planner',
    rules: agentRules.agent_7_planner || {},
    timeout: 30000,
    inputRequirements: {
      roadmap: 'from Agent 6'
    },
    outputRequirements: {
      specifications: 'detailed implementation specs',
      templates: 'code templates and examples'
    }
  },

  // AI-8: Code Modification & Automation
  '8': {
    name: 'Code Modification & Automation',
    description: 'Generates improved code and applies fixes',
    agentNumber: 8,
    required: true,
    canSkip: 'Only if project.skipCodeMod === true',
    skipAuthorizationLevel: 'Optional',
    requiresApiKey: true,
    llmUsage: 'VERY HIGH - Generates all code changes',
    maxTokens: 15000,
    rulesFile: 'agent-rules.json -> agent_8_codemod',
    rules: agentRules.agent_8_codemod || {},
    standardsFile: 'code-standards.json',
    standards: codeStandards,
    timeout: 60000,
    criticalConstraints: [
      'MUST pass all code standards',
      'MUST maintain backward compatibility',
      'MUST include comprehensive tests',
      'MUST follow project code style',
      'MUST commit only to test branch'
    ],
    inputRequirements: {
      specifications: 'from Agent 7'
    },
    outputRequirements: {
      commits: 'array of git commits',
      testCoverage: '>= 80%',
      lintingStatus: 'pass'
    }
  },

  // AI-9: Code Reviewer & QA
  '9': {
    name: 'Code Reviewer & Quality Assurance',
    description: 'Reviews all changes against standards and blocks if issues',
    agentNumber: 9,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'High - Comprehensive code review',
    maxTokens: 10000,
    rulesFile: 'agent-rules.json -> agent_9_reviewer',
    rules: agentRules.agent_9_reviewer || {},
    standardsFile: 'code-standards.json',
    standards: codeStandards,
    timeout: 30000,
    blockingRequirements: [
      'All tests must pass',
      'Code coverage >= 80%',
      'No linting errors',
      'No security issues',
      'Backward compatibility maintained'
    ],
    inputRequirements: {
      code: 'Generated code from Agent 8'
    },
    outputRequirements: {
      approved: 'boolean - CRITICAL: blocks if false',
      blockers: 'array - CRITICAL: blocks deployment if non-empty',
      review: 'detailed review report'
    }
  },

  // AI-10: Deployment & Platform Integration
  '10': {
    name: 'Deployment & Platform Integration',
    description: 'Deploys to staging, monitors health, manages secrets',
    agentNumber: 10,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'Medium - Deployment decisions and monitoring',
    maxTokens: 8000,
    rulesFile: 'agent-rules.json -> agent_10_deployment',
    rules: agentRules.agent_10_deployment || {},
    timeout: 120000,
    deploymentTargets: ['staging', 'production'],
    stagingRequired: true,
    productionRequiresApproval: true,
    secretsManagement: {
      required: true,
      methods: ['AWS Secrets Manager', 'GitHub Secrets', 'Vault'],
      neverLog: true
    },
    inputRequirements: {
      testsPassed: 'true - CRITICAL',
      reviewApproved: 'true - CRITICAL',
      buildArtifacts: 'compiled code ready for deployment'
    },
    outputRequirements: {
      deploymentStatus: 'success | failed',
      health: 'detailed health metrics',
      monitoring: 'enabled and configured'
    }
  },

  // AI-11: Merge Manager & Main Branch Integration
  '11': {
    name: 'Merge Manager & Main Branch Integration',
    description: 'Merges test branch to main after all approvals',
    agentNumber: 11,
    required: true,
    canSkip: false,
    requiresApiKey: true,
    llmUsage: 'Medium - Final merge validation',
    maxTokens: 8000,
    rulesFile: 'agent-rules.json -> agent_11_merge',
    rules: agentRules.agent_11_merge || {},
    timeout: 30000,
    mergePrerequisites: [
      'Agent 9 approved',
      'Agent 10 deployment successful',
      'All tests passed',
      'Code standards met'
    ],
    gitOperations: {
      canCreatePR: true,
      canMergePR: true,
      canCreateTags: true,
      canUpdateReleaseNotes: true,
      targetBranch: 'main',
      sourceBranch: 'test'
    },
    inputRequirements: {
      agent9Review: 'approval required',
      agent10Deployment: 'must be successful'
    },
    outputRequirements: {
      prNumber: 'GitHub PR number',
      mergeCommit: 'git commit SHA',
      releaseVersion: 'semantic version tag'
    }
  },

  /**
   * Execution Rules for All Agents
   */
  executionRules: {
    apiKeyValidation: {
      check: 'before_each_agent',
      requirement: 'AI_API_KEY must be non-empty and valid',
      onMissing: 'FAIL_IMMEDIATELY - no fallback',
      onInvalid: 'FAIL_IMMEDIATELY - no retry'
    },
    rulesLoading: {
      source: 'backend/src/rules/',
      format: 'JSON',
      required: true,
      onMissing: 'FAIL_WITH_ERROR'
    },
    standardsEnforcement: {
      source: 'backend/src/rules/code-standards.json',
      format: 'JSON',
      enforcedAt: ['Agent 8 (CodeMod)', 'Agent 9 (Review)', 'Agent 10 (Deploy)'],
      blocking: true
    },
    agentOrdering: {
      strict: true,
      order: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      skippingAllowed: 'ONLY if explicitly authorized in rules',
      noParallelization: 'Unless explicitly allowed in agent config'
    },
    branching: {
      allChangesOn: 'test branch',
      neverOnMain: true,
      mergeOnlyVia: 'Agent 11 after all approvals'
    }
  },

  /**
   * Validation Functions
   */
  validateApiKey: function() {
    const apiKey = process.env.AI_API_KEY;
    if (!apiKey || apiKey.trim().length === 0) {
      throw new Error('CRITICAL: AI_API_KEY not set - all agents require valid API key');
    }
    return true;
  },

  validateRulesLoaded: function() {
    if (!agentRules || Object.keys(agentRules).length === 0) {
      console.warn('Warning: Agent rules not fully loaded from backend/src/rules/agent-rules.json');
    }
    if (!codeStandards || Object.keys(codeStandards).length === 0) {
      console.warn('Warning: Code standards not fully loaded from backend/src/rules/code-standards.json');
    }
    return true;
  },

  validateAgentExecution: function(agentNumber) {
    const agent = this[agentNumber.toString()];
    if (!agent) {
      throw new Error(`Agent ${agentNumber} not defined in governance config`);
    }
    if (agent.requiresApiKey !== false) {
      this.validateApiKey();
    }
    return true;
  }
};

// Validate on load
try {
  agentGovernance.validateRulesLoaded();
} catch (error) {
  console.error('Governance validation failed:', error.message);
}

module.exports = agentGovernance;
