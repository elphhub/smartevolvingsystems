# Fluxion v2.2 Quick Reference: Agent Responsibilities

## Agent Telemetry Processing Summary

| Agent ID | Agent Name | Role | Processes Telemetry | Input | Output |
|----------|-----------|------|--------|-------|--------|
| **0** | **Intake** | Clone & initialize GitHub project | ❌ No | GitHub URL | Project storage |
| **1** | **Scanner** | Analyze project structure & languages | ❌ No | Project files | Structure report |
| **2** | **Telemetry Injector** ⭐ **NEW** | Inject telemetry collection scripts | ❌ No (injects, doesn't process) | Project path | Telemetry scripts in `/injected/` |
| **3** | **Static Analysis** | Code quality & security scanning | ❌ No | Source code | Quality report |
| **4** | **Dependencies** | Check for outdated packages | ❌ No | package.json | Dependency report |
| **5** | **Feedback Analysis** | ⭐ **PROCESSES TELEMETRY** | ✅ **YES** | Raw telemetry events | Error patterns, performance issues, health status |
| **6** | **Complex Analysis** | ⭐ **PROCESSES FINDINGS** | ✅ **YES** (structured findings) | Agent 5 findings | Improvement roadmap (synthesized) |
| **7** | **Planner** | Create implementation specs | ❌ No (receives insights) | Improvement roadmap | Detailed specs |
| **8** | **CodeMod** | Generate code changes | ❌ No (receives specs) | Specs | Code changes |
| **9** | **Code Reviewer** | QA & testing | ❌ No (receives code) | Code changes | Review report |
| **10** | **Deployment** | Deploy to staging & monitor | ❌ No (receives approved code) | Approved code | Deployment results |
| **11** | **Release & Merge** | Release to production | ❌ No (receives validated code) | Validated code | Production release |

## Key Distinction: Telemetry Processing vs. Receiving Data

### ⭐ Agents 5 & 6: Process Telemetry
```javascript
// Agent 5: Raw telemetry → Analysis → Findings
const telemetry = await getUnprocessedTelemetry(projectId);  // Raw data
const findings = analyzeWithRules(telemetry, rules);        // Process with rules
await markAsProcessed(telemetry);                            // Mark done
passToAgent6(findings);                                      // Pass findings

// Agent 6: Findings → Synthesis → Improvement Roadmap
const findings = await receiveFindingsFromAgent5();         // From Agent 5
const roadmap = synthesizeWithRules(findings, rules);       // Synthesize with rules
passToAgent7(roadmap);                                      // Pass roadmap (NOT telemetry!)
```

### Agents 7-11: Receive Structured Insights (NOT Raw Telemetry)

```javascript
// Agent 7: Receives roadmap, creates specs
const roadmap = await receiveFromAgent6();                  // ✅ Improvement roadmap
// roadmap = { improvements: [{ title, findings, effort, priority }] }

// Agent 8: Receives specs, generates code
const specs = await receiveFromAgent7();                    // ✅ Detailed specs
// specs = { changes: [{ file, type, description }] }

// Agents 9-11: Receive code/validation
const code = await receiveFromAgent8();                     // ✅ Code changes
// NO TELEMETRY DATA EVER REACHES THESE AGENTS
```

## Database: AgentRuleSchema Field Meanings

```javascript
{
  processesTelemetry: Boolean

  // ✅ Only Agents 5 & 6 should have this as TRUE
  // ❌ All others should be FALSE
  
  // This field determines:
  // - Which agents query the /api/telemetry/collect endpoint
  // - Which agents can see raw error/metric/health data
  // - Which agents create structured findings vs raw analysis
}
```

## Phase 1 vs Phase 2 Agent Usage

### Phase 1: Before Production (Static Analysis)
```
Agents used: 0, 1, 2, 3, 4
├─ Agent 0: Clone GitHub project
├─ Agent 1: Analyze structure
├─ Agent 2: Inject telemetry scripts ⭐
├─ Agent 3: Code quality check
└─ Agent 4: Check dependencies (no telemetry data yet)
    └─ Result: Initial code improvements

NO telemetry data available
NO Agents 5-6 involvement yet
NO Agents 7-11 involvement yet
```

### Phase 2: Production with Telemetry (Feedback Loop)
```
Agents used: 5, 6, 7, 8, 9, 10, 11
├─ Agent 5: ⭐ Process raw telemetry → findings
├─ Agent 6: ⭐ Synthesize findings → roadmap
├─ Agent 7: Create detailed specs from roadmap
├─ Agent 8: Generate code from specs
├─ Agent 9: Review & test code
├─ Agent 10: Deploy to staging & validate
└─ Agent 11: Release to production
    └─ Result: Continuous improvements every 3 minutes

LOOP: Telemetry arrives → Agents 5-6 → Improvements → Deploy → Better telemetry
```

## Agent 2: Telemetry Injector Details

### What It Does
```javascript
1. Detect project type (Node.js vs React vs Mixed)
2. Create /injected/ directory in project
3. Generate telemetry-client.js from template
4. Replace template variables:
   - {{ PROJECT_ID }}
   - {{ PROJECT_KEY }}
   - {{ TELEMETRY_ENDPOINT }}
   - flushInterval: 180000  // 3 minutes for showcase
5. Git commit: "feat: Add telemetry collection scripts"
```

### What It Does NOT Do
```javascript
// Agent 2 does NOT:
❌ Analyze telemetry data
❌ Make decisions based on telemetry
❌ Require processesTelemetry: true (it injects, doesn't process)
❌ Process metrics, errors, or health data
```

## Agent 5: Feedback Analysis - What It Processes

### Raw Telemetry It Receives
```javascript
{
  type: 'error',
  message: 'TypeError: Cannot read property foo',
  stack: '...',
  timestamp: '2024-01-15T10:30:00Z'
}

{
  type: 'metric',
  name: 'api_response_time',
  value: 1250,  // milliseconds
  timestamp: '2024-01-15T10:30:05Z'
}

{
  type: 'health',
  status: 'degraded',
  cpuUsage: 0.85,
  timestamp: '2024-01-15T10:30:10Z'
}
```

### Findings It Creates (Passed to Agent 6)
```javascript
{
  type: 'error_spike',
  message: 'TypeError: Cannot read property foo',
  frequency: 42,        // Appeared 42 times
  severity: 'critical'  // Based on rule severity
}

{
  type: 'slow_operation',
  operation: 'api_request',
  avgResponseTime: 1250,
  exceeds: 500,         // Config from DB: maxResponseTime
  severity: 'high'
}

{
  type: 'health_issue',
  status: 'degraded',
  cpuUsage: 0.85,
  threshold: 0.8,       // Config from DB: minHealthScore
  severity: 'high'
}
```

## Agent 6: Complex Analysis - What It Receives & Produces

### Input: Findings from Agent 5 (NOT Raw Telemetry)
```javascript
[
  { type: 'error_spike', message: '...', frequency: 42, severity: 'critical' },
  { type: 'slow_operation', operation: 'db_query', avgResponseTime: 2500, severity: 'high' },
  { type: 'health_issue', status: 'degraded', cpuUsage: 0.85, severity: 'high' }
]
```

### Output: Improvement Roadmap (For Agents 7-11)
```javascript
{
  projectId: 'abc123',
  generatedAt: '2024-01-15T10:35:00Z',
  improvements: [
    {
      id: 'fix_1',
      title: 'Fix: TypeError exception in user authentication',
      summary: 'Unhandled error appearing 42 times, causing 8% error rate',
      priority: 0.95,       // High impact (0-1 scale)
      effort: 3,             // Estimated hours
      findings: [
        {
          type: 'error_spike',
          message: 'TypeError: Cannot read property foo',
          frequency: 42
        }
      ],
      suggestedFix: 'Add null-check before property access'
    },
    {
      id: 'perf_1',
      title: 'Optimize: Database query performance',
      summary: 'DB queries averaging 2500ms (limit: 500ms)',
      priority: 0.80,
      effort: 5,
      findings: [
        {
          type: 'slow_operation',
          operation: 'db_query',
          avgResponseTime: 2500
        }
      ],
      suggestedFix: 'Add database indexes and query optimization'
    }
  ],
  estimatedTotalEffort: 8  // hours
}
```

## API Endpoints for Agent Rules

### Get All Agents Rules (For Frontend)
```bash
GET /api/agents/rules

Response:
{
  agents: [
    {
      agentId: 0,
      agentName: "Intake",
      processesTelemetry: false,
      rulesCount: 0,
      rules: []
    },
    {
      agentId: 5,
      agentName: "Feedback Analysis",
      processesTelemetry: true,          // ⭐ Only true for 5 & 6
      rulesCount: 4,
      rules: [
        {
          name: "analyze_error_patterns",
          severity: "critical",
          enabled: true,
          thresholds: { minFrequency: 5 }
        }
      ]
    },
    ...
  ]
}
```

### Get Specific Agent Rules
```bash
GET /api/agents/5/rules

Response:
{
  agent: {
    agentId: 5,
    agentName: "Feedback Analysis",
    processesTelemetry: true,
    rules: [...],
    standards: [...]
  }
}
```

### Update Agent Rule Threshold
```bash
PUT /api/agents/5/rules/identify_performance_issues/threshold

Request:
{
  "thresholds": {
    "maxResponseTime": 1000   // Changed from 500ms to 1000ms
  }
}

Response:
{
  "success": true,
  "message": "Rule thresholds updated"
}
```

## Showcase Configuration: 3-Minute Batches

### Why This Timing?

| Aspect | Value | Reason |
|--------|-------|--------|
| **Batch Interval** | 180,000 ms | 3 min - Fast enough to see improvements in live demo |
| **Batch Size** | 50 events | Enough data for meaningful analysis |
| **Processing Time** | ~5 min/agent | Human-observable improvements happening |
| **Full Loop Time** | ~40 min | Agents 5-11 can complete iteration in demo time |

### How It Works in Demo
```
T+0:00   Deploy app with telemetry enabled
T+3:00   First batch arrives (50 events from past 3 min)
T+3:05   Agent 5 analyzes errors, finds patterns
T+3:10   Agent 6 synthesizes improvements
T+3:15   Agent 7 creates specs
T+3:20   Agent 8 generates code
T+3:25   Agent 9 reviews & tests
T+3:30   Agent 10 deploys to staging
T+3:35   Agent 11 releases to production
T+3:40   ✅ Improved code live!
T+6:40   Better telemetry arrives → Loop repeats
```

## Migration from v2.1 to v2.2

### Breaking Changes
1. **Batch Timing**: 300000ms → 180000ms (faster for showcase)
2. **Agent Rules**: Now database-driven (must seed AgentRuleSchema)
3. **Telemetry Processing**: Only Agents 5-6 (remove from 7-11)
4. **Data Flow**: Raw telemetry → Findings → Roadmap → Specs (added synthesis layer)

### New Components
- ✅ `agentRulesService.js` - Rule management
- ✅ `agent-2-telemetry-injector.js` - Script injection
- ✅ `agentRulesRoutes.js` - API endpoints
- ✅ Frontend: Agent Rules viewer UI

### Unchanged
- ✅ `telemetryService.js` (receives data, same as before)
- ✅ `localProjectStorage.js` (project storage, same as before)
- ✅ `projectsApi.js` (project CRUD, same as before)

## Frontend: Agent Rules Viewer

### Main Dashboard Section
```
[Agent Rules & Standards] (New frontend tab)
├─ Show all 12 agents
├─ Filter by: All / Telemetry Processors / Static Analysis
├─ For each agent:
│  ├─ Agent ID & Name
│  ├─ ⭐ Telemetry Processor? (Yes/No)
│  ├─ Rules count & Standards count
│  ├─ Last updated timestamp
│  └─ [View Details] button
└─ Search by rule name
```

### Agent Details Modal
```
[Agent 5: Feedback Analysis]
├─ Description: ⭐ PROCESSES TELEMETRY - Analyzes errors, metrics, health
├─ Telemetry Processing: ✅ Yes
├─ Rules:
│  ├─ analyze_error_patterns (CRITICAL)
│  │  ├─ Enabled: ✅
│  │  ├─ Threshold: minFrequency = 5
│  │  ├─ [Edit Threshold]
│  │  └─ [Toggle Off]
│  ├─ identify_performance_issues (HIGH)
│  │  ├─ Enabled: ✅
│  │  ├─ Threshold: maxResponseTime = 500ms
│  │  ├─ [Edit Threshold]
│  │  └─ [Toggle Off]
│  └─ ...
├─ Standards:
│  ├─ error_analysis
│  ├─ performance_analysis
│  └─ health_monitoring
└─ Last Modified: 2024-01-15 10:30:00 by system
```

### Rule Threshold Editor
```
[Edit Rule Threshold: identify_performance_issues]
├─ Current Threshold:
│  ├─ maxResponseTime: 500 ms
│  └─ Examples: If API response > 500ms, flag as issue
├─ Edit to:
│  ├─ maxResponseTime: [_______]  ms
│  └─ [Update] [Cancel]
└─ Help: This affects Agent 5's analysis starting with next batch
```

## Summary Table: What Changed

| Component | v2.1 | v2.2 |
|-----------|------|------|
| **Batch Timing** | 300,000ms (5 min) | 180,000ms (3 min) |
| **Telemetry Processors** | All agents | Only Agents 5-6 |
| **Rules Storage** | Hardcoded in agents | Database (MongoDB) |
| **Agent 2** | N/A | Telemetry Injector (NEW) |
| **Data Flow** | Flat (all agents use telemetry) | Layered (synthesis layer) |
| **Agents 7-11** | Process raw telemetry | Receive structured insights |
| **Frontend** | Basic dashboard | Dashboard + Rules Viewer |
| **Project Housing** | N/A | Implemented |

---

**Status**: ✅ Architecture complete, ready for implementation!
