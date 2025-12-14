const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  issue: { type: String, required: true },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Low' },
  suggestion: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('FeedbackInsight', FeedbackSchema);
