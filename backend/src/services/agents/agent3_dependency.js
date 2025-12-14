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

function runPipAudit(cwd) {
  return new Promise((resolve) => {
    // Try pip-audit first (modern tool)
    exec('pip-audit --desc', { cwd, timeout: 30_000 }, (err, stdout) => {
      if (!err || stdout) {
        try {
          resolve({ output: stdout, tool: 'pip-audit' });
        } catch (e) { resolve(null); }
      } else {
        // Fallback to safety check
        exec('safety check --json', { cwd, timeout: 30_000 }, (safetyErr, safetyOut) => {
          try {
            const result = safetyOut ? JSON.parse(safetyOut) : null;
            resolve(result ? { output: result, tool: 'safety' } : null);
          } catch (e) { resolve(null); }
        });
      }
    });
  });
}

function parsePythonRequirements(content) {
  // Parse requirements.txt or similar format
  // Returns list of { package, version, type }
  const lines = content.split('\n').filter(l => l.trim() && !l.startsWith('#'));
  return lines.map(line => {
    const match = line.match(/^([a-zA-Z0-9_-]+)(.*?)$/);
    if (match) {
      return {
        package: match[1],
        version: match[2].trim() || '*',
        type: 'direct'
      };
    }
    return null;
  }).filter(Boolean);
}

async function run(intake) {
  const out = { 
    outdated: [], 
    updates: [], 
    riskLevel: 'low', 
    audit: null, 
    canAutoUpdate: false,
    pythonAudit: null,
    language: 'unknown'
  };

  try {
    const root = intake.localPath;
    if (!root || !fs.existsSync(root)) return out;

    // Try npm audit first (JavaScript project)
    const pkg = path.join(root, 'package.json');
    if (fs.existsSync(pkg)) {
      out.language = 'javascript';
      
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
          out.canAutoUpdate = false;
        }
      } catch (e) {
        out.outdated = [];
      }

      return out;
    }

    // Try Python dependency audit (Python project)
    const reqsFiles = ['requirements.txt', 'requirements-dev.txt', 'Pipfile', 'pyproject.toml', 'setup.py'];
    let hasPythonDeps = false;

    for (const reqFile of reqsFiles) {
      const reqPath = path.join(root, reqFile);
      if (fs.existsSync(reqPath)) {
        out.language = 'python';
        hasPythonDeps = true;

        try {
          if (reqFile === 'requirements.txt' || reqFile === 'requirements-dev.txt') {
            const content = fs.readFileSync(reqPath, 'utf-8');
            const packages = parsePythonRequirements(content);
            out.outdated = packages.map(p => ({
              name: p.package,
              current: p.version,
              wanted: null,
              latest: null,
              type: 'python'
            }));
          }
        } catch (e) {
          console.warn(`[AGENT3] Could not parse ${reqFile}: ${e.message}`);
        }

        // Run pip-audit or safety check
        try {
          const pyAudit = await runPipAudit(root);
          if (pyAudit) {
            out.pythonAudit = pyAudit;
            
            // Detect vulnerabilities from pip-audit output
            if (pyAudit.tool === 'safety' && Array.isArray(pyAudit.output)) {
              if (pyAudit.output.length > 0) {
                out.riskLevel = 'high';
              }
            } else if (typeof pyAudit.output === 'string' && pyAudit.output.includes('Found')) {
              out.riskLevel = 'medium';
            }
          }
        } catch (e) {
          console.warn(`[AGENT3] Could not run Python audit: ${e.message}`);
        }

        break; // Stop at first requirements file found
      }
    }

    // Check for Java dependencies (pom.xml, build.gradle)
    const pomPath = path.join(root, 'pom.xml');
    const gradlePath = path.join(root, 'build.gradle');

    if (fs.existsSync(pomPath)) {
      out.language = 'java';
      // Maven project - could integrate mvn dependency:analyze
      console.info('[AGENT3] Maven project detected - dependency audit not yet implemented');
    } else if (fs.existsSync(gradlePath)) {
      out.language = 'java';
      console.info('[AGENT3] Gradle project detected - dependency audit not yet implemented');
    }

  } catch (e) {
    console.error(`[AGENT3] Error: ${e.message}`);
  }

  return out;
}

module.exports = { run };

