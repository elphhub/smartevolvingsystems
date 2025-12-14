# API Key Configuration Guide for Fluxion AI Agents

## Overview

Fluxion's AI agent pipeline uses external LLM providers for intelligent analysis and planning. This guide explains which agents use API keys, how to configure them, and what happens if they're not provided.

---

## Which Agents Use API Keys?

| Agent | Uses API | Purpose | Required | Fallback |
|-------|----------|---------|----------|----------|
| AI-0 (Intake) | ❌ No | Project validation | N/A | N/A |
| AI-1 (Scanner) | ❌ No | Language detection | N/A | N/A |
| AI-2 (Static Analysis) | ❌ No | Code quality | N/A | N/A |
| AI-3 (Dependencies) | ❌ No | Vulnerability audit | N/A | N/A |
| AI-4 (Instrumentation) | ❌ No | Optional telemetry | N/A | N/A |
| AI-5 (Feedback Collector) | ❌ No | Aggregate feedback | N/A | N/A |
| AI-6 (Feedback Analysis) | ❌ No | Pattern detection | N/A | N/A |
| **AI-7 (Planner)** | **✅ YES** | **LLM-based planning** | **Optional** | **LLM_STUB_RESPONSE** |
| AI-8 (Modifier) | ❌ No | Safe improvements | N/A | N/A |
| AI-9 (Reviewer) | ❌ No | Report generation | N/A | N/A |

**Only Agent 7 (Improvement Planner) requires an API key.**

---

## Environment Variables

### Required (for full functionality)

```bash
# LLM Provider Authentication
AI_API_KEY=sk-...                              # Your LLM provider's API key
AI_API_URL=https://api.openai.com/v1/chat/completions  # LLM endpoint URL
AI_MODEL=gpt-4o-mini                           # Model to use
```

### Optional (with sensible defaults)

```bash
# Rate limiting configuration
AI_RATE_LIMIT_CAPACITY=5                       # Token bucket capacity
AI_RATE_LIMIT_RPS=1                            # Tokens per second refill rate
```

---

## Supported LLM Providers

### 1. OpenAI (Default)

**API Key**: Personal API key from [platform.openai.com](https://platform.openai.com)

```bash
# .env file
AI_API_KEY=sk-proj-xxxxx
AI_API_URL=https://api.openai.com/v1/chat/completions
AI_MODEL=gpt-4o-mini              # or gpt-4, gpt-3.5-turbo
```

**Configuration**:
```javascript
// Automatically used by llm.js
const body = {
  model: process.env.AI_MODEL || 'gpt-4o-mini',
  messages: [{ role: 'user', content: prompt }],
  max_tokens: 800
};

const res = await fetch(AI_API_URL, {
  headers: { 'Authorization': `Bearer ${AI_API_KEY}` }
});
```

### 2. Azure OpenAI

**API Key**: From your Azure OpenAI resource

```bash
AI_API_KEY=your-azure-key
AI_API_URL=https://YOUR_RESOURCE.openai.azure.com/openai/deployments/YOUR_DEPLOYMENT/chat/completions?api-version=2024-02-15-preview
AI_MODEL=gpt-4
```

### 3. Anthropic Claude

**API Key**: From [console.anthropic.com](https://console.anthropic.com)

```bash
AI_API_KEY=sk-ant-xxxxx
AI_API_URL=https://api.anthropic.com/v1/messages
AI_MODEL=claude-3-opus-20240229
```

**Note**: Requires custom adapter in `llm.js` for Claude's different API format

### 4. LLaMA / Self-hosted

**API Key**: From your local/hosted LLM server

```bash
AI_API_KEY=optional-auth-token
AI_API_URL=http://localhost:8000/v1/chat/completions  # Local or remote endpoint
AI_MODEL=llama-2-70b-chat
```

---

## Setup Instructions

### Step 1: Obtain API Key

Choose your provider and get an API key:

**OpenAI**:
1. Go to [platform.openai.com](https://platform.openai.com)
2. Click on API keys (sidebar)
3. Click "Create new secret key"
4. Copy the key (starts with `sk-`)

**Anthropic Claude**:
1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Navigate to API Keys
3. Create new key
4. Copy the key (starts with `sk-ant-`)

**Other Providers**:
- Follow their documentation for API key generation

### Step 2: Set Environment Variables

Create or update `.env` file in backend root:

```bash
# Backend/.env
AI_API_KEY=sk-proj-xxxxx
AI_API_URL=https://api.openai.com/v1/chat/completions
AI_MODEL=gpt-4o-mini
AI_RATE_LIMIT_CAPACITY=5
AI_RATE_LIMIT_RPS=1
```

Or set via system environment:

```bash
export AI_API_KEY=sk-proj-xxxxx
export AI_API_URL=https://api.openai.com/v1/chat/completions
export AI_MODEL=gpt-4o-mini
```

Or pass in Docker/deployment:

```yaml
# docker-compose.yml
environment:
  AI_API_KEY: ${AI_API_KEY}
  AI_API_URL: https://api.openai.com/v1/chat/completions
  AI_MODEL: gpt-4o-mini
```

### Step 3: Restart Services

```bash
# Restart backend server to load new env vars
npm run dev    # For development
# or
docker-compose down && docker-compose up  # For Docker
```

### Step 4: Test Configuration

Check that Agent 7 (Planner) gets the API key:

```bash
# Check if env var is loaded
node -e "console.log(process.env.AI_API_KEY ? 'Key found ✓' : 'Key NOT found ✗')"

# Monitor logs during first analysis
docker logs -f <backend-container>
# Look for: "[PIPELINE] Agent 7 (Improvement Planner) COMPLETED"
```

---

## What Happens Without API Key?

### Without API Key (MVP Mode)

```javascript
// llm.js line 47
if (!key) {
  return { text: 'LLM_STUB_RESPONSE', raw: { prompt: sanitized } };
}
```

**Behavior**:
- ✅ Agent 7 still executes (doesn't fail)
- ⚠️ Returns stub response instead of real LLM output
- ✅ All other agents work normally
- ⚠️ Improvement plan is generic/placeholder
- ✅ Full pipeline completes successfully

**Use Cases**:
- Development and testing
- Offline environments
- Cost-sensitive scenarios
- When LLM-based planning isn't critical

### With API Key (Full Functionality)

```javascript
// llm.js line 51-65
const key = process.env.AI_API_KEY;
if (key) {
  const res = await fetch(apiUrl, {
    headers: { Authorization: `Bearer ${key}` }
  });
  const json = await res.json();
  return { text: json.choices[0].message.content, raw: json };
}
```

**Behavior**:
- ✅ Agent 7 calls real LLM service
- ✅ Receives intelligent improvement plan
- ✅ Leverages full AI capabilities
- ⚠️ Costs depend on LLM provider and usage

---

## Cost Estimation

### OpenAI GPT-4o Mini (Default)

```
Input:  $0.15 per 1M tokens
Output: $0.60 per 1M tokens

Average analysis:
- Prompt: ~2-3K tokens (varies by project size)
- Response: ~500-800 tokens
- Cost per analysis: ~$0.0015 - $0.003
- Monthly (1000 analyses): ~$1.50 - $3.00
```

**Pricing**: [openai.com/pricing](https://openai.com/pricing)

### Anthropic Claude 3 Opus

```
Input:  $15 per 1M tokens
Output: $75 per 1M tokens

Cost per analysis: ~$0.04 - $0.07
Monthly (1000 analyses): ~$40 - $70
```

**Pricing**: [anthropic.com/pricing](https://anthropic.com/pricing)

### Self-Hosted LLaMA (Free)

```
One-time cost: Server/hardware
Running cost: Electricity + maintenance
Cost per analysis: ~$0.00
```

---

## Rate Limiting

Fluxion includes built-in rate limiting to prevent API quota exhaustion:

```javascript
// llm.js - Token bucket rate limiter
const RATE_LIMIT = { 
  capacity: process.env.AI_RATE_LIMIT_CAPACITY || 5,     // Max 5 concurrent tokens
  refillPerSec: process.env.AI_RATE_LIMIT_RPS || 1       // Refill 1 per second
};
```

**Default Configuration**:
- Max 5 concurrent LLM requests
- Refills at 1 request/second
- ~300 requests/hour maximum

**Customize**:

```bash
# Allow 10 concurrent, 2 per second (higher usage)
AI_RATE_LIMIT_CAPACITY=10
AI_RATE_LIMIT_RPS=2

# Restrict to 2 concurrent, 1 per 2 seconds (cost control)
AI_RATE_LIMIT_CAPACITY=2
AI_RATE_LIMIT_RPS=0.5
```

---

## Security Best Practices

### 1. Never Commit API Keys

❌ **DON'T**:
```javascript
// ❌ BAD - Never commit to git
const API_KEY = 'sk-proj-xxxxx';
```

✅ **DO**:
```bash
# .gitignore
.env
.env.local
.env.*.local
```

### 2. Use Environment Variables

✅ **Good**:
```javascript
const key = process.env.AI_API_KEY;
```

### 3. Rotate Keys Periodically

- Generate new API key monthly/quarterly
- Revoke old keys
- Update `.env` with new key

### 4. Use Least Privilege Keys

If your provider supports scoped keys:
- Only allow read access if possible
- Restrict to specific models
- Set usage limits/quotas

### 5. Monitor API Usage

```bash
# View your OpenAI usage
curl https://api.openai.com/v1/dashboard/billing/usage \
  -H "Authorization: Bearer $API_KEY"

# Set up alerts for unexpected usage spikes
```

### 6. Sanitize Prompts

Fluxion sanitizes prompts before sending to LLM:

```javascript
// llm.js - Automatic sanitization
function sanitizePrompt(prompt) {
  let p = String(prompt).slice(0, 8000);
  p = p.replace(/([A-Za-z0-9_\-]{20,})/g, '[REDACTED]');
  p = p.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+/g, '[REDACTED_EMAIL]');
  return p;
}
```

---

## Troubleshooting

### Error: "AI_API_KEY not found"

```
❌ ERROR: LLM returned LLM_ERROR: API key missing or invalid

Solution:
1. Check .env file exists with AI_API_KEY
2. Verify key value is correct (doesn't have leading/trailing spaces)
3. Restart backend server: npm run dev
4. Check: node -e "console.log(process.env.AI_API_KEY)"
```

### Error: "Authentication failed"

```
❌ ERROR: 401 Unauthorized from LLM API

Causes:
1. API key is wrong or expired
2. API key has wrong format for provider
3. API key has been revoked
4. Wrong API endpoint URL

Solutions:
1. Verify key format in provider's dashboard
2. Generate new key if old one expired
3. Check AI_API_URL matches your provider
4. Test key with curl:
   curl -H "Authorization: Bearer $AI_API_KEY" $AI_API_URL
```

### Error: "Rate limit exceeded"

```
❌ ERROR: RATE_LIMIT_EXCEEDED - Too many requests

Causes:
1. AI_RATE_LIMIT_CAPACITY reached
2. Requests coming too fast
3. Provider's rate limit exceeded

Solutions:
1. Reduce concurrent analysis pipelines
2. Increase AI_RATE_LIMIT_CAPACITY if needed
3. Check provider's dashboard for account limits
4. Wait before retrying analysis
```

### Agent 7 Returns Stub Response

```
⚠️ Agent 7 returned: LLM_STUB_RESPONSE

Causes:
1. API key not configured
2. API key not loaded (restart needed)
3. LLM endpoint unreachable

Solutions:
1. Set AI_API_KEY=your-key
2. Restart backend: npm run dev
3. Verify endpoint is accessible:
   curl -I $AI_API_URL
```

---

## Testing Your Configuration

### 1. Verify Environment Variable

```bash
node << 'EOF'
console.log('AI_API_KEY:', process.env.AI_API_KEY ? '✓ SET' : '✗ NOT SET');
console.log('AI_API_URL:', process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions');
console.log('AI_MODEL:', process.env.AI_MODEL || 'gpt-4o-mini');
EOF
```

### 2. Test LLM Service Directly

```bash
node << 'EOF'
const llm = require('./src/services/llm.js');
const result = await llm.callLLM('What is 2+2?');
console.log('LLM Response:', result.text);
EOF
```

### 3. Run Test Analysis

```bash
# Upload a test project and monitor logs
# Should see: "[PIPELINE] Agent 7 (Improvement Planner) COMPLETED"
```

---

## Agent 7 Implementation Details

### What Agent 7 Does

```javascript
// agent7_planner.js
async function run(inputs) {
  const prompt = `Plan improvements for: [all analysis data]`;
  
  // Calls LLM service
  const res = await llm.callLLM(prompt);
  
  // Returns structured plan
  return { 
    plan: res.text,
    improvements: [...],
    raw: res.raw 
  };
}
```

### Input Data

Agent 7 receives and analyzes:
- **Agent 0**: Project metadata
- **Agent 1**: Languages and frameworks
- **Agent 2**: Code quality issues
- **Agent 3**: Security vulnerabilities
- **Agent 5**: Runtime feedback
- **Agent 6**: Feedback insights

### Output

Returns improvement plan with:
- Prioritized improvements
- Risk assessment
- Implementation details

### LLM Prompt Template

```javascript
const prompt = `
Create improvements given:
- metadata: ${project.metadata}
- static analysis: ${staticAnalysis}
- dependencies: ${deps}
- feedback: ${feedbackInsights}

Return JSON: {
  "improvements": [
    {"title":"", "type":"", "risk":"", "description":""}
  ]
}
`;
```

---

## Summary

| Item | Status | Details |
|------|--------|---------|
| **Agents using API keys** | 1 of 10 | Only Agent 7 (Planner) |
| **API key required** | ❌ No | Optional, has fallback |
| **Works without key** | ✅ Yes | Returns stub responses |
| **Provider support** | ✅ Multiple | OpenAI, Azure, Claude, self-hosted |
| **Rate limiting** | ✅ Built-in | Prevents quota exhaustion |
| **Security** | ✅ Enhanced | Automatic prompt sanitization |
| **Cost control** | ✅ Tools | Rate limiting, monitoring |
| **Documentation** | ✅ Complete | This guide covers all scenarios |

---

## Next Steps

1. **Choose your LLM provider** → Copy API key setup
2. **Set environment variables** → Update `.env` file
3. **Restart backend** → Load new configuration
4. **Monitor logs** → Verify Agent 7 completes successfully
5. **Adjust rate limits** → Based on usage patterns

Need help? Check the troubleshooting section above!
