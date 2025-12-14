# System Architecture (v2.0)

## Complete 12-Agent Pipeline

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    12-AGENT AUTOMATED IMPROVEMENT PIPELINE                    │
│                         (ALL Agents Require AI_API_KEY)                      │
└──────────────────────────────────────────────────────────────────────────────┘

                                    INPUT
                                      │
                                      ▼
                    ┌─────────────────────────────────┐
                    │   Project Code + Configuration   │
                    │  (Any branch with changes)       │
                    └─────────────────────────────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    │ PHASE 1: ANALYSIS (Read-Only)     │
                    └─────────────────────────────────┘
                                      │
                ┌─────────────┬───────┼───────┬─────────────┐
                │             │       │       │             │
        ┌───────▼──────┐ ┌────▼──┐ ┌─▼──┐ ┌─▼───┐ ┌────▼────────┐
        │  Agent 0     │ │Agent 1│ │ .. │ │ ..  │ │  Agent 6     │
        │  Intake      │ │Scanner│ │    │ │     │ │  Analysis    │
        │              │ │       │ │    │ │     │ │ (Synthesis)  │
        └───────┬──────┘ └────┬──┘ └─┬──┘ └─┬───┘ └────┬────────┘
                │             │      │      │          │
                │  Project    │      │      │          │
                │  Metadata   │  Languages  Dependencies, etc.
                │             │      │      │          │
                └─────────────┴──────┴──────┴──────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    │ PHASE 2: PLANNING (LLM-Driven)    │
                    └─────────────────────────────────┘
                                      │
                              ┌───────▼────────┐
                              │   Agent 7      │
                              │   AI Planner   │
                              │                │
                              │  Specs         │
                              │  Templates     │
                              │  Strategy      │
                              └───────┬────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    │ PHASE 3: IMPLEMENTATION (Test BR) │
                    └─────────────────────────────────┘
                                      │
                              ┌───────▼────────┐
                              │   Agent 8      │
                              │   CodeMod      │
                              │                │
                              │  Improved Code │
                              │  Tests         │
                              │  Commits       │
                              └───────┬────────┘
                                      │
                        ┌─────────────▼─────────────┐
                        │   test branch commit      │
                        └─────────────┬─────────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    │ PHASE 4: QUALITY GATE (Blocking)  │
                    └─────────────────────────────────┘
                                      │
                              ┌───────▼────────┐
                              │   Agent 9      │
                              │   Reviewer     │
                              │                │
                              │  Standards ✓   │
                              │  Tests ✓       │
                              │  Security ✓    │
                              │  Approval ✓    │
                              └───────┬────────┘
                                      │
                        ┌─────────────▼─────────────┐
                        │  APPROVED? Blocks if NO   │
                        └─────────────┬─────────────┘
                                      │
                                      ▼ YES
                    ┌─────────────────────────────────┐
                    │ PHASE 5: DEPLOYMENT (Staging)   │
                    └─────────────────────────────────┘
                                      │
                              ┌───────▼────────┐
                              │  Agent 10      │
                              │  Deployment    │
                              │                │
                              │  Deploy        │
                              │  Health Check  │
                              │  Monitor       │
                              │  Rollback?     │
                              └───────┬────────┘
                                      │
                        ┌─────────────▼─────────────┐
                        │  Staging Deployment       │
                        │  Health Metrics OK?       │
                        └─────────────┬─────────────┘
                                      │
                                      ▼ YES
                    ┌─────────────────────────────────┐
                    │ PHASE 6: INTEGRATION (Main BR)  │
                    └─────────────────────────────────┘
                                      │
                              ┌───────▼────────┐
                              │  Agent 11      │
                              │  Merge Manager │
                              │                │
                              │  Create PR     │
                              │  Merge        │
                              │  Tag Version   │
                              │  Release Notes │
                              └───────┬────────┘
                                      │
                        ┌─────────────▼─────────────┐
                        │   Merged to main          │
                        │   Release tagged          │
                        └─────────────┬─────────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    │ PHASE 7: PRODUCTION (GitHub AC)  │
                    └─────────────────────────────────┘
                                      │
                ┌─────────────┬───────┼───────┬─────────────┐
                │             │       │       │             │
            ┌───▼──┐      ┌────▼──┐ ┌─▼──┐ ┌─▼───┐    ┌─────▼────┐
            │ Build │      │ Tests │ │ .. │ │Deploy│    │ Monitor  │
            │       │      │       │ │    │ │      │    │          │
            └───┬───┘      └────┬──┘ └─┬──┘ └──┬───┘    └─────┬────┘
                │               │      │       │              │
                └───────────────┴──────┴───────┴──────────────┘
                                      │
                                      ▼
                        ┌──────────────────────────┐
                        │  PRODUCTION DEPLOYMENT   │
                        │  (Complete & Automated)  │
                        └──────────────────────────┘
```

## Agent Dependencies & Data Flow

```
                            ┌──────────────┐
                            │ Input: Code  │
                            └──────┬───────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   Agent 0: Intake & Metadata │
                    │   Requires: AI_API_KEY ✓    │
                    └──────────────┬──────────────┘
                                   │ (projectId, metadata)
                    ┌──────────────▼──────────────┐
                    │   Agent 1: Scanner          │
                    │   Requires: AI_API_KEY ✓    │
                    │   Input: projectId          │
                    └──────────────┬──────────────┘
                                   │ (languages, frameworks)
                    ┌──────────────┬──────────────┐
                    │              │              │
        ┌───────────▼──┐  ┌────────▼────┐  ┌─────▼──────────┐
        │  Agent 2:    │  │  Agent 3:    │  │  Agent 4:      │
        │  Static      │  │  Dependencies│  │  Instrumentation
        │  Analysis    │  │              │  │                │
        │ (AI_KEY ✓)   │  │  (AI_KEY ✓)  │  │  (AI_KEY ✓)    │
        └────┬─────────┘  └────┬─────────┘  └──────┬──────────┘
             │                 │                    │
             │       ┌─────────┼────────┐           │
             │       │         │        │           │
        ┌────▼───────▼─────────▼────────▼───────────▼──┐
        │   Agent 5: Feedback Loop                     │
        │   (Synthesize all findings)                  │
        │   Requires: AI_API_KEY ✓                     │
        └────┬──────────────────────────────────────────┘
             │ (improvement priorities)
        ┌────▼──────────────────────────────────┐
        │   Agent 6: Complex Analysis           │
        │   (Synthesize → Roadmap)              │
        │   Requires: AI_API_KEY ✓              │
        └────┬──────────────────────────────────┘
             │ (implementation roadmap, risks)
        ┌────▼──────────────────────────────────┐
        │   Agent 7: AI Planner                 │
        │   (Create specs)                      │
        │   Requires: AI_API_KEY ✓              │
        │   ⚠️  HEAVY LLM USAGE                 │
        └────┬──────────────────────────────────┘
             │ (detailed specs, code templates)
        ┌────▼──────────────────────────────────┐
        │   Agent 8: CodeMod                    │
        │   (Generate improved code)            │
        │   Requires: AI_API_KEY ✓              │
        │   ⚠️  HEAVY LLM USAGE                 │
        │   🔒 Must pass code-standards.json    │
        │   → Commits to test branch            │
        └────┬──────────────────────────────────┘
             │ (improved code, tests, commits)
        ┌────▼──────────────────────────────────┐
        │   GitHub Actions                      │
        │   (Lint, test, security checks)       │
        └────┬──────────────────────────────────┘
             │ (test results, coverage, errors)
        ┌────▼──────────────────────────────────┐
        │   Agent 9: Code Reviewer              │
        │   (Validate standards)                │
        │   Requires: AI_API_KEY ✓              │
        │   🔒 BLOCKING if issues found         │
        │   ✓ Approves if all pass              │
        └────┬──────────────────────────────────┘
             │ (approval ✓ or blockers ✗)
        ┌────▼──────────────────────────────────┐
        │   Agent 10: Deployment                │
        │   (Deploy to staging)                 │
        │   Requires: AI_API_KEY ✓              │
        │   🔒 Only if Agent 9 approved         │
        │   → Deploys to staging env            │
        │   → Health check + Monitor            │
        │   → Auto-rollback if failed           │
        └────┬──────────────────────────────────┘
             │ (deployment status, health metrics)
        ┌────▼──────────────────────────────────┐
        │   Agent 11: Merge Manager             │
        │   (Merge test → main)                 │
        │   Requires: AI_API_KEY ✓              │
        │   🔒 Only if all previous pass        │
        │   → Creates PR                        │
        │   → Merges to main                    │
        │   → Creates release tag               │
        │   → Updates version                   │
        └────┬──────────────────────────────────┘
             │ (merge commit, release tag)
        ┌────▼──────────────────────────────────┐
        │   GitHub Actions (Production)         │
        │   (Final tests, build, deploy)        │
        │   → Production deployment             │
        │   → Health monitoring                 │
        │   → Slack/GitHub notifications        │
        └────┬──────────────────────────────────┘
             │
             ▼
        ✅ COMPLETE: Improved code in production
```

## Governance & Rules System

```
┌─────────────────────────────────────────────────────────────┐
│              GOVERNANCE & RULES SYSTEM (v2)                 │
└─────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────┐
│  backend/src/config/agentGovernance.js                     │
│  ├─ Global Requirements                                    │
│  │  ├─ ALL agents require AI_API_KEY (MANDATORY)          │
│  │  ├─ Rules loaded from external JSON files              │
│  │  └─ Standards enforcement enabled                       │
│  │                                                          │
│  ├─ Agent 0-11 Configuration                              │
│  │  ├─ Name, description, dependencies                    │
│  │  ├─ Input/output requirements                          │
│  │  ├─ LLM usage level (light/medium/heavy)              │
│  │  ├─ Timeout and retry settings                         │
│  │  └─ Reference to rules files                           │
│  │                                                          │
│  └─ Execution Rules                                        │
│     ├─ API key validation (before each agent)             │
│     ├─ Rules loading (from JSON files)                    │
│     ├─ Standards enforcement (blocking)                    │
│     ├─ Agent ordering (strict sequence)                   │
│     └─ Git branching (test branch only)                   │
└────────────────────────────────────────────────────────────┘
                             ▲
                    ┌────────┴────────┐
                    │                 │
     ┌──────────────▼──────┐   ┌──────▼────────────┐
     │ agent-rules.json    │   │code-standards.json│
     │                     │   │                   │
     │ Per-agent rules:    │   │ Quality gates:    │
     │ ├─ Capabilities     │   │ ├─ Linting       │
     │ ├─ Constraints      │   │ ├─ Testing       │
     │ ├─ Max tokens       │   │ ├─ Security      │
     │ ├─ Timeout          │   │ ├─ Performance   │
     │ └─ Dependencies     │   │ ├─ Compatibility │
     │                     │   │ └─ Blockers list │
     │ Dynamic loading     │   │                   │
     │ Updated per agent   │   │ Enforced at:     │
     │ Governs behavior    │   │ - Agent 8 (gen)  │
     │                     │   │ - Agent 9 (rev)  │
     │                     │   │ - Agent 10 (dep) │
     └─────────────────────┘   └───────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              BLOCKING VS NON-BLOCKING                       │
└─────────────────────────────────────────────────────────────┘

MUST BLOCK (Deployment Prevented):
 ✗ Linting errors
 ✗ Test failures
 ✗ Security vulnerabilities
 ✗ Coverage < 80%
 ✗ Hardcoded secrets
 ✗ Breaking changes (no migration)
 ✗ Agent 9 approval: false
 ✗ Agent 10 deployment: failure

CAN WARN (Noted but may proceed):
 ⚠ Complex code (with good docs)
 ⚠ Performance trade-off (justified)
 ⚠ Dependency upgrade (documented)

OPTIONAL (Skippable with auth):
 ⊘ Agent 4 (Instrumentation) - if enableTelemetry: false
 ⊘ Agent 8 (CodeMod) - if skipCodeMod: true
```

## CI/CD Pipeline Flow

```
                    ┌──────────────────────┐
                    │  Push to test branch  │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │ GitHub Actions Start │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼──────────┐
                    │  Job: agent-pipeline│
                    │  ├─ Setup env      │
                    │  ├─ Run Agents 0-9 │
                    │  └─ Upload reports │
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────┐
                    │ Job: standards-check│
                    │ ├─ Lint             │
                    │ ├─ Test             │
                    │ ├─ Coverage         │
                    │ ├─ Security audit   │
                    │ └─ CodeQL analysis  │
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────┐
                    │ Job: agent-reviewer │
                    │ ├─ Run Agent 9      │
                    │ └─ Comment on PR    │
                    │    (approval/blocks)│
                    └──────────┬──────────┘
                               │
                         (IF APPROVED)
                               │
                    ┌──────────▼─────────────┐
                    │ Job: agent-deployment  │
                    │ ├─ Build app          │
                    │ ├─ Deploy to staging  │
                    │ ├─ Smoke tests        │
                    │ ├─ Health check       │
                    │ └─ Monitor metrics    │
                    │    (rollback on fail) │
                    └──────────┬─────────────┘
                               │
                         (IF HEALTHY)
                               │
                    ┌──────────▼──────────┐
                    │  Job: agent-merge   │
                    │  ├─ Create PR       │
                    │  ├─ Merge to main   │
                    │  ├─ Create tag      │
                    │  └─ Generate notes  │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │  Push to main branch │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼─────────────────┐
                    │ Job: production-deployment│
                    │ ├─ Final tests             │
                    │ ├─ Build                   │
                    │ ├─ Deploy to production    │
                    │ ├─ Verify health           │
                    │ └─ Send notifications      │
                    └──────────┬──────────────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │ ✅ PRODUCTION LIVE   │
                    └──────────────────────┘
```

## Agent to Rules Mapping

```
┌─────────────────────────────────────────────────────────────┐
│           Agent Rules Loading & Enforcement                 │
└─────────────────────────────────────────────────────────────┘

Agent Execution Process:

1. Check AI_API_KEY exists
   └─ FAIL if missing (no fallback)

2. Load rules from agent-rules.json
   └─ agent_{number}_{name}

3. Load standards from code-standards.json
   └─ Applied based on agent type

4. Validate input against input schema

5. Execute agent with LLM

6. Validate output against output schema

7. Enforce constraints:
   ├─ Timeout check
   ├─ Token limits
   ├─ Capability checks
   └─ Blocking rules

8. Report status & metrics

Example: Agent 8 (CodeMod)
├─ Rules: agent-rules.json → agent_8_codemod
│  ├─ capabilities: read, generate, create
│  ├─ constraints: CRITICAL standards requirements
│  └─ canSkip: only if skipCodeMod: true
│
├─ Standards: code-standards.json
│  ├─ linting: mandatory, blocking
│  ├─ testing: >=80% coverage, blocking
│  ├─ security: no vulns, blocking
│  └─ compatibility: backward compatible, blocking
│
├─ Execution:
│  ├─ Validate AI_API_KEY
│  ├─ Generate improved code
│  ├─ Generate tests
│  ├─ Check linting → FAIL if errors
│  ├─ Check coverage → FAIL if <80%
│  ├─ Check security → FAIL if issues
│  └─ Commit to test branch
│
└─ Next: Pass to Agent 9 for review
```

---

**Architecture Version**: 2.0  
**Last Updated**: 2025-12-14  
**Agent Count**: 12 (AI-0 through AI-11)  
**API Key Requirement**: MANDATORY for ALL agents
