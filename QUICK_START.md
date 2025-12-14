# 🚀 Quick Start Guide - 12-Agent Pipeline (v2.0)

## ⚡ 5-Minute Setup

### 1. Set Environment Variables

```bash
# REQUIRED: API Key (for all 12 agents)
export AI_API_KEY="sk-..."  # OpenAI
# OR
export AI_API_KEY="your-key"
export AI_API_URL="https://api.custom.com/v1"  # Custom provider

# REQUIRED: GitHub access
export GITHUB_TOKEN="ghp_..."

# OPTIONAL: Deployment
export DEPLOYMENT_TOKEN="..."
export STAGING_URL="https://staging.example.com"
export PRODUCTION_URL="https://example.com"

# OPTIONAL: Notifications
export SLACK_WEBHOOK="https://hooks.slack.com/..."
```

### 2. Verify Setup

```bash
# Check API key
if [ -z "$AI_API_KEY" ]; then
  echo "ERROR: AI_API_KEY not set"
  exit 1
fi

# Check rules files exist
ls -la backend/src/rules/agent-rules.json
ls -la backend/src/rules/code-standards.json

# Check agents exist
ls -la backend/src/agents/agent{0,8,9,10,11}_*.js
```

### 3. Run Pipeline

```bash
# Push to test branch to trigger automatic pipeline
git checkout -b test origin/test  # or create new
# Make changes or let agents improve code
git push origin test

# Or run locally:
npm run analyze:project
```

### 4. Monitor Progress

```bash
# View in GitHub
# PR: https://github.com/YOUR_ORG/REPO/pulls
# Actions: https://github.com/YOUR_ORG/REPO/actions

# View reports locally
cat backend/reports/agent-9-review.json     # Code review
cat backend/reports/agent-10-deployment.json # Deployment status
cat backend/reports/pipeline-summary.json    # Overall summary
```

## 📋 What Each Agent Does

| Agent | Name | Purpose | Uses LLM | Blocking |
|-------|------|---------|----------|----------|
| **0** | Intake | Validate project | ✅ | - |
| **1** | Scanner | Detect languages | ✅ | - |
| **2** | Static | Code quality | ✅ | - |
| **3** | Dependencies | Security scan | ✅ | - |
| **4** | Instrumentation | Logging suggestions | ✅ | Optional |
| **5** | Feedback | Pattern analysis | ✅ | - |
| **6** | Analysis | Synthesis | ✅ | - |
| **7** | Planner | Create specs | ✅✅✅ | - |
| **8** | CodeMod | Generate code | ✅✅✅ | Standards |
| **9** | Reviewer | Code review | ✅ | **YES** |
| **10** | Deployment | Deploy to staging | ✅ | **YES** |
| **11** | Merge | Merge to main | ✅ | **YES** |

## 🔍 How to Check Status

### Agent 9 Review Status
```bash
cat backend/reports/agent-9-review.json | jq '.approved'
```
- `true` = Code approved, continues to deployment
- `false` = Code has issues, stops pipeline

### Agent 10 Deployment Status
```bash
cat backend/reports/agent-10-deployment.json | jq '.status'
```
- `success` = Staging deployment healthy
- `failed` = Rollback triggered

### Agent 11 Merge Status
```bash
cat backend/reports/agent-11-merge.json | jq '.merge.prNumber'
```
- Shows PR number that merged to main

## 🛑 If Things Go Wrong

### Agent blocked (Error X)
```bash
# Check what failed
cat backend/reports/agent-{N}-*.json

# Common issues:
# Agent 8: Failed code standards
# Agent 9: Test failures, coverage < 80%, linting errors
# Agent 10: Deployment health check failed
# Agent 11: Agent 9/10 not approved/success
```

### API key error
```bash
# Check if set
echo "API_KEY: ${AI_API_KEY:0:10}..."

# Set it
export AI_API_KEY="sk-..."
```

### Rules not loaded
```bash
# Check files exist
cat backend/src/rules/agent-rules.json | head
cat backend/src/rules/code-standards.json | head

# Check governance loads them
npm run test:governance-load
```

## 📊 Key Metrics

```bash
# Test coverage
cat backend/reports/agent-9-review.json | jq '.coverage'

# Number of blockers
cat backend/reports/agent-9-review.json | jq '.blockers | length'

# Deployment health
cat backend/reports/agent-10-deployment.json | jq '.health'

# Total pipeline time
cat backend/reports/pipeline-summary.json | jq '.totalTime'
```

## 🔄 Full Workflow Example

```bash
# 1. Start with code changes on test branch
git checkout test
# Make changes...
git push origin test

# 2. Pipeline starts automatically on GitHub Actions
# Agents 0-6 run in ~5 minutes
# Agent 7 creates plan in ~2 minutes
# Agent 8 generates code in ~3 minutes
# Tests run ~2 minutes

# 3. Agent 9 reviews (1 minute)
# Check: https://github.com/YOUR_ORG/REPO/pulls

# 4. If approved, Agent 10 deploys (3-5 minutes)
# Check staging: https://staging.example.com

# 5. Agent 11 merges to main (1 minute)
# PR merged automatically

# 6. Production deployment (5-10 minutes)
# Live on: https://example.com

# Total time: ~20-30 minutes for full pipeline
```

## 🔐 Security Notes

✅ **Secrets are SAFE**
- Never hardcoded
- Agent 10 uses vault/AWS Secrets Manager
- Never logged or exposed

✅ **Code is REVIEWED**
- Agent 9 checks for hardcoded secrets
- Security vulnerabilities blocked
- Linting and tests enforced

✅ **Deployments are SAFE**
- Staging first, always
- Auto-rollback on failure
- Health checks mandatory

## 📚 Documentation

- **Full Guide**: [COMPLETE_SYSTEM_GUIDE.md](COMPLETE_SYSTEM_GUIDE.md)
- **Architecture**: [ARCHITECTURE_DIAGRAM.md](ARCHITECTURE_DIAGRAM.md)
- **Implementation**: [SYSTEM_IMPLEMENTATION_SUMMARY.md](SYSTEM_IMPLEMENTATION_SUMMARY.md)
- **Agent Rules**: [backend/src/rules/agent-rules.json](backend/src/rules/agent-rules.json)
- **Code Standards**: [backend/src/rules/code-standards.json](backend/src/rules/code-standards.json)

## ⚙️ Common Commands

```bash
# Run agents 0-9 locally
npm run analyze:project

# Run only Agent 9 review
npm run agent:review

# Run only Agent 10 deployment
npm run deploy:staging

# Deploy to production
npm run deploy:production

# Check linting
npm run lint

# Run tests
npm test

# View logs
npm run logs:staging
npm run logs:production
```

## 🎯 Success Checklist

- [ ] `AI_API_KEY` set and valid
- [ ] `GITHUB_TOKEN` set with repo access
- [ ] Rules files present (agent-rules.json, code-standards.json)
- [ ] Agents 0-11 in backend/src/agents/
- [ ] GitHub Actions workflow in .github/workflows/
- [ ] Test branch created
- [ ] First push to test triggers pipeline
- [ ] Agent 9 approves code changes
- [ ] Agent 10 deploys to staging
- [ ] Agent 11 merges to main
- [ ] Production deployment complete

## 🚀 Next Steps

1. **Set API key**: `export AI_API_KEY="your-key"`
2. **Push to test**: `git push origin test`
3. **Wait ~20 minutes** for full pipeline
4. **Monitor PR**: Check GitHub Actions
5. **Verify production**: Check live site
6. **Celebrate** 🎉

---

**Version**: 2.0  
**Last Updated**: 2025-12-14  
**Setup Time**: 5 minutes  
**Pipeline Runtime**: 20-30 minutes
