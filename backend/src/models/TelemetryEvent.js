const mongoose = require('mongoose');

const TelemetrySchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  type: { type: String, enum: ['ERROR', 'PERFORMANCE', 'USAGE'], required: true },
  payload: { type: mongoose.Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TelemetryEvent', TelemetrySchema);
