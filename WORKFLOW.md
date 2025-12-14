# Fluxion GitHub Integration Workflow

## Complete Flow: From Repository to Pull Request

```
┌─────────────────────────────────────────────────────────────────┐
│  User: Upload GitHub Repository or ZIP                         │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│  Step 1: Enable GitHub Push (Optional)                         │
│  - Provide GitHub token                                        │
│  - Set target repository & branch                              │
│  - Configure PR creation                                       │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│  Step 2: Queue Analysis Job                                    │
│  POST /projects/:id/run-analysis                               │
│  ├─ Job sent to Redis queue                                    │
│  └─ Project status: "queued"                                   │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│  Step 3: Worker Processes Analysis (10 Agents)                 │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ AI-0: Intake      ✓ Load project                           │ │
│  │ AI-1: Scanner     ✓ Detect languages (Python, Django, etc)│ │
│  │ AI-2: Static      ✓ Code quality analysis                 │ │
│  │ AI-3: Deps        ✓ Check security & updates              │ │
│  │ AI-4: Instrument  ✓ Optional telemetry                    │ │
│  │ AI-5: Feedback    ✓ Collect runtime data                  │ │
│  │ AI-6: Analysis    ✓ Analyze feedback                      │ │
│  │ AI-7: Planner     ✓ Plan improvements                     │ │
│  │ AI-8: Modifier    ✓ Apply code changes                    │ │
│  │ AI-9: Reviewer    ✓ Generate final report                 │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│  Step 4: Apply Improvements (if GitHub push enabled)           │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ Initialize Git Repository                                 │ │
│  │ Fetch latest from origin                                  │ │
│  │ Create feature branch: ai-improvements-<timestamp>        │ │
│  │ Apply code modifications                                  │ │
│  │ Create improvement documentation                          │ │
│  │ Stage all changes: git add -A                             │ │
│  │ Commit with detailed message                              │ │
│  │ Push to feature branch: git push -u origin feature        │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│  Step 5: Create GitHub Pull Request (if enabled)               │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ POST /repos/:owner/:repo/pulls (GitHub API)               │ │
│  │ ├─ Title: "AI-Powered Code Improvements"                  │ │
│  │ ├─ Head: ai-improvements-<timestamp>                      │ │
│  │ ├─ Base: main (or configured branch)                      │ │
│  │ ├─ Body: Detailed list of improvements                    │ │
│  │ └─ Returns: PR URL & #number                              │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│  Step 6: User Reviews & Merges                                 │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ GitHub: Pull Request Created                              │ │
│  │ ├─ Branch: ai-improvements-<timestamp>                    │ │
│  │ ├─ Files changed with diffs visible                       │ │
│  │ ├─ CI/CD checks (if configured)                           │ │
│  │ ├─ User reviews changes                                   │ │
│  │ ├─ User approves & merges PR                              │ │
│  │ └─ Changes now in main branch                             │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│  ✓ Complete: Your GitHub repo now has AI-powered improvements!  │
└─────────────────────────────────────────────────────────────────┘
```

## Feature Branch Strategy

```
main branch (protected)
│
├─ ai-improvements-1702546800000  ← New feature branch with improvements
│  ├─ README_IMPROVEMENTS.md       ← Improvement documentation
│  ├─ package.json                 ← Updated dependencies
│  └─ src/index.js                 ← Code improvements
│
└─ Creates Pull Request: main ← ai-improvements-1702546800000
   │
   └─ User reviews and approves
      │
      └─ Merge to main ✓
```

## API Call Sequence

```
1. POST /projects
   └─ Create project from GitHub repo
      Response: { _id: "63a9...", repoUrl, ... }

2. POST /projects/:id/github-push/enable
   └─ Configure GitHub push
      Body: { repoUrl, gitHubToken, branch, createPullRequest }
      Response: { ok: true, pushConfig: {...} }

3. POST /projects/:id/run-analysis
   └─ Start analysis pipeline
      Response: { ok: true, queued: true }

4. GET /projects/:id/stream (EventSource)
   └─ Monitor real-time progress
      Events:
      ├─ type: "agent", data: { agent: 0, status: "completed" }
      ├─ type: "agent", data: { agent: 1, status: "completed" }
      ├─ ...
      ├─ type: "report", data: { score: 75 }
      └─ type: "github_push", data: { status: "success", url: "..." }

5. GET /projects/:id/github-push/status
   └─ Check push result
      Response: {
        pushConfig: { enabled: true, repoUrl, branch, ... },
        pushResult: { 
          status: "success",
          message: "Improvements pushed to ai-improvements-...",
          pushUrl: "https://github.com/.../pull/123",
          timestamp: "..."
        }
      }
```

## Security Flow

```
1. User provides GitHub token:
   POST /projects/:id/github-push/enable
   └─ Token stored in project.pushConfig.gitHubToken
   
2. During analysis, token is used for:
   ├─ Authenticating git push (git push https://token@github.com/...)
   └─ Creating pull requests (GitHub API Authorization header)

3. Token never exposed in:
   ├─ API responses
   ├─ Frontend code
   └─ Logs (sanitized before logging)

4. Best practices:
   ├─ Use GitHub Personal Access Token (not password)
   ├─ Token with minimal "repo" scope only
   ├─ Regenerate tokens periodically
   └─ (Production) Encrypt tokens at rest in database
```

## Error Handling

```
Analysis succeeds but push fails:
│
├─ pushResult.status = "failed"
├─ pushResult.message = "Error message"
├─ Analysis report still generated and available
└─ Feature branch may be partially created
   └─ Can manually complete or delete if needed

Common push failures:
├─ Invalid GitHub token
│  └─ Fix: Generate new token, re-enable push
│
├─ No write access to repository
│  └─ Fix: Token needs "repo" scope
│
├─ Network error during push
│  └─ Fix: Check connectivity, retry analysis
│
└─ Branch already exists
   └─ Fix: Delete feature branch, retry
```

## Monitoring & Status

```
Real-time monitoring via SSE:
$ curl http://localhost:4000/projects/:id/stream

Sample output:
data: {"type":"agent","agent":0,"status":"completed"}
data: {"type":"agent","agent":1,"status":"completed"}
data: {"type":"agent","agent":2,"status":"completed"}
...
data: {"type":"github_push","result":{"status":"success","pushUrl":"https://..."}}

Or check status manually:
$ curl http://localhost:4000/projects/:id
$ curl http://localhost:4000/projects/:id/github-push/status
$ curl http://localhost:4000/projects/:id/report
```

## Diagram: Agent-by-Agent Processing

```
Project Input
│
├─ AI-0: Intake
│  └─ Validates project structure
│     Output: projectId, name, sourceType, localPath
│
├─ AI-1: Scanner  
│  └─ Detects: Python, Django, Flask, React, etc.
│     Output: languages, frameworks, hasTests, lines
│
├─ AI-2: Static Analysis
│  └─ Code quality issues, patterns
│     Output: issues, metrics, quality_score
│
├─ AI-3: Dependency Audit
│  └─ npm audit, outdated packages, security
│     Output: vulnerabilities, updates available
│
├─ AI-4: Instrumentation (if consent)
│  └─ Optional: Inject safe telemetry
│     Output: telemetry files added
│
├─ AI-5: Feedback Collection
│  └─ Aggregate runtime feedback
│     Output: feedback summary
│
├─ AI-6: Feedback Analysis
│  └─ Analyze patterns in feedback
│     Output: insights, recommendations
│
├─ AI-7: Improvement Planner
│  └─ Create improvement plan
│     Output: improvements list, priority
│
├─ AI-8: Code Modifier  ←─── Creates diffs for GitHub push
│  └─ Apply safe improvements
│     Output: diffs, rollback info
│
├─ AI-9: Reviewer
│  └─ Final review & report generation
│     Output: final_report, score, recommendations
│
└─ GitHub Push (if enabled)
   └─ Commit and push changes
      Output: PR URL, push status
      
Final outputs:
├─ Database: project metadata, report, push status
├─ GitHub: feature branch with improvements
├─ GitHub: pull request for review
└─ Frontend: real-time updates via SSE
```
