/**
 * Agent Rules & Standards Service
 * Manages rules for all 12 agents in database
 * Rules can be viewed & modified via API
 */

const mongoose = require('mongoose');

// Agent Rules Schema
const AgentRuleSchema = new mongoose.Schema({
  agentId: {
    type: Number,
    required: true,
    unique: true,
    min: 0,
    max: 11
  },
  agentName: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  processesTelemetry: {
    type: Boolean,
    default: false
    // Only Agent 5 & 6 should be true
  },
  rules: [
    {
      name: String,
      description: String,
      severity: {
        type: String,
        enum: ['critical', 'high', 'medium', 'low'],
        default: 'medium'
      },
      enabled: Boolean,
      thresholds: mongoose.Schema.Types.Mixed,
      createdAt: { type: Date, default: Date.now }
    }
  ],
  standards: [
    {
      name: String,
      description: String,
      rules: [String],
      enabled: Boolean
    }
  ],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  lastModifiedBy: String
});

const AgentRule = mongoose.model('AgentRule', AgentRuleSchema);

/**
 * Default Agent Rules & Standards
 */
const DEFAULT_AGENT_RULES = {
  // Agent 0: Intake
  0: {
    agentName: 'Intake',
    description: 'Clones GitHub projects and initializes local storage',
    processesTelemetry: false,
    rules: [],
    standards: []
  },

  // Agent 1: Scanner
  1: {
    agentName: 'Scanner',
    description: 'Analyzes project structure and detects languages/frameworks',
    processesTelemetry: false,
    rules: [],
    standards: []
  },

  // Agent 2: Telemetry Injector
  2: {
    agentName: 'Telemetry Injector',
    description: 'Injects telemetry collection scripts into project code',
    processesTelemetry: false,
    rules: [
      {
        name: 'inject_error_tracking',
        description: 'Add global error tracking to project',
        severity: 'critical',
        enabled: true
      },
      {
        name: 'inject_performance_monitoring',
        description: 'Add performance metrics collection (3 min batches)',
        severity: 'high',
        enabled: true,
        thresholds: { batchInterval: 180000 } // 3 minutes
      },
      {
        name: 'inject_health_checks',
        description: 'Add system health monitoring',
        severity: 'high',
        enabled: true
      }
    ],
    standards: ['telemetry_injection']
  },

  // Agent 3: Static Analysis
  3: {
    agentName: 'Static Analysis',
    description: 'Performs code quality and security scanning',
    processesTelemetry: false,
    rules: [
      {
        name: 'check_code_quality',
        description: 'Scan for code quality issues',
        severity: 'medium',
        enabled: true
      },
      {
        name: 'check_security',
        description: 'Scan for security vulnerabilities',
        severity: 'critical',
        enabled: true
      }
    ],
    standards: ['code_quality', 'security_standards']
  },

  // Agent 4: Dependencies
  4: {
    agentName: 'Dependencies',
    description: 'Checks for outdated tools and libraries (NO telemetry yet)',
    processesTelemetry: false,
    rules: [
      {
        name: 'check_outdated_dependencies',
        description: 'Flag packages older than threshold',
        severity: 'medium',
        enabled: true,
        thresholds: { maxAgeDays: 365 } // 1 year
      },
      {
        name: 'check_critical_vulnerabilities',
        description: 'Flag critical security patches needed',
        severity: 'critical',
        enabled: true
      }
    ],
    standards: ['dependency_management', 'version_control']
  },

  // Agent 5: Feedback Analysis ⭐ PROCESSES TELEMETRY
  5: {
    agentName: 'Feedback Analysis',
    description: '⭐ PROCESSES TELEMETRY - Analyzes errors, metrics, health',
    processesTelemetry: true, // ← KEY: This agent processes telemetry
    rules: [
      {
        name: 'analyze_error_patterns',
        description: 'Group and analyze error frequencies',
        severity: 'critical',
        enabled: true,
        thresholds: { minFrequency: 5 }
      },
      {
        name: 'identify_performance_issues',
        description: 'Flag operations slower than threshold',
        severity: 'high',
        enabled: true,
        thresholds: { maxResponseTime: 500 } // milliseconds
      },
      {
        name: 'detect_health_degradation',
        description: 'Alert if service health drops below threshold',
        severity: 'high',
        enabled: true,
        thresholds: { minHealthScore: 0.8 }
      },
      {
        name: 'identify_error_spikes',
        description: 'Alert if error rate exceeds threshold',
        severity: 'critical',
        enabled: true,
        thresholds: { maxErrorRate: 0.05 } // 5%
      }
    ],
    standards: ['error_analysis', 'performance_analysis', 'health_monitoring']
  },

  // Agent 6: Complex Analysis ⭐ PROCESSES FINDINGS FROM AGENT 5
  6: {
    agentName: 'Complex Analysis',
    description: '⭐ PROCESSES FINDINGS - Synthesizes Agent 5 insights into roadmap',
    processesTelemetry: true, // ← Receives processed findings from Agent 5
    rules: [
      {
        name: 'synthesize_improvements',
        description: 'Combine related findings into improvement roadmap',
        severity: 'high',
        enabled: true
      },
      {
        name: 'prioritize_issues',
        description: 'Order improvements by impact and effort',
        severity: 'medium',
        enabled: true,
        thresholds: { minImpactScore: 0.7 }
      },
      {
        name: 'estimate_effort',
        description: 'Estimate effort for each improvement',
        severity: 'low',
        enabled: true
      }
    ],
    standards: ['improvement_synthesis', 'roadmap_creation']
  },

  // Agent 7: Planner
  7: {
    agentName: 'Planner',
    description: 'Creates implementation specifications from synthesized findings',
    processesTelemetry: false, // Receives structured insights from Agent 6
    rules: [
      {
        name: 'create_detailed_specs',
        description: 'Generate detailed implementation specs',
        severity: 'medium',
        enabled: true
      },
      {
        name: 'define_test_cases',
        description: 'Define test cases for each improvement',
        severity: 'high',
        enabled: true
      }
    ],
    standards: ['specification_standards', 'test_standards']
  },

  // Agent 8: CodeMod
  8: {
    agentName: 'CodeMod',
    description: 'Generates improved code from specifications',
    processesTelemetry: false, // Receives specs from Agent 7
    rules: [
      {
        name: 'generate_code',
        description: 'Generate improved code following standards',
        severity: 'high',
        enabled: true
      },
      {
        name: 'add_tests',
        description: 'Generate test code for improvements',
        severity: 'high',
        enabled: true,
        thresholds: { minCoverage: 80 } // 80% test coverage
      },
      {
        name: 'maintain_compatibility',
        description: 'Ensure backward compatibility',
        severity: 'critical',
        enabled: true
      }
    ],
    standards: ['code_standards', 'testing_standards', 'documentation_standards']
  },

  // Agent 9: Code Reviewer
  9: {
    agentName: 'Code Reviewer',
    description: 'Reviews and validates code changes against standards',
    processesTelemetry: false,
    rules: [
      {
        name: 'check_code_standards',
        description: 'Verify code follows project standards',
        severity: 'high',
        enabled: true
      },
      {
        name: 'run_tests',
        description: 'Run automated tests on changes',
        severity: 'critical',
        enabled: true
      },
      {
        name: 'check_performance',
        description: 'Ensure no performance regressions',
        severity: 'high',
        enabled: true,
        thresholds: { maxPerformanceDegradation: 0.1 } // 10%
      }
    ],
    standards: ['code_review_standards', 'testing_standards']
  },

  // Agent 10: Deployment
  10: {
    agentName: 'Deployment',
    description: 'Deploys approved changes to staging and monitors health',
    processesTelemetry: false,
    rules: [
      {
        name: 'deploy_to_staging',
        description: 'Deploy to staging environment',
        severity: 'high',
        enabled: true
      },
      {
        name: 'run_integration_tests',
        description: 'Run full integration test suite',
        severity: 'critical',
        enabled: true
      },
      {
        name: 'monitor_health',
        description: 'Monitor application health post-deployment',
        severity: 'critical',
        enabled: true,
        thresholds: { monitorDuration: 300 } // 5 minutes
      }
    ],
    standards: ['deployment_standards', 'monitoring_standards']
  },

  // Agent 11: Release & Merge
  11: {
    agentName: 'Release & Merge',
    description: 'Merges approved changes to main and creates releases',
    processesTelemetry: false,
    rules: [
      {
        name: 'create_pull_request',
        description: 'Create PR from test to main branch',
        severity: 'high',
        enabled: true
      },
      {
        name: 'merge_to_main',
        description: 'Merge PR to main when approved',
        severity: 'critical',
        enabled: true
      },
      {
        name: 'create_release',
        description: 'Create semantic version release tag',
        severity: 'high',
        enabled: true
      }
    ],
    standards: ['git_standards', 'versioning_standards']
  }
};

/**
 * Initialize default rules in database
 */
async function initializeDefaultRules() {
  try {
    const count = await AgentRule.countDocuments();
    if (count === 0) {
      // Insert default rules for all agents
      const rulesData = Object.entries(DEFAULT_AGENT_RULES).map(([agentId, config]) => ({
        agentId: parseInt(agentId),
        ...config
      }));

      await AgentRule.insertMany(rulesData);
      console.log('✅ Default agent rules initialized');
      return true;
    }
    return false;
  } catch (error) {
    console.error('❌ Error initializing default rules:', error);
    throw error;
  }
}

/**
 * Get rules for specific agent
 */
async function getAgentRules(agentId) {
  try {
    const rules = await AgentRule.findOne({ agentId });
    if (!rules) {
      throw new Error(`No rules found for agent ${agentId}`);
    }
    return rules;
  } catch (error) {
    console.error(`Error fetching rules for agent ${agentId}:`, error);
    throw error;
  }
}

/**
 * Get all agents rules for frontend display
 */
async function getAllAgentsRules() {
  try {
    const allRules = await AgentRule.find().sort({ agentId: 1 });
    return allRules;
  } catch (error) {
    console.error('Error fetching all agent rules:', error);
    throw error;
  }
}

/**
 * Update agent rules
 */
async function updateAgentRules(agentId, updates) {
  try {
    const rules = await AgentRule.findOneAndUpdate(
      { agentId },
      {
        ...updates,
        updatedAt: new Date()
      },
      { new: true }
    );
    return rules;
  } catch (error) {
    console.error(`Error updating rules for agent ${agentId}:`, error);
    throw error;
  }
}

/**
 * Enable/disable specific rule
 */
async function toggleRule(agentId, ruleName, enabled) {
  try {
    const rules = await AgentRule.findOneAndUpdate(
      { agentId, 'rules.name': ruleName },
      {
        $set: { 'rules.$.enabled': enabled },
        updatedAt: new Date()
      },
      { new: true }
    );
    return rules;
  } catch (error) {
    console.error(
      `Error toggling rule ${ruleName} for agent ${agentId}:`,
      error
    );
    throw error;
  }
}

/**
 * Update rule threshold
 */
async function updateRuleThreshold(agentId, ruleName, thresholds) {
  try {
    const rules = await AgentRule.findOneAndUpdate(
      { agentId, 'rules.name': ruleName },
      {
        $set: { 'rules.$.thresholds': thresholds },
        updatedAt: new Date()
      },
      { new: true }
    );
    return rules;
  } catch (error) {
    console.error(
      `Error updating threshold for rule ${ruleName}:`,
      error
    );
    throw error;
  }
}

/**
 * Get which agents process telemetry
 */
async function getTelemetryProcessingAgents() {
  try {
    const agents = await AgentRule.find({ processesTelemetry: true });
    return agents.map((a) => ({ agentId: a.agentId, name: a.agentName }));
  } catch (error) {
    console.error('Error fetching telemetry processing agents:', error);
    throw error;
  }
}

module.exports = {
  AgentRule,
  DEFAULT_AGENT_RULES,
  initializeDefaultRules,
  getAgentRules,
  getAllAgentsRules,
  updateAgentRules,
  toggleRule,
  updateRuleThreshold,
  getTelemetryProcessingAgents
};
