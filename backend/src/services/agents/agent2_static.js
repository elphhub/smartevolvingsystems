// AI-2: Static Code Analysis Agent
const fs = require('fs');
const path = require('path');

function scanFilesForSizes(root) {
  const results = [];
  function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        walk(full);
      } else if (/\.(js|ts|jsx|tsx)$/.test(name)) {
        results.push({ path: full, size: stat.size, lines: Math.max(0, fs.readFileSync(full, 'utf8').split('\n').length) });
      }
    }
  }
  walk(root);
  return results;
}

async function run(intake) {
  // if the intake has a localPath, perform basic static heuristics
  const root = intake.localPath;
  const out = { largeFiles: [], largeFunctions: [], duplicatedLogic: [], missingErrorHandling: [], filesAnalyzed: 0 };
  try {
    if (!root || !fs.existsSync(root)) return out;
    const files = scanFilesForSizes(root);
    out.filesAnalyzed = files.length;
    // large files (>1000 lines)
    out.largeFiles = files.filter(f => f.lines > 1000).map(f => ({ file: path.relative(root, f.path), lines: f.lines }));

    // naive function size detection: look for 'function' or '=>' and count block lines
    for (const f of files) {
      const text = fs.readFileSync(f.path, 'utf8');
      const fnMatches = text.match(/function\s+\w+\s*\(|=>/g);
      if (fnMatches) {
        // crude: count lines and if file has many matches, report
        const lines = text.split('\n');
        let currentFn = null; let fnStart = 0;
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (/function\s+\w+\s*\(|=>/.test(line)) { currentFn = 'fn'; fnStart = i; }
          if (currentFn && /\}/.test(line) && i - fnStart > 50) {
            out.largeFunctions.push({ file: path.relative(root, f.path), startLine: fnStart + 1, length: i - fnStart });
            currentFn = null;
          }
        }
      }
    }

    // missingErrorHandling: naive check for 'try' usage in files containing 'await' or 'then'
    out.missingErrorHandling = files.filter(f => {
      const text = fs.readFileSync(f.path, 'utf8');
      return /(await\s+|\.then\()/.test(text) && !/try\s*\{/.test(text);
    }).map(f => ({ file: path.relative(root, f.path) }));
  } catch (e) {
    // fallback to empty results
  }
  return out;
}

module.exports = { run };
