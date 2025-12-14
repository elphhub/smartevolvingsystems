# Fluxion v2.2 - Showcase Architecture (Project Housing System)

## 🏠 Project Housing Model

Fluxion is a **project housing system** where:
- Projects are stored locally
- Can be added/removed independently  
- Rules & standards stored in database (not hardcoded)
- Telemetry scripts injected into projects
- Data flows through proper agent pipeline

---

## 📊 Complete Workflow

### Phase 1: Project Analysis (No Telemetry Yet)

```
User adds GitHub Link
    ↓
Agent 0: Intake
├─ Clone repository
├─ Create local storage (~/.fluxion/projects/{projectId}/)
└─ Pass to Agent 1

Agent 1: Scanner
├─ Analyze project structure
├─ Detect languages & frameworks
├─ Understand project scope
└─ Pass to Agent 2

Agent 2: Telemetry Injector ✨ NEW AGENT
├─ Add telemetry collection scripts to project code
├─ Inject API endpoint configuration:
│  ├─ Telemetry endpoint URL
│  ├─ Project ID
│  ├─ Project API key
│  └─ Batch settings (3 min for showcase)
├─ Add error tracking
├─ Add performance monitoring
├─ Add health check scripts
├─ Commit to local git
└─ Pass to Agent 3

Agent 3: Static Analysis
├─ Code quality checks
├─ Security scanning
└─ Pass to Agent 4

Agent 4: Dependencies (Tool Version Check) ⭐
├─ Check all tools/libraries
├─ Identify outdated versions
├─ Load rules from database for this agent
├─ Create update recommendations
├─ No telemetry data yet - pure static analysis
└─ Generate improvement recommendations

[Initial improvements deployed - with telemetry injection]
↓
Project now running in production with telemetry enabled
```

### Phase 2: Continuous Improvement (With Telemetry)

```
Production Project Running
    ↓ (sends telemetry continuously)
Telemetry Endpoint (/api/telemetry)
    ↓ (stores in MongoDB)
MongoDB Telemetry Collection
    ↓
⭐ ONLY THESE AGENTS PROCESS TELEMETRY:

Agent 5: Feedback Analysis ⭐
├─ Query unprocessed telemetry
├─ Load Agent 5 rules from database
├─ Analyze error patterns
├─ Identify performance bottlenecks
├─ Detect health issues
└─ Create structured findings

Agent 6: Complex Analysis ⭐
├─ Receive findings from Agent 5
├─ Load Agent 6 rules from database
├─ Synthesize improvements
├─ Create improvement roadmap
└─ Mark telemetry as processed

[Findings distributed to other agents via structured insights]
↓
Remaining agents (7-11) receive PROCESSED insights:

Agent 7: Planner
├─ Receive synthesized findings from Agent 6
├─ Load Agent 7 rules from database
├─ Create implementation specifications
└─ Pass to Agent 8

Agent 8: CodeMod
├─ Receive specifications from Agent 7
├─ Load Agent 8 rules from database
├─ Generate improved code
├─ Add tests
├─ Commit locally
└─ Pass to Agent 9

Agent 9: Reviewer
├─ Receive code from Agent 8
├─ Load Agent 9 standards from database
├─ Verify quality & standards
├─ Approve or request changes
└─ Pass to Agent 10

Agent 10: Deployment
├─ Push to GitHub test branch
├─ Trigger GitHub Actions
├─ Monitor test results
└─ Pass to Agent 11

Agent 11: Merge & Release
├─ Create PR to main
├─ Load Agent 11 rules from database
├─ Merge when approved
├─ Tag release
└─ Deploy to production

Production Deployment ✅
    ↓ (sends BETTER telemetry)
Loop continues... 🔄
```

---

## 🗂️ Database Schema Structure

### Agent Rules Collection

```javascript
{
  agentId: Number,                     // 0-11
  agentName: String,                   // "Intake", "Scanner", etc.
  processesTelemetry: Boolean,         // Only true for Agents 5 & 6
  
  rules: [
    {
      name: String,                    // "check_outdated_deps"
      description: String,             // "Flag dependencies > 1 year old"
      severity: "critical|high|medium|low",
      enabled: Boolean,
      thresholds: Object              // Agent-specific thresholds
    }
  ],
  
  standards: [
    {
      name: String,                    // "code_style"
      description: String,
      rules: [String],
      enabled: Boolean
    }
  ],
  
  createdAt: Date,
  updatedAt: Date,
  lastModifiedBy: String              // User who modified
}
```

### Agent Rules Example

**Agent 1 (Scanner)** - No special rules, just analyzes
```javascript
{
  agentId: 1,
  agentName: "Scanner",
  processesTelemetry: false,
  rules: [],
  standards: []
}
```

**Agent 4 (Dependencies)** - Check tool versions
```javascript
{
  agentId: 4,
  agentName: "Dependencies",
  processesTelemetry: false,
  rules: [
    {
      name: "check_node_version",
      description: "Node.js should be within 2 major versions",
      severity: "high",
      enabled: true,
      thresholds: { maxAgeDays: 365 }
    },
    {
      name: "check_npm_packages",
      description: "NPM packages > 1 year old should be updated",
      severity: "medium",
      enabled: true,
      thresholds: { maxAgeDays: 365 }
    }
  ],
  standards: ["dependency_management"]
}
```

**Agent 5 (Feedback Analysis)** - PROCESSES TELEMETRY ⭐
```javascript
{
  agentId: 5,
  agentName: "Feedback Analysis",
  processesTelemetry: true,          // ← KEY DIFFERENCE
  rules: [
    {
      name: "analyze_error_patterns",
      description: "Group errors by type and frequency",
      severity: "critical",
      enabled: true,
      thresholds: { minFrequency: 5 }
    },
    {
      name: "identify_performance_issues",
      description: "Flag operations > 500ms",
      severity: "high",
      enabled: true,
      thresholds: { maxResponseTime: 500 }
    }
  ],
  standards: ["error_analysis", "performance_analysis"]
}
```

**Agent 6 (Complex Analysis)** - PROCESSES FINDINGS ⭐
```javascript
{
  agentId: 6,
  agentName: "Complex Analysis",
  processesTelemetry: true,          // ← Receives Agent 5 findings
  rules: [
    {
      name: "synthesize_improvements",
      description: "Combine related findings into roadmap",
      severity: "high",
      enabled: true
    }
  ],
  standards: ["improvement_synthesis"]
}
```

---

## 🔌 Telemetry Injection Scripts

### What Agent 2 Adds to Project

**For Node.js Projects:**
```javascript
// injected/telemetry-client.js
const TelemetryCollector = require('@fluxion/telemetry-client');

const telemetry = new TelemetryCollector({
  projectId: '{{ PROJECT_ID }}',
  projectKey: '{{ PROJECT_KEY }}',
  endpoint: '{{ TELEMETRY_ENDPOINT }}',  // e.g., https://fluxion.example.com/api/telemetry
  instanceId: process.env.INSTANCE_ID,
  
  // Showcase settings (3 min batches)
  batchSize: 50,
  flushInterval: 180000,  // 3 minutes
  retryAttempts: 3
});

// Auto-track errors globally
process.on('uncaughtException', (error) => {
  telemetry.error({
    message: error.message,
    code: 'UNCAUGHT_EXCEPTION',
    stack: error.stack,
    severity: 'critical'
  });
});

module.exports = telemetry;
```

**For Web Projects:**
```html
<!-- Injected telemetry script -->
<script src="{{ TELEMETRY_ENDPOINT }}/client/telemetry.js"></script>
<script>
  window.fluxionTelemetry = new TelemetryCollector({
    projectId: '{{ PROJECT_ID }}',
    projectKey: '{{ PROJECT_KEY }}',
    endpoint: '{{ TELEMETRY_ENDPOINT }}',
    batchSize: 20,
    flushInterval: 180000  // 3 minutes for showcase
  });
  
  // Track JavaScript errors
  window.addEventListener('error', (event) => {
    window.fluxionTelemetry.error({
      message: event.message,
      code: 'JS_ERROR',
      stack: event.error?.stack
    });
  });
</script>
```

---

## 📋 API Endpoints for Rules Management

### Get All Agent Rules

```http
GET /api/agents/rules
→ Returns all agent rules & standards for frontend display
```

**Response:**
```json
{
  "agents": [
    {
      "agentId": 0,
      "agentName": "Intake",
      "processesTelemetry": false,
      "rules": [],
      "standards": [],
      "description": "Clones GitHub projects and initializes storage"
    },
    {
      "agentId": 1,
      "agentName": "Scanner",
      "processesTelemetry": false,
      "rules": [],
      "standards": [],
      "description": "Analyzes project structure and detects languages"
    },
    {
      "agentId": 2,
      "agentName": "Telemetry Injector",
      "processesTelemetry": false,
      "rules": [
        {
          "name": "inject_error_tracking",
          "description": "Add global error tracking to project",
          "enabled": true
        },
        {
          "name": "inject_performance_monitoring",
          "description": "Add performance metrics collection",
          "enabled": true
        }
      ],
      "description": "Injects telemetry collection scripts into project code"
    },
    {
      "agentId": 4,
      "agentName": "Dependencies",
      "processesTelemetry": false,
      "rules": [
        {
          "name": "check_outdated_dependencies",
          "description": "Flag packages > 1 year old",
          "severity": "medium",
          "enabled": true,
          "thresholds": { "maxAgeDays": 365 }
        }
      ],
      "description": "Checks for outdated tools and libraries"
    },
    {
      "agentId": 5,
      "agentName": "Feedback Analysis",
      "processesTelemetry": true,
      "rules": [
        {
          "name": "analyze_error_patterns",
          "description": "Group and analyze error frequencies",
          "severity": "critical",
          "enabled": true
        }
      ],
      "description": "⭐ PROCESSES TELEMETRY - Analyzes errors, metrics, health"
    },
    {
      "agentId": 6,
      "agentName": "Complex Analysis",
      "processesTelemetry": true,
      "rules": [
        {
          "name": "synthesize_improvements",
          "description": "Combine findings into improvement roadmap",
          "severity": "high",
          "enabled": true
        }
      ],
      "description": "⭐ PROCESSES FINDINGS - Synthesizes Agent 5 insights"
    }
  ]
}
```

### Update Agent Rules

```http
POST /api/agents/rules/{agentId}
Content-Type: application/json

{
  "rules": [
    {
      "name": "check_outdated_dependencies",
      "enabled": true,
      "thresholds": { "maxAgeDays": 90 }
    }
  ]
}
```

### Get Agent Rule Details

```http
GET /api/agents/{agentId}/rules
→ Get specific agent's rules and standards
```

---

## 🎯 Key Differences: Agent Responsibilities

| Agent | Phase 1 | Phase 2 | Processes Telemetry |
|-------|---------|---------|---------------------|
| 0-4 | ✅ Analyzes code statically | ✅ Makes improvements | ❌ NO |
| 5 | - | ✅ Analyzes telemetry data | ✅ YES - From production |
| 6 | - | ✅ Synthesizes findings | ✅ YES - From Agent 5 |
| 7-11 | - | ✅ Improvements from 5-6 | ❌ NO - Structured insights |

---

## 🚀 Showcase Configuration

### Batch Timing (Reduced for Demo)
```javascript
// In telemetryService.js
batchSize: 50,
flushInterval: 180000,  // 3 minutes (was 5 min)
```

### Project Lifecycle Example

**Time: 0s** - Add GitHub project
```
POST /api/projects
{ "githubUrl": "https://github.com/example/app" }
→ Cloned to ~/.fluxion/projects/example-app/
```

**Time: 1m** - Analysis complete
```
Agent 0-4 finish analysis
Agent 2 injects telemetry scripts
Changes committed locally
```

**Time: 2m** - Ready to update
```
User sees recommendation: "Update Node.js from 14 to 18"
Improvements merged to GitHub test branch
```

**Time: 5m** - Running in production
```
Project deployed with telemetry enabled
Starts sending metrics/errors
```

**Time: 6m** - First telemetry batch arrives
```
Agent 5 processes first batch
Identifies issues
```

**Time: 8m** - Second agent acts
```
Agent 6 synthesizes findings
Improvement plan created
```

**Time: 10m** - Improvements deployed
```
Agents 7-11 generate & deploy code improvements
```

**Time: 12m** - Better metrics in
```
Production sends better telemetry
Loop continues...
```

---

## 📁 Project Storage Structure

```
~/.fluxion/projects/example-app/
├── source/                      # Git clone
│   ├── .git/
│   ├── src/
│   ├── package.json
│   └── injected/                # NEW: Telemetry scripts
│       ├── telemetry-client.js
│       └── telemetry-config.js
├── changes/                      # Improvements
├── reports/                      # Analysis results
├── telemetry/                    # Local telemetry backups
├── backups/                      # Auto-backups
├── config.json                   # Project metadata
└── history.json                  # All improvements
```

---

## 🎯 Frontend Sections

### 1. Dashboard
- List of added projects
- Status of each (analyzing, deployed, improving)
- Last telemetry received
- Improvement count

### 2. Agent Rules & Standards (NEW)
- View all agent rules
- Toggle rules on/off
- Edit rule thresholds
- See which agents process telemetry (highlight 5 & 6)
- Standard definitions

### 3. Project Details
- Project analysis results
- Telemetry data & charts
- Improvement history
- Current running version

### 4. Telemetry Viewer
- Real-time telemetry data
- Grouped by type (errors, metrics, health)
- Filters & search
- Improvement recommendations from Agent 5-6

---

## 💾 Rules Storage Examples

### Time Window Rule
```javascript
{
  agentId: 5,
  ruleName: "identify_slow_operations",
  description: "Flag operations slower than threshold",
  threshold: { maxResponseTime: 500 },  // milliseconds
  enabled: true,
  severity: "high"
}
```

### Pattern Rule
```javascript
{
  agentId: 5,
  ruleName: "detect_error_spike",
  description: "Alert if error rate > threshold",
  threshold: { maxErrorRate: 0.05 },  // 5%
  enabled: true,
  severity: "critical"
}
```

### Version Rule
```javascript
{
  agentId: 4,
  ruleName: "check_node_freshness",
  description: "Node.js version should be recent",
  threshold: { maxAgeDays: 730 },  // 2 years
  enabled: true,
  severity: "medium"
}
```

---

## 🔄 Data Flow Diagram (Detailed)

```
┌─ PHASE 1: INITIAL ANALYSIS (No Telemetry) ─┐
│                                              │
│  GitHub URL                                  │
│   ↓                                          │
│  Agent 0: Intake                             │
│   ├─ Clone repo                              │
│   └─ → Agent 1                               │
│                                              │
│  Agent 1: Scanner                            │
│   ├─ Analyze structure                       │
│   └─ → Agent 2                               │
│                                              │
│  Agent 2: Telemetry Injector ✨              │
│   ├─ Add tracking scripts                    │
│   ├─ Inject config & API keys                │
│   └─ → Agent 3                               │
│                                              │
│  Agent 3: Static Analysis                    │
│   ├─ Code quality                            │
│   └─ → Agent 4                               │
│                                              │
│  Agent 4: Dependencies                       │
│   ├─ Load rules from DB                      │
│   ├─ Check tool versions                     │
│   ├─ No telemetry data                       │
│   └─ → Improvements (GitHub)                 │
│                                              │
│  ↓ Deploy with Telemetry                     │
│                                              │
└──────────────────────────────────────────────┘

┌─ PHASE 2: CONTINUOUS IMPROVEMENT ────────────┐
│                                               │
│  Production Project Running                  │
│   ↓ (sends telemetry to endpoint)            │
│                                               │
│  Telemetry Endpoint (/api/telemetry)        │
│   ↓ (store + queue)                         │
│                                               │
│  Unprocessed Queue                           │
│   ↓                                          │
│  ⭐ Agent 5: Feedback Analysis               │
│   ├─ Load rules from DB                      │
│   ├─ Process errors, metrics, health         │
│   ├─ Mark telemetry processed                │
│   └─ Send findings to Agent 6                │
│                                              │
│  ⭐ Agent 6: Complex Analysis               │
│   ├─ Load rules from DB                      │
│   ├─ Receive findings from Agent 5           │
│   ├─ Synthesize improvements                 │
│   └─ Create roadmap                         │
│                                              │
│  [Structured Insights Sent to Agents 7-11]  │
│                                              │
│  Agent 7: Planner                            │
│   ├─ Receive synthesized insights            │
│   └─ Create specs                            │
│                                              │
│  Agent 8: CodeMod                            │
│   ├─ Generate code improvements              │
│   └─ Commit locally                          │
│                                              │
│  Agent 9-11: Review & Deploy                 │
│   └─ Push to GitHub & deploy                 │
│                                              │
│  Production (Improved) ✅                    │
│   ↓ (Better telemetry)                       │
│   ↻ Loop continues                           │
│                                              │
└──────────────────────────────────────────────┘
```

---

## ✨ Summary

**Key Concept**: Fluxion is a **project housing system** that:
1. ✅ Stores projects locally (can add/remove)
2. ✅ Injects telemetry scripts automatically
3. ✅ Only Agents 5-6 process telemetry
4. ✅ All rules stored in database (configurable)
5. ✅ Frontend shows all agent rules & standards
6. ✅ Continuous feedback loop after deployment

**Showcase Settings**: Batches every 3 minutes (180 seconds)

**Agents Processing Telemetry**: Only Agents 5 & 6 (clearly marked ⭐)

---

**Version**: 2.2.0  
**Date**: 2025-12-14  
**Status**: Project Housing Architecture Complete
