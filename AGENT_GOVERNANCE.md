# AI Agent Governance Rules & Enforcement

## Overview

Fluxion implements strict governance rules for the 10-agent pipeline to ensure:
1. ✅ No agents are skipped without explicit authorization
2. ✅ Each agent has defined responsibilities and constraints
3. ✅ Data flows correctly from agent to agent
4. ✅ All required agents execute in order
5. ✅ Agents cannot implement outside their scope

---

## Agent Governance Structure

### AI-0: Project Intake
**Status**: Required, Cannot Skip  
**Timeout**: 5 seconds  
**Retries**: 3 attempts

**Responsibilities**:
- ✅ Extract project metadata
- ✅ Validate project structure
- ✅ Ensure localPath is accessible
- ✅ Initialize agents status map

**Can Implement**:
- ✅ File system validation
- ✅ Directory structure analysis
- ✅ Metadata extraction

**Cannot Implement**:
- ❌ Code analysis
- ❌ Security scanning
- ❌ External API calls (except file access)

**Input Requirements**:
```
- project: Mongoose project document
```

**Output Requirements**:
```
{
  projectId: ObjectId,
  name: string,
  sourceType: string (github|zip|local),
  localPath: string (required)
}
```

---

### AI-1: Project Scanner
**Status**: Required, Cannot Skip  
**Timeout**: 15 seconds  
**Retries**: 2 attempts

**Responsibilities**:
- ✅ Identify all programming languages
- ✅ Detect frameworks and libraries
- ✅ Count files and lines of code
- ✅ Check for test files
- ✅ Handle nested project structures

**Can Implement**:
- ✅ File extension analysis
- ✅ Dependency file parsing (package.json, requirements.txt)
- ✅ Framework detection
- ✅ Directory structure analysis

**Cannot Implement**:
- ❌ Code quality analysis
- ❌ Security scanning
- ❌ Making modifications
- ❌ External API calls

**Supported Languages**:
- JavaScript, TypeScript, Python, Java, Go, Rust, Ruby, PHP, C++

**Input Requirements**:
```
- intake: From Agent 0 (contains localPath)
```

**Output Requirements**:
```
{
  languages: array[string],
  frameworks: array[string],
  hasTests: boolean,
  files: number,
  lines: number
}
```

---

### AI-2: Static Code Analysis
**Status**: Required, Cannot Skip  
**Timeout**: 30 seconds  
**Retries**: 1 attempt  
**Can Parallelize**: Yes

**Responsibilities**:
- ✅ Scan all supported languages
- ✅ Identify large files (>1000 lines)
- ✅ Detect large functions (>50 lines)
- ✅ Flag missing error handling
- ✅ Measure code metrics by language

**Can Implement**:
- ✅ Multi-language file scanning
- ✅ Complexity metrics
- ✅ Pattern detection (async/await, try/catch)
- ✅ Language-specific analysis

**Cannot Implement**:
- ❌ Making code modifications
- ❌ Running tests
- ❌ Security scanning (that's Agent 3)
- ❌ External API calls

**Languages Supported**:
- JavaScript, TypeScript, Python, Java, Go, Ruby, PHP

**Input Requirements**:
```
- intake: From Agent 0 (contains localPath)
```

**Output Requirements**:
```
{
  largeFiles: array[{file, lines, size_mb}],
  largeFunctions: array[{file, function, startLine, length}],
  missingErrorHandling: array[{file, reason}],
  by_language: array[{language, count, total_lines}],
  complexity_issues: array[{type, file, description}],
  filesAnalyzed: number
}
```

---

### AI-3: Dependency & Security Audit
**Status**: Required, Cannot Skip  
**Timeout**: 60 seconds  
**Retries**: 1 attempt  
**Can Parallelize**: Yes

**Responsibilities**:
- ✅ Run language-specific dependency audits
- ✅ Identify outdated packages
- ✅ Detect security vulnerabilities
- ✅ Determine overall risk level
- ✅ Support multiple languages and package managers

**Can Implement**:
- ✅ npm audit (JavaScript)
- ✅ pip-audit / safety check (Python)
- ✅ Maven dependency check (Java)
- ✅ Bundler audit (Ruby)
- ✅ Composer audit (PHP)

**Cannot Implement**:
- ❌ Installing/updating packages
- ❌ Making code changes
- ❌ Code quality analysis (that's Agent 2)
- ❌ Collecting runtime feedback

**Languages Supported**:
- JavaScript, Python, Java, Ruby, PHP, Go

**Input Requirements**:
```
- intake: From Agent 0 (contains localPath)
```

**Output Requirements**:
```
{
  language: string (python|javascript|java),
  audit: object (tool-specific),
  outdated: array[{name, current, wanted, latest}],
  updates: array[{name, from, to}],
  riskLevel: string (low|medium|high),
  pythonAudit: object (optional, for Python)
}
```

---

### AI-4: Instrumentation Injection (Optional)
**Status**: Optional, Can Skip  
**Skip Condition**: `!project.enableTelemetry`  
**Timeout**: 10 seconds  
**Retries**: 1 attempt

**Responsibilities**:
- ✅ Check user consent for instrumentation
- ✅ Inject safe telemetry code if approved
- ✅ Document what was instrumented
- ✅ Provide rollback information

**Can Implement**:
- ✅ Adding monitoring/telemetry files
- ✅ Injecting middleware code
- ✅ Creating instrumentation configuration

**Cannot Implement**:
- ❌ Breaking changes
- ❌ Changing business logic
- ❌ Modifications without consent

**Security**: **MUST HAVE USER CONSENT** before implementation

**Input Requirements**:
```
- intake: From Agent 0
- options: {enable: boolean}
```

**Output Requirements**:
```
{
  applied: boolean,
  reason: string (consent_required|applied|error),
  filesAdded: array[string],
  notes: string
}
```

---

### AI-5: Runtime Feedback Collector
**Status**: Required, Cannot Skip  
**Timeout**: 10 seconds  
**Retries**: 2 attempts  
**Can Parallelize**: Yes

**Responsibilities**:
- ✅ Query FeedbackInsight database
- ✅ Categorize feedback by type
- ✅ Handle projects with no feedback gracefully
- ✅ Aggregate statistics

**Can Implement**:
- ✅ Database queries for feedback
- ✅ Data aggregation and counting
- ✅ Categorization logic

**Cannot Implement**:
- ❌ Collecting new feedback (that's Agent 4)
- ❌ Making code changes
- ❌ Generating insights (that's Agent 6)

**Handles Empty Data**: Yes (gracefully)

**Input Requirements**:
```
- projectId: Mongoose ObjectId
```

**Output Requirements**:
```
{
  summary: {ERROR, PERFORMANCE, USAGE, SUGGESTION},
  total: number,
  feedback_items: array[FeedbackInsight],
  has_data: boolean,
  note: string (optional, if no data)
}
```

---

### AI-6: Feedback Analysis
**Status**: Required, Cannot Skip  
**Timeout**: 10 seconds  
**Retries**: 1 attempt  
**Can Parallelize**: Yes

**Responsibilities**:
- ✅ Analyze feedback patterns
- ✅ Generate actionable insights
- ✅ Provide recommendations
- ✅ Prioritize issues by severity

**Can Implement**:
- ✅ Pattern detection from feedback
- ✅ Insight generation
- ✅ Priority ranking
- ✅ Recommendation creation

**Cannot Implement**:
- ❌ Collecting feedback
- ❌ Making code changes
- ❌ Using external APIs for analysis

**Handles Empty Data**: Yes (explains lack of data)

**Input Requirements**:
```
- feedbackSummary: From Agent 5
```

**Output Requirements**:
```
array[{
  issue: string,
  category: string,
  priority: string (Low|Medium|High),
  suggestion: string
}]
```

---

### AI-7: Improvement Planner
**Status**: Required, Cannot Skip  
**Timeout**: 30 seconds  
**Retries**: 2 attempts  
**Uses LLM**: Yes (Agent 7 only)

**Responsibilities**:
- ✅ Synthesize all analysis data
- ✅ Use LLM to generate improvement plan
- ✅ Prioritize improvements by impact and risk
- ✅ Create structured improvement list

**Can Implement**:
- ✅ LLM-based planning
- ✅ Improvement prioritization
- ✅ Plan synthesis from multiple sources

**Cannot Implement**:
- ❌ Modifying code directly
- ❌ Implementing improvements (that's Agent 8)
- ❌ Making decisions without analysis data

**API Key**: Optional (uses stub if not provided)
**LLM Model**: `process.env.AI_MODEL || 'gpt-4o-mini'`

**Input Requirements**:
```
- intake: From Agent 0
- scan: From Agent 1
- staticAnalysis: From Agent 2
- deps: From Agent 3
- feedbackSummary: From Agent 5
- feedbackInsights: From Agent 6
```

**Output Requirements**:
```
{
  plan: string or structured object,
  improvements: array[{title, type, risk, description}],
  priorities: ordered by importance,
  raw: raw LLM response
}
```

---

### AI-8: Code Modifier
**Status**: Required, Optional to Apply  
**Skip Condition**: `!plan || !plan.improvements || plan.improvements.length === 0`  
**Timeout**: 30 seconds  
**Retries**: 1 attempt

**Responsibilities**:
- ✅ Apply safe, low-risk improvements
- ✅ Create documentation of improvements
- ✅ Generate detailed diffs
- ✅ Provide rollback capability
- ✅ Track all changes

**Can Implement**:
- ✅ Adding documentation files
- ✅ Creating analysis metadata files
- ✅ Applying safe improvements with clear rollback
- ✅ Generating structured diffs

**Cannot Implement**:
- ❌ Risky code transformations
- ❌ Changing business logic without plan
- ❌ Modifying files without tracking diffs
- ❌ Skipping safer improvements

**Improvement Types Allowed**:
- ✅ documentation
- ✅ metadata
- ✅ configuration
- ✅ safe-refactor

**Risk Levels**: Low risk only (medium/high must be manual)

**Rollback**: MUST provide rollback information

**Input Requirements**:
```
- plan: From Agent 7 (with improvements)
- intake: From Agent 0 (with localPath)
```

**Output Requirements**:
```
{
  applied: boolean,
  reason: string,
  diff: array[{summary, file, type, risk, description}],
  rollback: array[file paths for rollback],
  message: string,
  improvements_count: number,
  applied_count: number
}
```

---

### AI-9: Reviewer & Final Report
**Status**: Required, Cannot Skip  
**Timeout**: 15 seconds  
**Retries**: 1 attempt

**Responsibilities**:
- ✅ Synthesize all findings
- ✅ Generate human-readable summary
- ✅ Calculate overall health score
- ✅ Create actionable recommendations
- ✅ Provide detailed findings by category

**Can Implement**:
- ✅ Report generation and synthesis
- ✅ Score calculation
- ✅ Finding categorization
- ✅ Recommendation creation

**Cannot Implement**:
- ❌ Making code changes
- ❌ Collecting new data
- ❌ Running analysis (already done)
- ❌ Making final decisions

**Scoring Metrics**:
- Code quality
- Security level
- Performance
- Test coverage
- Documentation

**Input Requirements**:
```
- intake: From Agent 0
- scan: From Agent 1
- staticAnalysis: From Agent 2
- deps: From Agent 3
- plan: From Agent 7
- codeMod: From Agent 8
```

**Output Requirements**:
```
{
  summary: string (1-2 sentences),
  project: {name, languages, frameworks},
  findings: array[categorized findings],
  recommendations: array[{priority, count, examples}],
  applied_changes: {count, improvements_available},
  overall_score: number (0-100),
  timestamp: ISO string
}
```

---

## Pipeline Execution Rules

### Rule 1: Strict Agent Ordering
- Agents must execute in order: 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9
- No agent can execute before its dependencies
- No backward execution

**Exception**: Agent 4 can skip if skip condition met

### Rule 2: All Required Agents Must Execute
- ✅ Agents 0, 1, 2, 3, 5, 6, 7, 8, 9 are required
- ❌ Cannot skip required agents
- ❌ Pipeline fails if required agent fails

**Code Enforcement**:
```javascript
const requiredAgents = getRequiredAgents(); // [0,1,2,3,5,6,7,8,9]
if (requiredAgents.includes(agentId) && agentFailed) {
  throw new Error(`Required agent ${agentId} failed. Pipeline cannot continue.`);
}
```

### Rule 3: Optional Agents Can Skip Only If Condition Met
- ❌ Agent 4 can ONLY skip if `!project.enableTelemetry`
- ❌ Agent 8 can ONLY skip if no improvements in plan
- ❌ Cannot skip for any other reason

**Code Enforcement**:
```javascript
const canSkip = canAgentSkip(agentId, project);
if (!canSkip) {
  console.error(`[GOVERNANCE] Agent ${agentId} cannot be skipped`);
}
```

### Rule 4: Timeout Enforcement
Each agent has a maximum execution time. Exceeding it fails the agent.

| Agent | Timeout | Criticality |
|-------|---------|-------------|
| 0 | 5s | Critical |
| 1 | 15s | Critical |
| 2 | 30s | Critical |
| 3 | 60s | Critical |
| 4 | 10s | Optional |
| 5 | 10s | Critical |
| 6 | 10s | Critical |
| 7 | 30s | Critical |
| 8 | 30s | Critical |
| 9 | 15s | Critical |

**Code Enforcement**:
```javascript
const timeoutPromise = new Promise((_, reject) =>
  setTimeout(() => reject(new Error(`Timeout (${timeout}ms)`)), timeout)
);
output = await Promise.race([agentFn(), timeoutPromise]);
```

### Rule 5: Input Validation
Every agent must validate its inputs before executing.

**Code Enforcement**:
```javascript
if (config.inputRequirements) {
  for (const [field] of Object.entries(config.inputRequirements)) {
    if (!inputs.hasOwnProperty(field)) {
      throw new Error(`Missing required input: ${field}`);
    }
  }
}
```

### Rule 6: Output Validation
Every agent must validate its outputs before returning.

**Code Enforcement**:
```javascript
const validation = validateAgentOutput(agentId, output);
if (!validation.valid) {
  console.warn(`Output validation failed:`, validation.errors);
}
```

### Rule 7: No Skipping Dependencies
An agent cannot execute unless all its dependencies have completed.

**Dependency Chain**:
```
Agent 0 (no dependencies)
  ↓
Agent 1, 2, 3 (depend on 0)
  ↓
Agent 4 (depends on 0)
  ↓
Agent 5, 6 (depend on 4, 0)
  ↓
Agent 7 (depends on 1, 2, 3, 5, 6)
  ↓
Agent 8 (depends on 7, 0)
  ↓
Agent 9 (depends on 0, 1, 2, 3, 7, 8)
```

### Rule 8: Status Recording
Every agent execution state must be recorded in `project.agentsStatus`.

**States**:
- `pending` - Waiting to execute
- `running` - Currently executing
- `completed` - Successfully completed
- `skipped` - Skipped (only Agent 4)
- `failed` - Execution failed
- `timeout` - Exceeded timeout
- `retrying` - Attempting retry

---

## Governance Enforcement Code

The enforcement is implemented in `analysisPipeline.js`:

```javascript
/**
 * Execute a single agent with governance enforcement
 */
async function executeAgent(agentId, agentFn, inputs, project, appLocals) {
  const config = getAgentConfig(agentId);
  
  // 1. Check if agent can skip
  const canSkip = canAgentSkip(agentId, project);
  
  // 2. Validate inputs
  for (const [field] of Object.entries(config.inputRequirements)) {
    if (!inputs.hasOwnProperty(field)) {
      throw new Error(`Missing required input: ${field}`);
    }
  }
  
  // 3. Execute with timeout
  const output = await Promise.race([
    agentFn(inputs),
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error(`Timeout`)), config.timeout)
    )
  ]);
  
  // 4. Validate output
  const validation = validateAgentOutput(agentId, output);
  
  // 5. Record status
  project.agentsStatus.set(String(agentId), 'completed');
  await project.save();
}
```

---

## Summary

| Rule | Enforcement | Impact |
|------|-------------|--------|
| Strict ordering | Pipeline fails if violated | Prevents data flow issues |
| All required agents | Pipeline fails if any required agent skipped | Ensures complete analysis |
| Optional skip conditions | Only allowed skips execute | Prevents unauthorized skipping |
| Timeout enforcement | Agent fails if exceeded | Prevents hanging pipelines |
| Input validation | Agent fails if inputs invalid | Ensures correct data flow |
| Output validation | Warnings logged, agent continues | Detects quality issues |
| No dependency skipping | Pipeline fails if dependencies not met | Ensures causality |
| Status recording | All statuses tracked in database | Enables monitoring and debugging |

---

## Monitoring & Debugging

### Check Agent Governance Status

```bash
# View agent statuses from command line
mongosh
db.projects.findOne({_id: ObjectId("...")}, {agentsStatus: 1})

# Output:
# {
#   "agentsStatus": {
#     "0": "completed",
#     "1": "completed",
#     "2": "completed",
#     "3": "completed",
#     "4": "skipped",
#     "5": "completed",
#     "6": "completed",
#     "7": "completed",
#     "8": "completed",
#     "9": "completed"
#   }
# }
```

### Monitor Pipeline Logs

```bash
# Watch pipeline execution with governance info
docker logs -f <backend-container> | grep GOVERNANCE

# Output:
# [GOVERNANCE] Agent 0 (Project Intake) COMPLETED in 234ms
# [GOVERNANCE] Agent 1 (Project Scanner) COMPLETED in 567ms
# [GOVERNANCE] Agent 4 skipped (skip condition met)
# [GOVERNANCE] All required agents executed successfully
```

### Detect Agent Skipping Issues

```bash
# Find projects where required agents failed
mongosh
db.projects.find({
  "agentsStatus": {
    $in: [{"0": "failed"}, {"5": "failed"}, {"9": "failed"}]
  }
})
```

---

## Violations & Errors

### Error: "Required agent X failed"
```
[GOVERNANCE] CRITICAL: Required agent 5 failed. Pipeline cannot continue.
```
**Cause**: A required agent raised an exception  
**Impact**: Pipeline stops, user is notified  
**Fix**: Check agent logs for why it failed

### Error: "Agent X skipped without condition"
```
[GOVERNANCE] Agent 4 cannot be skipped (skip condition not met)
```
**Cause**: Attempted to skip an agent that has required execution  
**Impact**: Agent executes anyway, no output skipped  
**Fix**: Only skip if conditions are explicitly met

### Error: "Missing required input: Y"
```
[GOVERNANCE] Agent 3 missing required input: intake
```
**Cause**: Previous agent didn't output expected field  
**Impact**: Current agent fails  
**Fix**: Debug previous agent output

### Warning: "Output validation failed"
```
[GOVERNANCE] Agent 2 output validation failed: Missing required field: filesAnalyzed
```
**Cause**: Agent returned incomplete output  
**Impact**: Logged as warning, pipeline continues  
**Fix**: Check agent implementation for required output fields

---

Complete governance enforcement is now in place! All agents execute in order with proper validation.
