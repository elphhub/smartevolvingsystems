const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sourceType: { type: String, enum: ['github', 'zip'], required: true },
  repoUrl: { type: String },
  status: { type: String, default: 'created' },
  createdAt: { type: Date, default: Date.now },
  localPath: { type: String },

  // GitHub push configuration (optional - for pushing improvements back)
  pushConfig: {
    enabled: { type: Boolean, default: false },
    repoUrl: { type: String },      // GitHub repo URL for push destination
    branch: { type: String, default: 'main' },
    gitHubToken: { type: String },  // GitHub personal access token (should be encrypted in production)
    createPullRequest: { type: Boolean, default: true }, // Create PR instead of direct push
    prTitle: { type: String, default: 'AI-Powered Code Improvements' },
    prBranch: { type: String }  // Auto-generated feature branch name
  },

  // Persisted analysis metadata (scanner output)
  metadata: {
    languages: [String],
    frameworks: [String],
    hasTests: { type: Boolean, default: false },
    complexity: { type: String },
    files: { type: Number },
    lines: { type: Number }
  },

  // Per-agent status map: { '0': 'completed', '1': 'running', ... }
  agentsStatus: { type: Map, of: String, default: {} },

  // Telemetry consent / enable flag
  enableTelemetry: { type: Boolean, default: false },

  // Final report produced by pipeline
  report: { type: mongoose.Schema.Types.Mixed },

  // Array of diffs/rollback info produced by code-modifier
  diffs: [{ name: String, path: String, summary: String }],

  // GitHub push result
  pushResult: {
    status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
    message: { type: String },
    pushUrl: { type: String },  // URL to the commit or PR
    timestamp: { type: Date }
  }
});

module.exports = mongoose.model('Project', ProjectSchema);
