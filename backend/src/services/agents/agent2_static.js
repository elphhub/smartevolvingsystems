// AI-2: Static Code Analysis Agent (Multi-language)
const fs = require('fs');
const path = require('path');

function scanFilesForSizes(root, extensions = ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.go', '.rb', '.php']) {
  const results = [];
  function walk(dir, depth = 0) {
    if (depth > 10) return; // limit recursion
    try {
      for (const name of fs.readdirSync(dir)) {
        if (name.startsWith('.')) continue;
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
          // Skip common ignored directories
          if (['node_modules', 'dist', 'build', '__pycache__', '.git', 'venv', '.venv', 'vendor', 'target'].includes(name)) {
            continue;
          }
          walk(full, depth + 1);
        } else if (extensions.some(ext => name.endsWith(ext))) {
          try {
            const content = fs.readFileSync(full, 'utf8');
            const lines = content.split('\n').length;
            results.push({ 
              path: full, 
              size: stat.size, 
              lines,
              ext: path.extname(name)
            });
          } catch (e) {
            // Skip unreadable files
          }
        }
      }
    } catch (e) {
      // ignore directory read errors
    }
  }
  walk(root);
  return results;
}

function analyzeComplexity(content, ext) {
  // Detect complex structures by language
  const issues = [];

  if (['.js', '.ts', '.jsx', '.tsx'].includes(ext)) {
    // JavaScript: detect large functions, nested callbacks, missing error handling
    const fnMatches = (content.match(/function|=>/g) || []).length;
    const nestedCallbacks = (content.match(/\.then\(|\.catch\(|async.*=>/g) || []).length;
    const tryBlocks = (content.match(/try\s*{/g) || []).length;

    if (nestedCallbacks > tryBlocks + 1) {
      issues.push({
        type: 'async_handling',
        description: 'Consider using async/await instead of promise chains',
        files: 1
      });
    }
  } else if (['.py'].includes(ext)) {
    // Python: detect long methods, missing docstrings, complexity
    const classDefs = (content.match(/^class\s+/gm) || []).length;
    const methodDefs = (content.match(/^\s{4}def\s+/gm) || []).length;
    const docstrings = (content.match(/"""|\'\'\'/g) || []).length;

    if (docstrings < (classDefs + methodDefs) / 2) {
      issues.push({
        type: 'missing_docstrings',
        description: 'Add docstrings to classes and methods',
        files: 1
      });
    }
  } else if (['.java'].includes(ext)) {
    // Java: detect large classes, missing javadoc
    const classDefs = (content.match(/public\s+class\s+/g) || []).length;
    const javadoc = (content.match(/\/\*\*[\s\S]*?\*\//g) || []).length;

    if (javadoc < classDefs) {
      issues.push({
        type: 'missing_javadoc',
        description: 'Add Javadoc comments to public classes',
        files: 1
      });
    }
  }

  return issues;
}

async function run(intake) {
  // if the intake has a localPath, perform static analysis
  const root = intake.localPath;
  const out = { 
    largeFiles: [], 
    largeFunctions: [], 
    duplicatedLogic: [], 
    missingErrorHandling: [], 
    filesAnalyzed: 0,
    by_language: {},
    complexity_issues: []
  };

  try {
    if (!root || !fs.existsSync(root)) return out;

    // Enhanced file scan - multi-language support
    const files = scanFilesForSizes(root);
    out.filesAnalyzed = files.length;

    // Group files by extension
    const byExt = {};
    files.forEach(f => {
      if (!byExt[f.ext]) byExt[f.ext] = [];
      byExt[f.ext].push(f);
    });

    out.by_language = Object.entries(byExt).map(([ext, fileList]) => ({
      language: ext,
      count: fileList.length,
      total_lines: fileList.reduce((a, f) => a + f.lines, 0)
    }));

    // Detect large files (>1000 lines) across all languages
    out.largeFiles = files
      .filter(f => f.lines > 1000)
      .map(f => ({ 
        file: path.relative(root, f.path), 
        lines: f.lines,
        size_mb: (f.size / 1024 / 1024).toFixed(2)
      }));

    // JavaScript/TypeScript specific analysis
    const jsFiles = files.filter(f => ['.js', '.ts', '.jsx', '.tsx'].includes(f.ext));
    for (const f of jsFiles) {
      try {
        const text = fs.readFileSync(f.path, 'utf8');
        
        // Detect large functions
        const lines = text.split('\n');
        let currentFn = null;
        let fnStart = 0;
        let braceDepth = 0;

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (/function\s+\w+\s*\(|=>\s*{|async\s+\w+\s*=/.test(line)) {
            currentFn = line.trim().slice(0, 50);
            fnStart = i;
            braceDepth = 0;
          }
          
          if (currentFn) {
            braceDepth += (line.match(/{/g) || []).length;
            braceDepth -= (line.match(/}/g) || []).length;
            
            if (braceDepth === 0 && i > fnStart && i - fnStart > 50) {
              out.largeFunctions.push({
                file: path.relative(root, f.path),
                function: currentFn,
                startLine: fnStart + 1,
                length: i - fnStart
              });
              currentFn = null;
            }
          }
        }

        // Missing error handling
        if (/(await\s+|\.then\(|\.catch\(|fs\.|crypto\.|http\.)/i.test(text) && !/try\s*\{/.test(text)) {
          out.missingErrorHandling.push({
            file: path.relative(root, f.path),
            reason: 'Async operations without try/catch or promise error handling'
          });
        }
      } catch (e) {
        // Skip analysis errors
      }
    }

    // Python specific analysis
    const pyFiles = files.filter(f => f.ext === '.py');
    for (const f of pyFiles) {
      try {
        const text = fs.readFileSync(f.path, 'utf8');
        const issues = analyzeComplexity(text, '.py');
        issues.forEach(issue => {
          if (!out.complexity_issues.find(i => i.type === issue.type)) {
            out.complexity_issues.push({
              ...issue,
              file: path.relative(root, f.path)
            });
          }
        });
      } catch (e) {
        // Skip analysis errors
      }
    }

    // Java specific analysis
    const javaFiles = files.filter(f => f.ext === '.java');
    for (const f of javaFiles) {
      try {
        const text = fs.readFileSync(f.path, 'utf8');
        
        // Large classes (>500 lines)
        if (f.lines > 500) {
          out.largeFiles.push({
            file: path.relative(root, f.path),
            lines: f.lines,
            note: 'Consider breaking into smaller classes'
          });
        }

        const issues = analyzeComplexity(text, '.java');
        issues.forEach(issue => {
          if (!out.complexity_issues.find(i => i.type === issue.type)) {
            out.complexity_issues.push({
              ...issue,
              file: path.relative(root, f.path)
            });
          }
        });
      } catch (e) {
        // Skip analysis errors
      }
    }

  } catch (e) {
    console.error(`[AGENT2] Analysis error: ${e.message}`);
  }

  return out;
}

module.exports = { run };
