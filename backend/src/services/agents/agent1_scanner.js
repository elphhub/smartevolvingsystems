// AI-1: Project Scanner Agent (detects project type, languages, frameworks)
const fs = require('fs').promises;
const path = require('path');

async function detectLanguagesAndFrameworks(localPath) {
  const languages = new Set();
  const frameworks = new Set();
  let hasTests = false;
  let files = 0;
  let lines = 0;

  try {
    // First check if localPath is the nested root (single subfolder zip)
    let searchPath = localPath;
    try {
      const entries = await fs.readdir(localPath, { withFileTypes: true });
      if (entries.length === 1 && entries[0].isDirectory() && !entries[0].name.startsWith('.')) {
        const nestedPath = path.join(localPath, entries[0].name);
        const nestedEntries = await fs.readdir(nestedPath);
        // if nested folder has typical project files, use it instead
        if (nestedEntries.some((n) => ['requirements.txt', 'package.json', 'setup.py', 'src', 'lib'].includes(n))) {
          searchPath = nestedPath;
          console.info(`[SCANNER] Found nested project structure, using: ${searchPath}`);
        }
      }
    } catch (e) {
      // continue with original path
    }

    // Walk directory and count files/lines
    async function walkDir(dir, depth = 0) {
      if (depth > 5) return; // limit depth
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory()) {
          if (!['node_modules', '.git', 'dist', 'build', '__pycache__', '.venv', 'venv'].includes(entry.name)) {
            await walkDir(fullPath, depth + 1);
          }
        } else if (entry.isFile()) {
          files++;
          const ext = path.extname(entry.name);
          const name = entry.name;

          // Detect languages by file extension
          if (['.js', '.jsx', '.mjs', '.ts', '.tsx'].includes(ext)) languages.add('JavaScript');
          if (['.py'].includes(ext)) languages.add('Python');
          if (['.java', '.class'].includes(ext)) languages.add('Java');
          if (['.cpp', '.c', '.cc', '.cxx'].includes(ext)) languages.add('C++');
          if (['.go'].includes(ext)) languages.add('Go');
          if (['.rs'].includes(ext)) languages.add('Rust');
          if (['.rb'].includes(ext)) languages.add('Ruby');
          if (['.php'].includes(ext)) languages.add('PHP');

          // Detect frameworks
          if (name === 'package.json') languages.add('JavaScript');
          if (name === 'requirements.txt' || name === 'setup.py' || name === 'Pipfile' || name === 'pyproject.toml') languages.add('Python');
          if (name === 'pom.xml' || name === 'build.gradle') languages.add('Java');

          // Test detection
          if (['test', 'spec', '__tests__'].some((t) => name.includes(t))) hasTests = true;

          // Count lines (sample)
          if (['.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.go', '.rb', '.php'].includes(ext)) {
            try {
              const content = await fs.readFile(fullPath, 'utf-8').catch(() => '');
              lines += (content.split('\n') || []).length;
            } catch (e) { }
          }
        }
      }
    }
    
    await walkDir(searchPath);

    // Check package.json for JavaScript frameworks
    try {
      const pkgPath = path.join(searchPath, 'package.json');
      const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf-8'));
      if (pkg.dependencies || pkg.devDependencies) {
        const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
        if (allDeps.react) frameworks.add('React');
        if (allDeps.vue) frameworks.add('Vue');
        if (allDeps.angular) frameworks.add('Angular');
        if (allDeps.next) frameworks.add('Next.js');
        if (allDeps.nuxt) frameworks.add('Nuxt');
        if (allDeps.express || allDeps['express-framework']) frameworks.add('Express');
      }
    } catch (e) { }

    // Check requirements.txt for Python frameworks
    try {
      const reqPath = path.join(searchPath, 'requirements.txt');
      const content = await fs.readFile(reqPath, 'utf-8');
      console.info(`[SCANNER] requirements.txt found, parsing for frameworks`);
      const deps = content.split('\n').map((l) => l.split('==')[0].split('>=')[0].split('<=')[0].split('>')[0].split('<')[0].trim().toLowerCase()).filter((d) => d);
      console.info(`[SCANNER] Python dependencies: ${deps.slice(0,8).join(',')}`);
      if (deps.some((d) => d === 'django')) frameworks.add('Django');
      if (deps.some((d) => d === 'flask')) frameworks.add('Flask');
      if (deps.some((d) => d === 'fastapi')) frameworks.add('FastAPI');
      if (deps.some((d) => d === 'pyramid')) frameworks.add('Pyramid');
      console.info(`[SCANNER] Detected frameworks: ${Array.from(frameworks).join(',')}`);
    } catch (e) { 
      console.warn(`[SCANNER] error reading requirements.txt: ${e.message}`);
    }

    // Check setup.py for Python frameworks
    try {
      const setupPath = path.join(searchPath, 'setup.py');
      const content = await fs.readFile(setupPath, 'utf-8');
      if (content.includes('django')) frameworks.add('Django');
      if (content.includes('flask')) frameworks.add('Flask');
      if (content.includes('fastapi')) frameworks.add('FastAPI');
    } catch (e) { }

  } catch (e) {
    console.warn('[SCANNER] Error during file walk', e.message);
  }

  const complexity = files > 500 ? 'high' : files > 100 ? 'medium' : 'low';
  return {
    languages: Array.from(languages).length ? Array.from(languages) : ['Unknown'],
    frameworks: Array.from(frameworks).length ? Array.from(frameworks) : ['None'],
    hasTests,
    files,
    lines,
    complexity
  };
}

async function run(intake) {
  const localPath = intake.localPath;
  if (!localPath) {
    return {
      languages: ['Unknown'],
      frameworks: ['None'],
      hasTests: false,
      complexity: 'unknown'
    };
  }

  const result = await detectLanguagesAndFrameworks(localPath);
  console.info(`[SCANNER] Detected: languages=${result.languages}, frameworks=${result.frameworks}, files=${result.files}, hasTests=${result.hasTests}`);
  return result;
}

module.exports = { run };
