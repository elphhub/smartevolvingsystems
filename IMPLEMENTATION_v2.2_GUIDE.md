# Fluxion v2.2: Project Housing System Implementation Guide

## Overview

This guide implements the refined v2.2 architecture with:

- ✅ **Project Housing Model**: Projects can be added, analyzed, and removed independently
- ✅ **Two-Phase Workflow**: Phase 1 (static analysis) → Phase 2 (telemetry-driven feedback)
- ✅ **Agent Role Separation**: Only Agents 5 & 6 process telemetry; others receive structured insights
- ✅ **Database-Driven Rules**: All agent rules stored in MongoDB, configurable without code changes
- ✅ **Showcase Timing**: 3-minute batch intervals (180000ms) for demonstration purposes
- ✅ **Agent 2: Telemetry Injector**: Explicitly injects telemetry scripts into project code

## Phase 1: Static Analysis (No Telemetry Yet)

### Workflow Overview

```
User adds GitHub link
        ↓
Agent 0: Intake (Clone & Initialize)
    ├─ Clone repository
    ├─ Create project storage: ~/.fluxion/projects/{projectId}/
    └─ Queue for next agent
        ↓
Agent 1: Scanner (Detect Structure)
    ├─ Analyze project structure
    ├─ Detect languages & frameworks
    ├─ Load rules from database
    └─ Queue for next agent
        ↓
Agent 2: Telemetry Injector ⭐ NEW
    ├─ Create /injected/ directory
    ├─ Inject telemetry-client.js (Node.js or Browser)
    ├─ Template variables: {{ PROJECT_ID }}, {{ PROJECT_KEY }}, {{ TELEMETRY_ENDPOINT }}
    ├─ Set batch interval: 180000ms (3 minutes for showcase)
    ├─ Git commit: "feat: Add telemetry collection scripts"
    └─ Queue for next agent
        ↓
Agent 3: Static Analysis
    ├─ Load rules from database
    ├─ Check code quality
    ├─ Security scanning
    └─ Queue for next agent
        ↓
Agent 4: Dependencies
    ├─ Load rules from database (maxAgeDays, version thresholds)
    ├─ Check for outdated packages ⚠️ NO telemetry feedback yet
    ├─ Flag critical vulnerabilities
    ├─ Prepare upgrade recommendations
    └─ Queue for next agent
        ↓
(Initial improvements committed to GitHub)
```

## Phase 2: Continuous Improvement (With Telemetry)

```
Production runs with injected telemetry enabled
        ↓
Telemetry data arrives (3-min batches) → /api/telemetry/collect
        ↓
Queue for processing:
    - High priority: Errors, health issues
    - Normal priority: Metrics
    - Low priority: Events
        ↓
⭐ Agent 5: Feedback Analysis ⭐ PROCESSES TELEMETRY
    ├─ Load rules from database (error thresholds, performance limits)
    ├─ Analyze error patterns
    ├─ Identify performance issues (maxResponseTime, etc.)
    ├─ Detect health degradation
    ├─ Find error spikes (maxErrorRate > 5%)
    ├─ Mark telemetry as processed
    └─ Pass findings to Agent 6
        ↓
⭐ Agent 6: Complex Analysis ⭐ SYNTHESIZES FINDINGS
    ├─ Load rules from database
    ├─ Synthesize Agent 5 findings into improvement roadmap
    ├─ Prioritize by impact (minImpactScore > 0.7)
    ├─ Estimate effort for each improvement
    ├─ Create structured insights (NOT raw telemetry)
    └─ Pass to downstream agents
        ↓
Agent 7: Planner (Receives STRUCTURED INSIGHTS, not raw telemetry)
    ├─ Load rules from database
    ├─ Create detailed implementation specs
    ├─ Define test cases
    └─ Queue for Agent 8
        ↓
Agent 8: CodeMod (Receives specs, generates code)
    ├─ Load rules from database (minCoverage: 80%)
    ├─ Generate improved code
    ├─ Add test coverage
    ├─ Maintain backward compatibility
    └─ Queue for Agent 9
        ↓
Agent 9: Code Reviewer (QA)
    ├─ Load rules from database
    ├─ Check code standards
    ├─ Run tests (must pass)
    ├─ Check performance (max 10% degradation)
    └─ Queue for Agent 10
        ↓
Agent 10: Deployment (To Staging)
    ├─ Load rules from database
    ├─ Deploy to staging
    ├─ Run integration tests
    ├─ Monitor health (5 min window)
    └─ Queue for Agent 11
        ↓
Agent 11: Release & Merge
    ├─ Load rules from database
    ├─ Create pull request
    ├─ Merge to main (after approval)
    ├─ Create semantic version release
    └─ Deploy to production
        ↓
✅ Production has better code + telemetry enabled
        ↓
LOOP: Better telemetry arrives → Agents 5-6 process → Improvements → Deploy → Loop
```

## Database Schema: AgentRuleSchema

```javascript
{
  agentId: Number,                     // 0-11, unique
  agentName: String,                   // e.g., "Feedback Analysis"
  description: String,                 // Agent purpose
  processesTelemetry: Boolean,         // ⭐ KEY FIELD
  
  rules: [
    {
      name: String,                    // e.g., "check_outdated_deps"
      description: String,             // Rule purpose
      severity: "critical|high|medium|low",
      enabled: Boolean,                // Can disable/enable without code
      thresholds: {                    // Agent-specific config
        maxAgeDays: Number,            // For dependencies
        maxResponseTime: Number,       // For performance (ms)
        minHealthScore: Number,        // For health (0-1)
        maxErrorRate: Number,          // For error spikes (0-1)
        minCoverage: Number,           // For testing (0-100)
        batchInterval: Number,         // For telemetry (ms, default 180000)
        monitorDuration: Number        // For deployment (seconds)
      }
    }
  ],
  
  standards: [
    {
      name: String,                    // e.g., "code_quality"
      description: String,
      rules: [String],                 // Which rules enforce this standard
      enabled: Boolean
    }
  ],
  
  createdAt: Date,
  updatedAt: Date,
  lastModifiedBy: String
}
```

## Implementation Files

### 1. Database Service: `agentRulesService.js`

✅ **Created**: `/backend/src/services/agentRulesService.js`

**Exports**:
- `AgentRule` - Mongoose model
- `DEFAULT_AGENT_RULES` - Default rules for all 12 agents
- `initializeDefaultRules()` - Seed database on startup
- `getAgentRules(agentId)` - Get rules for specific agent
- `getAllAgentsRules()` - Get all agent rules (for frontend)
- `updateAgentRules(agentId, updates)` - Update agent rules
- `toggleRule(agentId, ruleName, enabled)` - Enable/disable rule
- `updateRuleThreshold(agentId, ruleName, thresholds)` - Update thresholds
- `getTelemetryProcessingAgents()` - Get agents with processesTelemetry=true

**Key Features**:
- Agent 5 & 6 marked with `processesTelemetry: true`
- All other agents have `processesTelemetry: false`
- Configurable thresholds per agent
- 12 default agent configurations

### 2. Agent 2: Telemetry Injector - `agent-2-telemetry-injector.js`

✅ **Created**: `/backend/src/agents/agent-2-telemetry-injector.js`

**Class**: `TelemetryInjectorAgent`

**Constructor**:
```javascript
new TelemetryInjectorAgent(projectPath, projectId, projectKey)
```

**Methods**:
- `execute()` - Main injection workflow
- `createInjectedDirectory()` - Create /injected/ folder
- `detectProjectType()` - Detect Node.js vs React vs Mixed
- `injectNodejsTelemetry(rules)` - Inject Node.js client
- `injectBrowserTelemetry(rules)` - Inject React/Browser client
- `injectBothTelemetry(rules)` - Inject both (mixed projects)
- `replaceTemplateVariables()` - Replace {{ PROJECT_ID }}, {{ PROJECT_KEY }}, etc.
- `commitInjection()` - Git commit injected scripts
- `getInjectedScripts()` - List injected files

**Injection Output**:

For Node.js projects:
```
~/. fluxion/projects/{projectId}/
├─ injected/
│  ├─ telemetry-client.js       (Client class)
│  ├─ telemetry-init.js         (Initialization)
│  └─ [committed to git]
```

For React/Browser projects:
```
~/.fluxion/projects/{projectId}/
├─ injected/
│  ├─ telemetry-browser.js      (Client class)
│  ├─ telemetry-browser-init.js (Initialization)
│  └─ [committed to git]
```

**Template Variables**:
- `{{ PROJECT_ID }}` - Project identifier
- `{{ PROJECT_KEY }}` - Secret key for API authentication
- `{{ TELEMETRY_ENDPOINT }}` - Where to send telemetry (default: localhost:3001/api/telemetry/collect)

**Key Features**:
- Batch interval: 180000ms (3 minutes) - configurable per Agent 2 rules
- Batch size: 50 events per batch
- Auto-detects project type
- Creates separate clients for Node.js and Browser
- Git commits all injected scripts
- Error handling with retry logic

### 3. API Routes: `agentRulesRoutes.js`

✅ **Created**: `/backend/src/routes/agentRulesRoutes.js`

**Endpoints**:

#### GET /api/agents/rules
Get all agent rules for frontend display
```json
{
  "success": true,
  "count": 12,
  "agents": [
    {
      "agentId": 0,
      "agentName": "Intake",
      "description": "Clones GitHub projects...",
      "processesTelemetry": false,
      "rulesCount": 0,
      "standardsCount": 0,
      "updatedAt": "2024-01-15T10:30:00Z",
      "rules": [],
      "standards": []
    },
    {
      "agentId": 5,
      "agentName": "Feedback Analysis",
      "description": "⭐ PROCESSES TELEMETRY - Analyzes errors...",
      "processesTelemetry": true,
      "rulesCount": 4,
      "standardsCount": 3,
      "rules": [
        {
          "name": "analyze_error_patterns",
          "severity": "critical",
          "enabled": true,
          "thresholds": { "minFrequency": 5 }
        }
      ],
      "standards": [...]
    }
  ]
}
```

#### GET /api/agents/:agentId/rules
Get specific agent rules (e.g., Agent 5)
```json
{
  "success": true,
  "agent": {
    "agentId": 5,
    "agentName": "Feedback Analysis",
    "description": "⭐ PROCESSES TELEMETRY",
    "processesTelemetry": true,
    "rules": [...],
    "standards": [...],
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

#### GET /api/agents/rules/telemetry-processors
List agents that process telemetry (only 5 & 6)
```json
{
  "success": true,
  "telemetryProcessingAgents": [
    { "agentId": 5, "name": "Feedback Analysis" },
    { "agentId": 6, "name": "Complex Analysis" }
  ],
  "count": 2
}
```

#### POST /api/agents/:agentId/rules
Update agent rules
```json
Request: {
  "rules": [{
    "name": "check_outdated_dependencies",
    "description": "Flag packages older than threshold",
    "severity": "medium",
    "enabled": true,
    "thresholds": { "maxAgeDays": 365 }
  }]
}

Response: {
  "success": true,
  "message": "Agent 4 rules updated",
  "agent": {...}
}
```

#### PUT /api/agents/:agentId/rules/:ruleName/toggle
Enable/disable specific rule
```json
Request: { "enabled": false }
Response: {
  "success": true,
  "message": "Rule check_code_quality is now disabled"
}
```

#### PUT /api/agents/:agentId/rules/:ruleName/threshold
Update rule thresholds
```json
Request: {
  "thresholds": {
    "maxResponseTime": 1000,
    "minCoverage": 90
  }
}
Response: {
  "success": true,
  "message": "Rule identify_performance_issues thresholds updated"
}
```

## Agent 5 & 6: Telemetry Processing

### Agent 5: Feedback Analysis

```javascript
class FeedbackAnalysisAgent {
  async execute() {
    // 1. Load rules from database
    const rules = await getAgentRules(5); // processesTelemetry: true
    
    // 2. Get unprocessed telemetry
    const telemetry = await getUnprocessedTelemetry(
      projectId,
      null,  // all types
      limit = 1000
    );
    
    // 3. Apply rules to analyze
    const findings = [];
    
    for (const event of telemetry) {
      // Check error_patterns rule
      if (rules.rules.find(r => r.name === 'analyze_error_patterns')?.enabled) {
        const similar = telemetry.filter(e => e.error?.message === event.error?.message);
        if (similar.length >= rules.rules[0].thresholds.minFrequency) {
          findings.push({
            type: 'error_spike',
            message: event.error?.message,
            frequency: similar.length,
            severity: 'high'
          });
        }
      }
      
      // Check performance_issues rule
      if (rules.rules.find(r => r.name === 'identify_performance_issues')?.enabled) {
        if (event.data?.responseTime > rules.rules[1].thresholds.maxResponseTime) {
          findings.push({
            type: 'slow_operation',
            operation: event.data?.operation,
            responseTime: event.data?.responseTime,
            severity: 'medium'
          });
        }
      }
    }
    
    // 4. Mark telemetry as processed
    for (const event of telemetry) {
      await markAsProcessed(event._id, 'Agent 5', 'Analyzed for patterns');
    }
    
    // 5. Pass findings to Agent 6
    await queueForNextAgent(findings);
  }
}
```

### Agent 6: Complex Analysis

```javascript
class ComplexAnalysisAgent {
  async execute(findings) {
    // 1. Load rules from database
    const rules = await getAgentRules(6); // processesTelemetry: true
    
    // 2. Receive findings from Agent 5 (NOT raw telemetry)
    const allFindings = findings;
    
    // 3. Synthesize into improvement roadmap
    const improvements = [];
    
    // Group similar findings
    const grouped = this.groupFindings(allFindings);
    
    for (const group of grouped) {
      // Apply synthesis rule
      if (rules.rules.find(r => r.name === 'synthesize_improvements')?.enabled) {
        const improvement = {
          title: `Fix: ${group.type}`,
          findings: group.items,
          effort: this.estimateEffort(group),
          priority: this.calculatePriority(group, rules)
        };
        
        if (improvement.priority >= 0.7) {  // minImpactScore
          improvements.push(improvement);
        }
      }
    }
    
    // 4. Create structured insights (for downstream agents)
    const roadmap = {
      projectId,
      generatedAt: new Date(),
      improvements: improvements,
      estimatedEffort: improvements.reduce((sum, i) => sum + i.effort, 0)
    };
    
    // 5. Pass STRUCTURED INSIGHTS to Agents 7-11 (NOT raw telemetry)
    await queueForNextAgents(roadmap);
  }
}
```

## Agent 7-11: Receive Structured Insights

Key principle: **Agents 7-11 never see raw telemetry data**

Instead, they receive structured insights from Agent 6:

```javascript
// Agent 7: Planner receives this (not raw telemetry)
{
  projectId: "abc123",
  generatedAt: "2024-01-15T10:30:00Z",
  improvements: [
    {
      title: "Fix: error_spike",
      findings: [
        { type: "error_spike", message: "...", frequency: 42 }
      ],
      effort: 3,
      priority: 0.95
    },
    {
      title: "Optimize: slow_operation",
      findings: [
        { type: "slow_operation", operation: "database_query", responseTime: 2500 }
      ],
      effort: 2,
      priority: 0.8
    }
  ],
  estimatedEffort: 5
}
```

Agents 7-11 then:
1. Create specs from improvements (Agent 7)
2. Generate code changes (Agent 8)
3. Review & test (Agent 9)
4. Deploy to staging (Agent 10)
5. Release to production (Agent 11)

## Frontend Rule Viewer Section

### UI Components Needed

#### 1. Agent Rules Dashboard
```
[Agent Rules & Standards]
┌────────────────────────────────────────────────┐
│ Filter: [ All ] [ Telemetry Processors ] [ Static Analysis ]
│
│ Agent 0: Intake
│ └─ ✅ Enabled | 0 rules | 0 standards
│
│ Agent 5: ⭐ Feedback Analysis
│ └─ ✅ PROCESSES TELEMETRY | 4 rules | 3 standards
│
│ Agent 6: ⭐ Complex Analysis
│ └─ ✅ PROCESSES TELEMETRY | 3 rules | 2 standards
│
└────────────────────────────────────────────────┘
```

#### 2. Agent Details View
```
[Agent 5: Feedback Analysis]

Description: ⭐ PROCESSES TELEMETRY - Analyzes errors, metrics, health

Telemetry Processing: ✅ Yes (Only Agent 5 & 6)

Rules (4 total):
┌──────────────────────────────────────────────┐
│ ✅ analyze_error_patterns (CRITICAL)
│    Flag if error appears 5+ times
│    [Edit Threshold: 5] [Disable]
│
│ ✅ identify_performance_issues (HIGH)
│    Flag if response time > 500ms
│    [Edit Threshold: 500ms] [Disable]
│
│ ✅ detect_health_degradation (HIGH)
│    Flag if health < 0.8
│    [Edit Threshold: 0.8] [Disable]
│
│ ✅ identify_error_spikes (CRITICAL)
│    Flag if error rate > 5%
│    [Edit Threshold: 5%] [Disable]
└──────────────────────────────────────────────┘

Standards (3 total):
- error_analysis
- performance_analysis
- health_monitoring
```

#### 3. Rule Editor Modal
```
[Edit Rule: analyze_error_patterns]

Name: analyze_error_patterns
Severity: [CRITICAL ▼]
Enabled: [✅]
Description: Group and analyze error frequencies

Thresholds:
  minFrequency: [5]
  
[Save] [Cancel]
```

## Showcase Configuration

### Batch Timing for Demos

**3-Minute Batches** (Perfect for showcasing improvements live)

```javascript
// In Agent 2 Injector's telemetry scripts:
const telemetry = new TelemetryCollector({
  projectId: 'abc123',
  projectKey: 'sk_test_...',
  endpoint: 'http://localhost:3001/api/telemetry/collect',
  batchSize: 50,
  flushInterval: 180000,  // ⭐ 3 minutes (instead of 300000 for 5 min)
  retryAttempts: 3
});
```

**Why 3 minutes?**
- ✅ Fast enough to see improvements in real-time (3min iterations)
- ✅ Enough data per batch for analysis (50 events)
- ✅ Not too aggressive on server (every 3 min is reasonable)
- ✅ Perfect for live demos

## Integration Steps

### 1. Initialize Database on Startup

```javascript
const { initializeDefaultRules } = require('./services/agentRulesService');

async function startServer() {
  await mongoose.connect(process.env.MONGODB_URI);
  await initializeDefaultRules(); // Seed default rules if needed
  
  app.listen(3001);
}
```

### 2. Mount Routes

```javascript
const agentRulesRoutes = require('./routes/agentRulesRoutes');
app.use('/api/agents', agentRulesRoutes);
```

### 3. Update Agent 0 (Intake)

When processing GitHub link:
```javascript
// After cloning project
const TelemetryInjectorAgent = require('./agents/agent-2-telemetry-injector');
const injector = new TelemetryInjectorAgent(projectPath, projectId, projectKey);
await injector.execute();
```

### 4. Update Agents 5 & 6

Load rules at start of execution:
```javascript
const { getAgentRules } = require('./services/agentRulesService');
const rules = await getAgentRules(5); // or 6

// Apply rules.rules during analysis
```

### 5. Update Agents 1-4 (Static Analysis)

Load rules for configuration:
```javascript
const rules = await getAgentRules(agentId);
// Use rules.rules[0].thresholds for this agent's configuration
```

## Data Flow Example

### Timeline: Initial GitHub Project to First Improvement Loop

```
T+0:00   User adds GitHub link
         ↓
T+0:05   Agent 0: Clone & init (5 min)
         ↓
T+0:10   Agent 1: Scan structure (5 min)
         ↓
T+0:15   Agent 2: Inject telemetry scripts (5 min)
         ├─ Load rules from DB
         ├─ Create /injected/ directory
         ├─ Inject telemetry-client.js with flushInterval: 180000
         └─ Git commit
         ↓
T+0:20   Agent 3: Static analysis (5 min)
         ↓
T+0:25   Agent 4: Dependencies check (5 min)
         ↓
T+0:30   ✅ Phase 1 complete
         Project deployed with telemetry enabled
         Telemetry collection starts
         
T+3:30   First telemetry batch arrives (3 min after deploy + processing)
         ↓
T+3:35   Agent 5: Analyze patterns (5 min)
         ├─ Load rules from DB
         ├─ Find error patterns, performance issues
         └─ Pass findings to Agent 6
         ↓
T+3:40   Agent 6: Synthesize (5 min)
         ├─ Load rules from DB
         ├─ Group findings, estimate effort
         └─ Pass improvements roadmap to Agent 7
         ↓
T+3:45   Agent 7: Create specs (5 min)
         ↓
T+3:50   Agent 8: Generate code (5 min)
         ↓
T+3:55   Agent 9: Review & test (5 min)
         ↓
T+4:00   Agent 10: Deploy to staging (5 min)
         ├─ Run integration tests
         └─ Monitor health
         ↓
T+4:05   Agent 11: Release to main (5 min)
         ├─ Create PR
         ├─ Merge to main
         └─ Deploy to production
         ↓
T+4:10   ✅ Phase 2 complete
         Improved code live with telemetry
         Loop continues every 3 minutes
```

**Total time from GitHub link to first improvement deployed: ~4 hours 10 minutes**

## Summary

This v2.2 implementation provides:

✅ **Project Housing**: Add/remove projects independently  
✅ **Two-Phase Workflow**: Static → Telemetry-driven feedback  
✅ **Agent Separation**: Only Agents 5-6 process telemetry  
✅ **Database Rules**: Configurable without code changes  
✅ **Telemetry Injection**: Agent 2 explicitly adds scripts  
✅ **3-Min Showcase Batches**: Perfect for live demos  
✅ **Frontend Rule Viewer**: See all agent rules & standards  
✅ **Structured Insights**: Agents 7-11 never see raw telemetry  

Ready for implementation! 🚀
