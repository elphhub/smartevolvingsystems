const fetch = require('node-fetch');
const BASE = process.env.TEST_API_BASE || 'http://localhost:4000';

async function run() {
  try {
    const h = await fetch(`${BASE}/health`);
    console.log('/health', h.status);
    const p = await fetch(`${BASE}/projects`);
    console.log('/projects', p.status);
    console.log('smoke tests complete');
  } catch (e) {
    console.error('smoke test failed', e);
    process.exit(1);
  }
}

run();
