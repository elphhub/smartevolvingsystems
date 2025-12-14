const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sourceType: { type: String, enum: ['github', 'zip'], required: true },
  repoUrl: { type: String },
  status: { type: String, default: 'created' },
  createdAt: { type: Date, default: Date.now },
  localPath: { type: String },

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
  diffs: [{ name: String, path: String, summary: String }]
});

module.exports = mongoose.model('Project', ProjectSchema);
