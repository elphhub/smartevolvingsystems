# Complete AI Agent Pipeline System (v2)

## Overview

This document describes the complete AI Agent Pipeline system with **12 agents (AI-0 to AI-11)** that work together to analyze, improve, test, deploy, and merge code changes automatically.

**CRITICAL CHANGE**: ALL agents now require valid `AI_API_KEY` environment variable.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    12-Agent Pipeline System                      │
└─────────────────────────────────────────────────────────────────┘

Phase 1: Analysis (Agents 0-6)
├─ Agent 0: Project Intake (validates structure)
├─ Agent 1: Code Scanner (detects languages/frameworks)
├─ Agent 2: Static Analysis (code quality issues)
├─ Agent 3: Dependencies (vulnerabilities)
├─ Agent 4: Instrumentation (logging suggestions)
├─ Agent 5: Feedback Loop (user patterns)
└─ Agent 6: Complex Analysis (synthesis)

Phase 2: Planning (Agent 7)
└─ Agent 7: AI Planner (creates detailed specs)

Phase 3: Implementation (Agent 8)
└─ Agent 8: Code Modification (generates improved code) → test branch

Phase 4: Quality Gate (Agent 9)
└─ Agent 9: Code Reviewer (validates standards) → BLOCKS if issues

Phase 5: Deployment (Agent 10)
└─ Agent 10: Deployment (staging deploy & health check)

Phase 6: Integration (Agent 11)
└─ Agent 11: Merge Manager (test → main, create release)

Phase 7: Production (GitHub Actions)
└─ Automatic deployment to production after merge
```

## API Key Requirement

### CRITICAL: All Agents Require AI_API_KEY

**Every agent** (AI-0 through AI-11) uses an LLM API and requires valid authentication:

```bash
# Set API key before running pipeline
export AI_API_KEY="your-api-key-here"
```

### Supported Providers

| Provider | Endpoint | Setup |
|----------|----------|-------|
| **OpenAI** | https://api.openai.com/v1 | Default, fastest |
| **Azure** | https://<resource>.openai.azure.com | Enterprise |
| **Anthropic** | https://api.anthropic.com | Alternative option |
| **Self-Hosted** | Custom endpoint | Set `AI_API_URL` |

### Configuration

```bash
# OpenAI (default)
export AI_API_KEY="sk-..."
export AI_MODEL="gpt-4o-mini"  # or gpt-4, etc

# Azure OpenAI
export AI_API_KEY="your-azure-key"
export AI_API_URL="https://your-resource.openai.azure.com/v1"

# Self-hosted LLM
export AI_API_KEY="your-token"
export AI_API_URL="http://localhost:8000/v1"
```

### Environment Variables

```bash
# Required
AI_API_KEY                 # API authentication token (required for ALL agents)
GITHUB_TOKEN              # GitHub access (needed for agents 10-11)

# Optional
AI_API_URL                # Custom LLM endpoint (default: OpenAI)
AI_MODEL                  # Model name (default: gpt-4o-mini)
AI_RATE_LIMIT_CAPACITY    # Token bucket size (default: 100)
AI_RATE_LIMIT_RPS         # Requests per second (default: 10)
DEPLOYMENT_TOKEN          # Platform deployment credentials
STAGING_URL               # Staging environment URL
PRODUCTION_URL            # Production environment URL
SLACK_WEBHOOK             # Slack notifications
```

## Rules & Standards System

All agents operate under strict **rules and standards** defined in JSON files:

### Agent Rules
**File**: `backend/src/rules/agent-rules.json`

Defines **what each agent can and cannot do**:

```json
{
  "agent_8_codemod": {
    "capabilities": {
      "read": ["source files"],
      "generate": ["improved code", "test files"],
      "create": ["configuration updates"]
    },
    "constraints": {
      "CRITICAL": "All code must pass standards BEFORE committing",
      "mustGenerateTests": true,
      "requiresValidation": true,
      "createOnTestBranch": true
    }
  }
}
```

### Code Standards
**File**: `backend/src/rules/code-standards.json`

Defines **quality gates that code must pass**:

- **Linting**: No errors (eslint, pylint, etc)
- **Testing**: Min 80% code coverage
- **Security**: No vulnerabilities, no hardcoded secrets
- **Performance**: No degradation > 10%
- **Compatibility**: Backward compatible unless major version bump
- **Documentation**: All changes documented

### Blockers vs Warnings

**MUST BLOCK deployment**:
- Linting errors
- Test failures
- Security vulnerabilities
- Test coverage < 80%
- Hardcoded secrets

**CAN WARN**:
- Complex code with good explanation
- Performance trade-offs with justification
- Dependency updates

## Agent Descriptions

### Phase 1: Analysis (Agents 0-6)

#### Agent 0: Project Intake & Validation
- **Uses LLM**: Analyzes project metadata
- **Input**: Project document with path
- **Output**: Project metadata, framework detection
- **Constraints**: Read-only, validates filesystem access

#### Agent 1: Code Scanner
- **Uses LLM**: Categorizes languages and frameworks
- **Input**: Validated project path
- **Output**: Languages, frameworks, file counts, test detection
- **Constraints**: Read-only, multi-language support

#### Agent 2: Static Code Analysis
- **Uses LLM**: Identifies code patterns and smells
- **Input**: Languages from Agent 1
- **Output**: Quality issues with severity levels
- **Constraints**: Read-only, language-specific

#### Agent 3: Dependency Analyzer
- **Uses LLM**: Analyzes vulnerability patterns
- **Input**: Dependency files (package.json, requirements.txt)
- **Output**: Vulnerabilities with CVEs and fixes
- **Constraints**: Can query security databases

#### Agent 4: Instrumentation & Telemetry
- **Uses LLM**: Suggests logging/monitoring points
- **Input**: Code structure
- **Output**: Instrumentation recommendations
- **Can Skip**: Only if `enableTelemetry: false`

#### Agent 5: Feedback Loop & Analysis
- **Uses LLM**: Synthesizes feedback patterns
- **Input**: Project ID, issues/PRs, user feedback
- **Output**: Themes, improvement priorities
- **Constraints**: Read-only

#### Agent 6: Complex Analysis & Planning
- **Uses LLM**: Synthesizes all findings
- **Input**: Results from Agents 0-5
- **Output**: Improvement roadmap, risk assessment
- **Constraints**: Read-only

### Phase 2: Planning (Agent 7)

#### Agent 7: AI Planner & Strategy
- **Uses LLM**: VERY HEAVY usage
- **Input**: Roadmap from Agent 6
- **Output**: Detailed implementation specs, code templates
- **Constraints**: Output-only, max 12K tokens

### Phase 3: Implementation (Agent 8)

#### Agent 8: Code Modification & Automation
- **Uses LLM**: VERY HEAVY usage
- **Input**: Specifications from Agent 7
- **Output**: Improved code, tests, configurations
- **CRITICAL**: MUST pass all standards before committing
- **Branch**: Always commits to `test` branch, never `main`
- **Tests**: Must generate tests (min 80% coverage)
- **Can Skip**: Only if `skipCodeMod: true`

**Standards Agent 8 MUST meet**:
- All code passes linting
- Backward compatible (unless major version)
- Includes comprehensive tests
- Follows project style guide
- No console.log or debug statements
- Proper error handling
- Security review for auth/data changes

### Phase 4: Quality Gate (Agent 9)

#### Agent 9: Code Reviewer & Quality Assurance
- **Uses LLM**: Comprehensive code review
- **Input**: Code changes from Agent 8
- **Output**: Approval + blockers list
- **CRITICAL**: Blocks deployment if `approved: false`
- **BLOCKING**: Lists any standards violations
- **Checks**:
  - All tests pass
  - Coverage >= 80%
  - No linting errors
  - No security issues
  - Backward compatibility

### Phase 5: Deployment (Agent 10)

#### Agent 10: Deployment & Platform Integration
- **Uses LLM**: Deployment decisions & monitoring
- **Input**: Agent 9 approval + test results
- **Output**: Staging deployment report, health metrics
- **CRITICAL**: Only deploys if Agent 9 approved
- **Access**: Deployment platform, secrets management, monitoring
- **Monitoring**: Error rates, response times, uptime
- **Rollback**: Auto-rollback on health check failure
- **Secrets**: Uses vault/AWS Secrets Manager (never logs)

### Phase 6: Integration (Agent 11)

#### Agent 11: Merge Manager & Main Branch Integration
- **Uses LLM**: Final merge validation
- **Input**: Agent 9 approval + Agent 10 success
- **Output**: PR to main, release tag, release notes
- **CRITICAL**: Only merges if Agent 10 succeeded
- **Git Operations**: Creates PR, merges, creates tags
- **Prerequisites**: All agents passed, staging deploy successful
- **Release**: Creates semantic version tag, release notes

### Phase 7: Production (GitHub Actions)

After merge to main, GitHub Actions workflow:
1. Runs final tests on main
2. Builds application
3. Deploys to production
4. Monitors health
5. Sends notifications

## Execution Flow

```
1. Start pipeline on test branch with code changes
   ↓
2. Agent 0: Validate project structure
   ↓
3. Agent 1: Detect languages/frameworks
   ↓
4. Agent 2: Static analysis (all languages)
   ↓
5. Agent 3: Check dependencies/vulnerabilities
   ↓
6. Agent 4: Suggest instrumentation (optional)
   ↓
7. Agent 5: Analyze feedback/patterns
   ↓
8. Agent 6: Synthesize all data
   ↓
9. Agent 7: Create implementation plan
   ↓
10. Agent 8: Generate improved code (test branch)
   ↓
11. CI/CD: Run tests, linting, security checks
   ↓
12. Agent 9: Code review & approval
    ├─ IF BLOCKED: Exit, fix issues, re-run
    └─ IF APPROVED: Continue
   ↓
13. Agent 10: Deploy to staging
    ├─ Health check
    ├─ Monitor metrics
    └─ IF HEALTHY: Continue / IF UNHEALTHY: Rollback
   ↓
14. Agent 11: Merge test → main
    ├─ Create PR
    ├─ Merge with semantic versioning
    └─ Create release notes
   ↓
15. GitHub Actions: Deploy to production
    ├─ Final tests
    ├─ Build
    ├─ Deploy
    └─ Monitor
```

## Files & Configuration

```
/workspaces/fluxion/
├── backend/src/
│   ├── agents/
│   │   ├── agent0_intake.js
│   │   ├── agent1_scanner.js
│   │   ├── ... (agents 2-7)
│   │   ├── agent8_codemod.js
│   │   ├── agent9_reviewer.js
│   │   ├── agent10_deployment.js      ← NEW
│   │   └── agent11_merge.js           ← NEW
│   ├── rules/
│   │   ├── agent-rules.json           ← NEW: What agents can/cannot do
│   │   └── code-standards.json        ← NEW: Quality gates
│   └── config/
│       └── agentGovernance.js         ← UPDATED: All agents require API key
├── .github/
│   └── workflows/
│       └── agent-pipeline.yml         ← NEW: Full CI/CD automation
└── RULES_AND_STANDARDS.md             ← This file
```

## API Key Best Practices

### ✅ DO

```bash
# Use environment variables
export AI_API_KEY="sk-..."

# Use .env file (add to .gitignore!)
echo "AI_API_KEY=sk-..." > .env.local

# Use secret management
# GitHub Secrets, AWS Secrets Manager, HashiCorp Vault

# Check key before running agents
if [ -z "$AI_API_KEY" ]; then
  echo "ERROR: AI_API_KEY not set"
  exit 1
fi
```

### ❌ DON'T

```bash
# NEVER hardcode API keys
const apiKey = "sk-..."; // ❌ WRONG

# NEVER commit to git
git add secrets.js # ❌ WRONG

# NEVER log API keys
console.log("API Key:", apiKey); // ❌ WRONG

# NEVER in URL or unencrypted transmission
fetch(`https://api.openai.com?key=${apiKey}`); // ❌ WRONG
```

## Testing the System

### 1. Validate API Key

```bash
# Check key is set
echo "API_KEY set: ${AI_API_KEY:0:10}..."

# Test LLM connection
npm run test:llm-connection
```

### 2. Run Full Pipeline

```bash
# Run agents 0-9 on test branch
npm run analyze:project

# View results
cat backend/reports/pipeline-summary.json
```

### 3. Test Standards Enforcement

```bash
# Agent 8 should respect standards
npm run agent:8 -- --test-strict-mode

# Agent 9 should block if violations found
npm run agent:9 -- --test-block-mode
```

### 4. Test Deployment

```bash
# Deploy to staging only
npm run deploy:staging

# Check health
curl -f https://staging.example.com/health
```

### 5. Test Merge

```bash
# Create test PR
npm run agent:11 -- --test-create-pr

# View PR on GitHub
echo "Check: https://github.com/YOUR_ORG/REPO/pulls"
```

## Troubleshooting

### "AI_API_KEY not set"

```bash
# Check if set
echo "AI_API_KEY: $AI_API_KEY"

# Set it
export AI_API_KEY="sk-..."

# Or use .env file
echo "AI_API_KEY=sk-..." > /workspaces/fluxion/.env
source /workspaces/fluxion/.env
```

### "Rate limited"

```bash
# Check limits
echo "Capacity: ${AI_RATE_LIMIT_CAPACITY:-100}"
echo "RPS: ${AI_RATE_LIMIT_RPS:-10}"

# Increase if needed
export AI_RATE_LIMIT_CAPACITY=200
export AI_RATE_LIMIT_RPS=20
```

### "Agent 8 fails standards"

1. Check what failed: `cat backend/reports/agent-8-validation.json`
2. Agent 8 will refuse to commit code that fails standards
3. Fix issues and re-run Agent 8
4. Common issues:
   - Missing tests
   - Low code coverage
   - Linting errors
   - Security issues (hardcoded secrets)

### "Agent 9 blocks deployment"

1. Review blockers: `cat backend/reports/agent-9-review.json`
2. Agent 9 won't approve until ALL standards met
3. Fix identified issues in `test` branch
4. Re-run Agent 8 and 9
5. Examples of blockers:
   - Test coverage < 80%
   - Linting errors
   - Security vulnerabilities
   - Backward compatibility issues

### "Agent 10 deployment fails"

1. Check staging health: `curl -v https://staging.example.com/health`
2. Check logs: `npm run logs:staging`
3. Agent 10 auto-rollbacks on health check failure
4. Common issues:
   - Deployment credentials not set
   - Staging environment down
   - Health check failing
   - High error rates

### "Agent 11 can't merge"

1. Verify Agent 10 succeeded: Check deployment report
2. Verify Agent 9 approved: Check review report
3. Verify tests pass: `npm test`
4. Verify no conflicts: `git diff main test`
5. If stuck: manually merge and update version

## Security Considerations

### 1. API Key Protection

- Never log API keys
- Rotate regularly
- Use service accounts when possible
- Limit scope of keys (read-only if possible)

### 2. Code Review

Agent 9 checks for:
- No hardcoded secrets
- No credential exposure
- Proper authentication
- Input validation
- Error handling (no stack traces exposed)

### 3. Deployment Security

Agent 10:
- Uses secure secrets vault
- HTTPS for all communications
- Verifies deployment certificates
- Logs all deployments (without secrets)

### 4. Git Security

Agent 11:
- Uses GitHub token with minimal scope
- Creates signed commits (if available)
- Verifies main branch protection
- Maintains audit trail

## Next Steps

1. **Set API Key**: `export AI_API_KEY="your-key"`
2. **Run Pipeline**: `npm run analyze:project`
3. **Monitor Agents 0-9**: Watch analysis complete
4. **Review Agent 9 Report**: `cat backend/reports/agent-9-review.json`
5. **Check Staging Deploy**: Agent 10 deploys automatically if approved
6. **Verify Merge**: Agent 11 creates PR and merges to main
7. **Monitor Production**: GitHub Actions deploys to production

---

**System Version**: 2.0  
**Agent Count**: 12 (AI-0 to AI-11)  
**API Key Requirement**: MANDATORY FOR ALL AGENTS  
**Last Updated**: 2025-12-14
