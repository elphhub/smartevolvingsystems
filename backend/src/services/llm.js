// Lightweight LLM wrapper. If `AI_API_KEY` is present, this module should call
// an external LLM provider. For the MVP we'll return deterministic stubbed
// responses to keep behaviour safe and offline-friendly.

const fetch = require('node-fetch');

// Simple in-memory rate limiter (token bucket)
const RATE_LIMIT = { capacity: Number(process.env.AI_RATE_LIMIT_CAPACITY) || 5, refillPerSec: Number(process.env.AI_RATE_LIMIT_RPS) || 1 };
let tokens = RATE_LIMIT.capacity;
let lastRefill = Date.now();

function refillTokens() {
  const now = Date.now();
  const elapsed = (now - lastRefill) / 1000;
  if (elapsed <= 0) return;
  const add = Math.floor(elapsed * RATE_LIMIT.refillPerSec);
  if (add > 0) {
    tokens = Math.min(RATE_LIMIT.capacity, tokens + add);
    lastRefill = now;
  }
}

function sanitizePrompt(prompt) {
  if (!prompt) return '';
  // Basic sanitization: limit length and strip possible secrets (naive)
  let p = String(prompt).slice(0, 8000); // cap prompt length
  // remove occurrences of likely keys/tokens
  p = p.replace(/([A-Za-z0-9_\-]{20,})/g, (m) => (m.length > 40 ? '[REDACTED]' : m));
  // strip emails
  p = p.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]');
  return p;
}

async function callLLM(prompt, opts = {}) {
  refillTokens();
  if (tokens <= 0) {
    return { text: 'RATE_LIMIT_EXCEEDED', error: 'Rate limit exceeded' };
  }
  tokens -= 1;

  const key = process.env.AI_API_KEY;
  const apiUrl = process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions';
  const sanitized = sanitizePrompt(prompt);

  if (!key) {
    // Offline safe stub
    return { text: 'LLM_STUB_RESPONSE', raw: { prompt: sanitized } };
  }

  try {
    // Example for OpenAI-compatible API: user can adapt provider-specific payload
    const body = {
      model: process.env.AI_MODEL || 'gpt-4o-mini',
      messages: [{ role: 'user', content: sanitized }],
      max_tokens: opts.max_tokens || 800
    };

    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify(body)
    });

    const json = await res.json();
    // try to normalize response
    const text = json.choices?.[0]?.message?.content || json.text || JSON.stringify(json);
    return { text, raw: json };
  } catch (e) {
    return { text: 'LLM_ERROR', error: String(e) };
  }
}

module.exports = { callLLM };
