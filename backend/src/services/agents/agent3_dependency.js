// AI-3: Dependency & Security Agent
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

function runNpmAudit(cwd) {
  return new Promise((resolve) => {
    exec('npm audit --json', { cwd, timeout: 30_000 }, (err, stdout) => {
      if (err) {
        // npm audit returns non-zero code when vulnerabilities found; still parse stdout
      }
      try {
        const json = JSON.parse(stdout || '{}');
        resolve(json);
      } catch (e) { resolve(null); }
    });
  });
}

function runNpmOutdated(cwd) {
  return new Promise((resolve) => {
    exec('npm outdated --json', { cwd, timeout: 30_000 }, (err, stdout) => {
      // `npm outdated` exits non-zero when packages are outdated; still parse stdout
      try {
        const json = stdout ? JSON.parse(stdout) : {};
        resolve(json);
      } catch (e) { resolve(null); }
    });
  });
}

async function run(intake) {
  const out = { outdated: [], updates: [], riskLevel: 'low', audit: null, canAutoUpdate: false };
  try {
    const root = intake.localPath;
    if (!root || !fs.existsSync(root)) return out;
    const pkg = path.join(root, 'package.json');
    if (!fs.existsSync(pkg)) return out;

    // try npm audit
    const audit = await runNpmAudit(root);
    out.audit = audit;
    if (audit && audit.metadata && audit.metadata.vulnerabilities) {
      const vuln = audit.metadata.vulnerabilities;
      const total = Object.values(vuln).reduce((a,b)=>a+(b||0),0);
      if (total > 0) out.riskLevel = 'medium';
      if ((vuln.critical||0) > 0) out.riskLevel = 'high';
    }

    // detect outdated via npm outdated (fallback)
    // prefer `npm outdated --json` to detect current/wanted/latest
    try {
      const outdated = await runNpmOutdated(root);
      if (outdated && typeof outdated === 'object') {
        const list = Object.keys(outdated).map((name) => {
          const info = outdated[name] || {};
          return {
            name,
            current: info.current || null,
            wanted: info.wanted || null,
            latest: info.latest || null,
            type: info.type || null,
          };
        });
        out.outdated = list;
        out.updates = list.filter(i => i.latest && i.current && i.latest !== i.current)
          .map(i => ({ name: i.name, from: i.current, to: i.latest }));
        // we do not auto-apply updates here; the pipeline or a separate agent/endpoint should perform installs
        out.canAutoUpdate = false;
      }
    } catch (e) {
      out.outdated = [];
    }
  } catch (e) {
    // ignore
  }
  return out;
}

module.exports = { run };

