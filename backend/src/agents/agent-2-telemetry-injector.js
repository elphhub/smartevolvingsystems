/**
 * Agent 2: Telemetry Injector
 * 
 * Injects telemetry collection scripts into project code
 * Adds configuration for API endpoint, project ID, and keys
 * After: Agent 1 Scanner completes
 * Before: Agent 3 Static Analysis
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { getAgentRules } = require('./agentRulesService');

/**
 * Telemetry injection templates
 */
const TELEMETRY_TEMPLATES = {
  // Node.js backend telemetry client
  'nodejs-telemetry-client': `
/**
 * Telemetry Client for Node.js
 * Automatically collects errors, performance metrics, and health data
 */

class TelemetryCollector {
  constructor(config) {
    this.projectId = config.projectId;
    this.projectKey = config.projectKey;
    this.endpoint = config.endpoint;
    this.instanceId = config.instanceId || process.env.INSTANCE_ID || 'dev';
    this.batchSize = config.batchSize || 50;
    this.flushInterval = config.flushInterval || 180000; // 3 minutes for showcase
    this.retryAttempts = config.retryAttempts || 3;
    
    this.queue = [];
    this.isRunning = false;
    this.lastFlush = Date.now();
    
    this.startBatching();
    this.attachGlobalHandlers();
  }

  /**
   * Collect error data
   */
  captureError(error, context = {}) {
    const event = {
      type: 'error',
      timestamp: new Date().toISOString(),
      message: error.message,
      stack: error.stack,
      context,
      instanceId: this.instanceId
    };
    
    this.queue.push(event);
    
    if (this.queue.length >= this.batchSize) {
      this.flush();
    }
  }

  /**
   * Collect performance metric
   */
  captureMetric(metricName, value, tags = {}) {
    const event = {
      type: 'metric',
      timestamp: new Date().toISOString(),
      name: metricName,
      value,
      tags,
      instanceId: this.instanceId
    };
    
    this.queue.push(event);
    
    if (this.queue.length >= this.batchSize) {
      this.flush();
    }
  }

  /**
   * Collect health check
   */
  captureHealth(status, details = {}) {
    const event = {
      type: 'health',
      timestamp: new Date().toISOString(),
      status,
      details,
      instanceId: this.instanceId
    };
    
    this.queue.push(event);
  }

  /**
   * Batch and send telemetry
   */
  async flush() {
    if (this.queue.length === 0) return;
    
    const batch = this.queue.splice(0, this.batchSize);
    
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Project-ID': this.projectId,
          'X-Project-Key': this.projectKey
        },
        body: JSON.stringify({
          projectId: this.projectId,
          timestamp: new Date().toISOString(),
          events: batch
        })
      });

      if (!response.ok) {
        console.error(\`Telemetry flush failed: \${response.status}\`);
        // Re-queue failed batch
        this.queue.unshift(...batch);
      }
    } catch (error) {
      console.error('Telemetry transmission error:', error);
      this.queue.unshift(...batch);
    }
  }

  /**
   * Start batching interval
   */
  startBatching() {
    this.isRunning = true;
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.flushInterval);
  }

  /**
   * Stop batching
   */
  stopBatching() {
    if (this.flushTimer) clearInterval(this.flushTimer);
    this.isRunning = false;
    this.flush(); // Final flush
  }

  /**
   * Attach global error handlers
   */
  attachGlobalHandlers() {
    // Uncaught exceptions
    process.on('uncaughtException', (error) => {
      this.captureError(error, { type: 'uncaughtException' });
      this.flush();
    });

    // Unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      this.captureError(
        new Error(\`Unhandled rejection: \${reason}\`),
        { type: 'unhandledRejection' }
      );
      this.flush();
    });

    // Graceful shutdown
    process.on('SIGINT', () => {
      this.stopBatching();
      process.exit(0);
    });
  }
}

// Export for require()
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TelemetryCollector;
}
`.trim(),

  // React/Browser telemetry client
  'browser-telemetry-client': `
/**
 * Telemetry Client for Browser/React
 * Automatically collects JS errors, performance metrics, and user actions
 */

class BrowserTelemetryCollector {
  constructor(config) {
    this.projectId = config.projectId;
    this.projectKey = config.projectKey;
    this.endpoint = config.endpoint;
    this.instanceId = config.instanceId || 'browser-' + Date.now();
    this.batchSize = config.batchSize || 50;
    this.flushInterval = config.flushInterval || 180000; // 3 minutes for showcase
    
    this.queue = [];
    this.isRunning = false;
    
    this.startBatching();
    this.attachGlobalHandlers();
  }

  /**
   * Capture JavaScript error
   */
  captureError(error, context = {}) {
    const event = {
      type: 'error',
      timestamp: new Date().toISOString(),
      message: error.message || String(error),
      stack: error.stack || '',
      context,
      instanceId: this.instanceId,
      userAgent: navigator.userAgent
    };
    
    this.queue.push(event);
    
    if (this.queue.length >= this.batchSize) {
      this.flush();
    }
  }

  /**
   * Capture performance metric
   */
  captureMetric(metricName, value, tags = {}) {
    const event = {
      type: 'metric',
      timestamp: new Date().toISOString(),
      name: metricName,
      value,
      tags,
      instanceId: this.instanceId
    };
    
    this.queue.push(event);
    
    if (this.queue.length >= this.batchSize) {
      this.flush();
    }
  }

  /**
   * Capture user action
   */
  captureAction(actionName, details = {}) {
    const event = {
      type: 'action',
      timestamp: new Date().toISOString(),
      name: actionName,
      details,
      instanceId: this.instanceId,
      url: window.location.href
    };
    
    this.queue.push(event);
  }

  /**
   * Capture Web Vitals
   */
  captureWebVital(name, value, id) {
    const event = {
      type: 'web-vital',
      timestamp: new Date().toISOString(),
      name,
      value,
      id,
      instanceId: this.instanceId
    };
    
    this.queue.push(event);
  }

  /**
   * Batch and send telemetry
   */
  async flush() {
    if (this.queue.length === 0) return;
    
    const batch = this.queue.splice(0, this.batchSize);
    
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Project-ID': this.projectId,
          'X-Project-Key': this.projectKey
        },
        body: JSON.stringify({
          projectId: this.projectId,
          timestamp: new Date().toISOString(),
          events: batch
        }),
        keepalive: true // Important for unload events
      });

      if (!response.ok) {
        console.error(\`Telemetry flush failed: \${response.status}\`);
        this.queue.unshift(...batch);
      }
    } catch (error) {
      console.error('Telemetry transmission error:', error);
      this.queue.unshift(...batch);
    }
  }

  /**
   * Start batching interval
   */
  startBatching() {
    this.isRunning = true;
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.flushInterval);
  }

  /**
   * Stop batching
   */
  stopBatching() {
    if (this.flushTimer) clearInterval(this.flushTimer);
    this.isRunning = false;
    this.flush();
  }

  /**
   * Attach global error handlers
   */
  attachGlobalHandlers() {
    // Global error handler
    window.addEventListener('error', (event) => {
      this.captureError(event.error || new Error(event.message), {
        type: 'uncaughtException'
      });
    });

    // Unhandled promise rejection
    window.addEventListener('unhandledrejection', (event) => {
      this.captureError(
        new Error(\`Unhandled rejection: \${event.reason}\`),
        { type: 'unhandledRejection' }
      );
    });

    // Flush before page unload
    window.addEventListener('beforeunload', () => {
      this.flush();
    });
  }
}

// Export for global use
if (typeof window !== 'undefined') {
  window.BrowserTelemetryCollector = BrowserTelemetryCollector;
}
`.trim()
};

/**
 * Agent 2: Telemetry Injector
 */
class TelemetryInjectorAgent {
  constructor(projectPath, projectId, projectKey) {
    this.projectPath = projectPath;
    this.projectId = projectId;
    this.projectKey = projectKey;
    this.injectedDir = path.join(projectPath, 'injected');
    this.agentId = 2;
  }

  /**
   * Main injection workflow
   */
  async execute() {
    try {
      console.log('🔌 Agent 2: Starting Telemetry Injection...');

      // Get Agent 2 rules from database
      const rules = await getAgentRules(this.agentId);

      // Create injected directory
      this.createInjectedDirectory();

      // Detect project type (Node.js vs React/Browser)
      const projectType = this.detectProjectType();

      // Inject appropriate telemetry client
      if (projectType === 'nodejs') {
        this.injectNodejsTelemetry(rules);
      } else if (projectType === 'react' || projectType === 'browser') {
        this.injectBrowserTelemetry(rules);
      } else {
        this.injectBothTelemetry(rules); // Mixed project
      }

      // Commit injected scripts
      this.commitInjection();

      console.log('✅ Telemetry injection complete');
      return {
        success: true,
        injectedDir: this.injectedDir,
        scripts: this.getInjectedScripts()
      };
    } catch (error) {
      console.error('❌ Telemetry injection failed:', error);
      throw error;
    }
  }

  /**
   * Create injected directory
   */
  createInjectedDirectory() {
    if (!fs.existsSync(this.injectedDir)) {
      fs.mkdirSync(this.injectedDir, { recursive: true });
      console.log(`📁 Created injected directory: ${this.injectedDir}`);
    }
  }

  /**
   * Detect project type by analyzing package.json and files
   */
  detectProjectType() {
    const packageJsonPath = path.join(this.projectPath, 'package.json');
    
    if (!fs.existsSync(packageJsonPath)) {
      return 'unknown';
    }

    try {
      const packageJson = JSON.parse(
        fs.readFileSync(packageJsonPath, 'utf8')
      );

      const hasReact = 
        packageJson.dependencies?.react ||
        packageJson.devDependencies?.react;
      const hasExpress =
        packageJson.dependencies?.express ||
        packageJson.devDependencies?.express;

      if (hasReact) return 'react';
      if (hasExpress) return 'nodejs';
      if (packageJson.type === 'module') return 'nodejs';

      return 'mixed';
    } catch (error) {
      return 'unknown';
    }
  }

  /**
   * Inject Node.js telemetry
   */
  injectNodejsTelemetry(rules) {
    const telemetryClient = this.replaceTemplateVariables(
      TELEMETRY_TEMPLATES['nodejs-telemetry-client'],
      rules
    );

    const filePath = path.join(this.injectedDir, 'telemetry-client.js');
    fs.writeFileSync(filePath, telemetryClient);
    console.log('✅ Injected Node.js telemetry client');

    // Create initialization wrapper
    const initScript = `
// Telemetry Initialization (Node.js)
const TelemetryCollector = require('./telemetry-client');

const telemetry = new TelemetryCollector({
  projectId: '${this.projectId}',
  projectKey: '${this.projectKey}',
  endpoint: process.env.TELEMETRY_ENDPOINT || 'http://localhost:3001/api/telemetry/collect',
  instanceId: process.env.INSTANCE_ID || 'node-' + process.pid,
  batchSize: 50,
  flushInterval: 180000, // 3 minutes for showcase
  retryAttempts: 3
});

module.exports = telemetry;
    `.trim();

    const initPath = path.join(this.injectedDir, 'telemetry-init.js');
    fs.writeFileSync(initPath, initScript);
    console.log('✅ Injected Node.js telemetry initialization');
  }

  /**
   * Inject Browser/React telemetry
   */
  injectBrowserTelemetry(rules) {
    const telemetryClient = this.replaceTemplateVariables(
      TELEMETRY_TEMPLATES['browser-telemetry-client'],
      rules
    );

    const filePath = path.join(this.injectedDir, 'telemetry-browser.js');
    fs.writeFileSync(filePath, telemetryClient);
    console.log('✅ Injected Browser telemetry client');

    // Create initialization script
    const initScript = `
// Telemetry Initialization (Browser/React)
(function() {
  const telemetry = new BrowserTelemetryCollector({
    projectId: '${this.projectId}',
    projectKey: '${this.projectKey}',
    endpoint: window.location.origin + '/api/telemetry/collect',
    instanceId: 'browser-' + Math.random().toString(36).substr(2, 9),
    batchSize: 50,
    flushInterval: 180000, // 3 minutes for showcase
  });

  window.telemetry = telemetry;

  // Capture React errors if React is present
  if (window.React && window.React.Component) {
    const originalRender = window.React.Component.prototype.componentDidCatch;
    window.React.Component.prototype.componentDidCatch = function(error, errorInfo) {
      telemetry.captureError(error, { component: this.constructor.name });
      if (originalRender) originalRender.call(this, error, errorInfo);
    };
  }
})();
    `.trim();

    const initPath = path.join(this.injectedDir, 'telemetry-browser-init.js');
    fs.writeFileSync(initPath, initScript);
    console.log('✅ Injected Browser telemetry initialization');
  }

  /**
   * Inject both Node.js and Browser telemetry (for mixed projects)
   */
  injectBothTelemetry(rules) {
    this.injectNodejsTelemetry(rules);
    this.injectBrowserTelemetry(rules);
  }

  /**
   * Replace template variables in scripts
   */
  replaceTemplateVariables(template, rules) {
    let result = template;
    result = result.replace(/\{\{PROJECT_ID\}\}/g, this.projectId);
    result = result.replace(/\{\{PROJECT_KEY\}\}/g, this.projectKey);
    result = result.replace(/\{\{TELEMETRY_ENDPOINT\}\}/g, 
      process.env.TELEMETRY_ENDPOINT || 'http://localhost:3001/api/telemetry/collect'
    );
    
    // Add batch interval from rules if available
    const flushRule = rules.rules?.find(r => r.name === 'inject_performance_monitoring');
    if (flushRule?.thresholds?.batchInterval) {
      result = result.replace(/flushInterval: 180000/g, 
        `flushInterval: ${flushRule.thresholds.batchInterval}`
      );
    }

    return result;
  }

  /**
   * Commit injection to git
   */
  commitInjection() {
    try {
      const cwd = this.projectPath;

      // Add telemetry scripts to git
      execSync('git add injected/', { cwd, stdio: 'pipe' });

      // Create commit message
      const commitMessage = `feat: Add telemetry collection scripts

- Inject error tracking
- Add performance monitoring (3 min batches)
- Add health checks
- Configure for endpoint: ${process.env.TELEMETRY_ENDPOINT || 'localhost'}`;

      execSync(`git commit -m "${commitMessage}"`, { cwd, stdio: 'pipe' });
      console.log('✅ Committed telemetry injection to git');
    } catch (error) {
      console.log('⚠️  Telemetry injection commit skipped (git may not be ready)');
    }
  }

  /**
   * Get list of injected scripts
   */
  getInjectedScripts() {
    if (!fs.existsSync(this.injectedDir)) {
      return [];
    }

    return fs.readdirSync(this.injectedDir)
      .filter(f => f.endsWith('.js'))
      .map(f => ({
        filename: f,
        path: path.join('injected', f),
        size: fs.statSync(path.join(this.injectedDir, f)).size
      }));
  }
}

module.exports = TelemetryInjectorAgent;
