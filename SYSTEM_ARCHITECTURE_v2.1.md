# System Architecture v2.1 - GitHub-Only with Telemetry Loop

## Overview

The system now works as a **project monitoring and continuous improvement platform** that:

1. **Stores projects locally** - GitHub repos cloned to `~/.fluxion/projects/`
2. **Receives telemetry** - Running projects send data to `/api/telemetry`
3. **Processes feedback** - AI agents analyze telemetry to improve projects
4. **Applies improvements** - Changes pushed back to GitHub test branch
5. **Verifies & deploys** - Full CI/CD pipeline for testing & production

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    FLUXION SYSTEM ARCHITECTURE                  │
│                      (v2.1 with Telemetry)                      │
└─────────────────────────────────────────────────────────────────┘

PART 1: PROJECT SETUP & STORAGE
════════════════════════════════════════════════════════════════

Developer
   │
   ├─ Add Project (GitHub URL)
   │  └─→ POST /api/projects
   │
   └─→ [Fluxion System]
       │
       ├─ Clone GitHub repo to ~/.fluxion/projects/{projectId}/source
       ├─ Create local directories (changes, reports, telemetry, backups)
       └─ Initialize config.json and history.json

PART 2: PROJECT MONITORING (RUNNING IN PRODUCTION)
════════════════════════════════════════════════════════════════

Running Application (Production)
   │
   ├─ Collects Metrics
   │  ├─ Response times
   │  ├─ Error rates
   │  ├─ Memory/CPU usage
   │  └─ User behavior
   │
   └─→ Sends Telemetry to Fluxion
       │
       POST /api/telemetry
       Headers:
         X-Project-ID: {projectId}
         X-Project-Key: {secretKey}
         X-Instance-ID: {instanceId}
       │
       Body: { type: 'error|metric|event|performance|health', data: {...} }

PART 3: TELEMETRY STORAGE & AGGREGATION
════════════════════════════════════════════════════════════════

Fluxion Telemetry Service
   │
   ├─ Receive /api/telemetry (single) or /api/telemetry/batch
   ├─ Store in MongoDB (Telemetry collection)
   │  └─ Indexed by: projectId, timestamp, type, severity
   │
   ├─ Save locally: ~/.fluxion/projects/{projectId}/telemetry/{timestamp}.json
   │
   └─→ Queue for Agent Processing (High/Normal/Low priority)

PART 4: AI AGENT PROCESSING (CONTINUOUS IMPROVEMENT LOOP)
════════════════════════════════════════════════════════════════

Telemetry Queue
   │
   ├─ Critical/High Priority: Errors, Health Issues → Agent 5,6
   ├─ Normal Priority: Metrics, Performance → Agent 2,3
   └─ Low Priority: Events, User behavior → Agent 1,7

Agent Pipeline (Modified for Telemetry)
   │
   ├─ Agent 0: Project Intake (initial setup)
   ├─ Agent 1: Scanner (detect languages - now includes telemetry analysis)
   ├─ Agent 2: Static Analysis (code quality)
   ├─ Agent 3: Dependencies (security + telemetry-based updates)
   ├─ Agent 4: Instrumentation (logging suggestions from telemetry)
   ├─ Agent 5: Feedback Analysis (combines telemetry + code feedback)
   ├─ Agent 6: Complex Analysis (synthesizes improvements from telemetry)
   ├─ Agent 7: Planner (creates improvement specs based on telemetry)
   ├─ Agent 8: CodeMod (generates code improvements)
   ├─ Agent 9: Reviewer (validates against standards)
   ├─ Agent 10: Deployment (deploys to staging)
   └─ Agent 11: Merge (merges to main)

PART 5: LOCAL CHANGES & GITHUB PUSH
════════════════════════════════════════════════════════════════

Agent 8 Generates Improvements
   │
   └─→ Save to ~/.fluxion/projects/{projectId}/changes/
       │
       ├─ Write improved files to source/
       ├─ Commit locally: "Improvements by Fluxion AI agents"
       │
       └─→ Push to GitHub (test branch)
           │
           POST /api/projects/{projectId}/push
           │
           └─→ git push origin test

PART 6: GITHUB WORKFLOW & DEPLOYMENT
════════════════════════════════════════════════════════════════

GitHub test Branch
   │
   ├─ Triggers GitHub Actions workflow
   ├─ Tests pass/fail
   ├─ Agent 9 reviews
   │
   └─→ If approved:
       ├─ Agent 10: Deploy to staging
       ├─ Health checks pass
       │
       └─→ Agent 11: Merge to main
           ├─ Create release
           ├─ Tag version
           │
           └─→ GitHub Actions: Deploy to production

PART 7: FEEDBACK LOOP CONTINUES
════════════════════════════════════════════════════════════════

Production Deployment
   │
   ├─ New version running in production
   ├─ Sends NEW telemetry data
   │
   └─→ Loop back to PART 3 (continuous improvement)


CONTINUOUS FEEDBACK LOOP:
═════════════════════════

┌──────────────────────────────────────────┐
│     Production Application                │
│  (Sends telemetry continuously)           │
└──────────┬───────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────┐
│  Telemetry Collection Service            │
│  (Stores in MongoDB + local JSON)         │
└──────────┬───────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────┐
│  AI Agent Pipeline                       │
│  (Analyzes & suggests improvements)      │
└──────────┬───────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────┐
│  Code Generation (Agent 8)               │
│  (Improved code + tests)                 │
└──────────┬───────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────┐
│  Quality Gate (Agent 9)                  │
│  (Code review & approval)                │
└──────────┬───────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────┐
│  Deployment (Agent 10-11)                │
│  (Staging → Production)                  │
└──────────┬───────────────────────────────┘
           │
           ▼
           ↻ (Loop: Better code → Better metrics → Better improvements)
```

## Key Components

### 1. Local Project Storage (`localProjectStorage.js`)

Stores everything locally in `~/.fluxion/projects/{projectId}/`:

```
~/.fluxion/projects/
├── owner-repo/
│   ├── source/               (git clone of GitHub repo)
│   │   ├── .git
│   │   ├── src/
│   │   ├── package.json
│   │   └── ... (all project files)
│   │
│   ├── changes/              (improvements applied)
│   │   ├── 1702620800000.json
│   │   └── 1702621900000.json
│   │
│   ├── reports/              (analysis reports)
│   │   ├── agent-8-review.json
│   │   └── pipeline-summary.json
│   │
│   ├── telemetry/            (production telemetry data)
│   │   ├── 1702620800000.json
│   │   ├── 1702621900000.json
│   │   └── ...
│   │
│   ├── backups/              (before each improvement set)
│   │   ├── backup-1702620800000/
│   │   └── backup-1702621900000/
│   │
│   ├── config.json           (project metadata & settings)
│   └── history.json          (all improvements, deployments, rollbacks)
```

### 2. Telemetry Service (`telemetryService.js`)

Endpoints for receiving and storing telemetry:

```
POST /api/telemetry
  - Receive single telemetry entry
  - Store in MongoDB
  - Save locally as JSON

POST /api/telemetry/batch
  - Receive multiple entries at once

GET /api/telemetry/:projectId
  - Retrieve project telemetry
  - Filter by type, severity, processed status

GET /api/telemetry/:projectId/summary
  - Aggregated stats (errors, metrics, health)
  - Time-based filtering (days)
```

### 3. Projects API (`projectsApi.js`)

Endpoints for project management:

```
POST /api/projects
  - Add new GitHub repository
  - Clone to local storage
  - Initialize configuration

GET /api/projects
  - List all added projects

GET /api/projects/:projectId
  - Project details & stats
  - History of improvements

GET /api/projects/:projectId/telemetry
  - Telemetry summary for project

POST /api/projects/:projectId/push
  - Push local changes to GitHub test branch
```

## Single API Key Implementation

**All 12 agents share one AI_API_KEY** because:

1. ✅ Sequential execution (no parallel API calls)
2. ✅ Rate limiting applies to entire pipeline (not per-agent)
3. ✅ Reduces complexity (one key to manage)
4. ✅ Easier to rotate/update
5. ✅ Cost-efficient (single billing)

Configuration:
```bash
export AI_API_KEY="sk-..."  # All agents use this
export AI_MODEL="gpt-4o-mini"
export AI_RATE_LIMIT_CAPACITY=100
export AI_RATE_LIMIT_RPS=10
```

## GitHub-Only Support

**No ZIP files** - only GitHub repositories:

- ✅ All changes pushed to GitHub for deployment
- ✅ Git history maintained locally
- ✅ Test branch for improvements
- ✅ Native GitHub Actions integration
- ✅ Semantic versioning with git tags
- ✅ PR workflow for reviews

When adding a project:
```bash
POST /api/projects
{
  "githubUrl": "https://github.com/owner/repo",
  "name": "Project Name"
}
```

## Telemetry Types & Processing Priority

### High Priority (Process immediately)
- **Errors**: Stack traces, crash data
- **Critical Health**: Service down, major issues
- **Security**: Vulnerabilities detected

### Normal Priority (Batch processing)
- **Metrics**: Response times, memory, CPU
- **Performance**: Slow operations
- **Warnings**: Non-critical issues

### Low Priority (Periodic processing)
- **Events**: Feature usage, user actions
- **Info**: Debug information
- **Logs**: General logging data

## Example: Telemetry Flow

### 1. Production App Sends Error

```javascript
// In your running application
fetch('https://fluxion.example.com/api/telemetry', {
  method: 'POST',
  headers: {
    'X-Project-ID': 'owner-repo',
    'X-Project-Key': 'pk_live_xxx',
    'X-Instance-ID': 'prod-server-1',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    type: 'error',
    data: {
      message: 'Database connection timeout',
      stack: '...',
      code: 'TIMEOUT',
      frequency: 5  // Happened 5 times
    }
  })
});
```

### 2. Fluxion Receives & Stores

```
Telemetry Service:
├─ Store in MongoDB
├─ Save to ~/.fluxion/projects/owner-repo/telemetry/1702620800000.json
└─ Queue for Agent 5 (Feedback Analysis)
```

### 3. Agent Pipeline Processes

```
Agent 5: Reads unprocessed telemetry
  ├─ Analyzes error pattern
  ├─ Identifies root cause
  └─ Creates improvement recommendation

Agent 6: Synthesizes findings
  └─ Creates improvement roadmap

Agent 7: Plans implementation
  └─ Creates code specifications

Agent 8: Generates code fix
  ├─ Improves database connection handling
  ├─ Adds retry logic with exponential backoff
  ├─ Generates tests
  └─ Commits to local source

Agent 9: Code review
  ├─ Tests pass ✓
  ├─ Standards met ✓
  └─ Approves ✓

Agent 10: Deploy to staging
  └─ Verify health ✓

Agent 11: Merge to main
  └─ Release v1.2.3 with fix
```

### 4. Improved Version Deployed

```
Production gets patched version
  ↓
Sends NEW telemetry (improved metrics)
  ↓
Loop continues...
```

## Data Persistence

### Local (Filesystem)
- Source code: `~/.fluxion/projects/{projectId}/source`
- Changes: `~/.fluxion/projects/{projectId}/changes`
- Telemetry: `~/.fluxion/projects/{projectId}/telemetry`
- Reports: `~/.fluxion/projects/{projectId}/reports`
- Backups: `~/.fluxion/projects/{projectId}/backups`

### Central (MongoDB)
- Telemetry data (indexed for queries)
- Project configurations
- Agent processing history
- Deployment records

### GitHub
- Source code (pushed from local)
- Improvement commits (test branch)
- Releases & tags (main branch)
- PR history (agent-created PRs)

## Configuration

### Project Config (`~/.fluxion/projects/{projectId}/config.json`)

```json
{
  "projectId": "owner-repo",
  "githubUrl": "https://github.com/owner/repo",
  "createdAt": "2025-12-14T10:30:00Z",
  "metadata": {
    "name": "My Project",
    "description": "Project description"
  },
  "status": "initialized",
  "deploymentStatus": "pending",
  "telemetryConfig": {
    "enabled": true,
    "endpoint": "https://fluxion.example.com/api/telemetry",
    "batchSize": 50,
    "flushInterval": 300000  // 5 minutes
  },
  "agents": {
    "enableErrorProcessing": true,
    "enableMetricsProcessing": true,
    "enableAutoFix": true,
    "minCoverageForDeploy": 80
  }
}
```

## Next Steps

1. **Configure telemetry in running app**
   ```javascript
   // Client-side telemetry collection
   import TelemetryCollector from '@fluxion/telemetry-client';
   const collector = new TelemetryCollector({
     projectId: 'owner-repo',
     projectKey: 'pk_live_xxx',
     endpoint: 'https://fluxion.example.com/api/telemetry'
   });
   ```

2. **Add project to Fluxion**
   ```bash
   curl -X POST https://fluxion.example.com/api/projects \
     -H "Content-Type: application/json" \
     -d '{
       "githubUrl": "https://github.com/owner/repo",
       "name": "My Project"
     }'
   ```

3. **Deploy to production**
   - Running app sends telemetry
   - AI agents analyze continuously
   - Improvements applied to test branch
   - Pipeline deploys when ready

4. **Monitor improvements**
   ```bash
   # View telemetry data
   curl https://fluxion.example.com/api/projects/owner-repo/telemetry
   
   # View project status
   curl https://fluxion.example.com/api/projects/owner-repo
   ```

---

**Version**: 2.1  
**API Key**: Single key for all agents  
**Source Support**: GitHub only (no ZIP)  
**Local Storage**: `~/.fluxion/projects/`  
**Telemetry**: Real-time via `/api/telemetry`  
**Continuous**: Feedback loop improves code automatically
