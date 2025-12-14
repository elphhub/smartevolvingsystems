/**
 * Telemetry Collection Service
 * 
 * Receives telemetry data from running projects in production.
 * Data is stored and processed by AI agents for continuous improvement.
 * 
 * Supported Telemetry Types:
 * - Performance metrics (response times, memory, CPU)
 * - Errors & exceptions (with stack traces)
 * - User behavior (features used, user flows)
 * - System health (uptime, availability)
 * - Resource usage (database queries, API calls)
 */

const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

/**
 * Telemetry Data Schema
 */
const telemetrySchema = new mongoose.Schema({
  // Project & Session Info
  projectId: {
    type: String,
    required: true,
    index: true
  },
  projectName: String,
  environment: {
    type: String,
    enum: ['production', 'staging', 'development'],
    default: 'production'
  },
  instanceId: String,  // Which running instance sent this
  
  // Telemetry Data
  type: {
    type: String,
    enum: ['error', 'metric', 'event', 'performance', 'health'],
    required: true,
    index: true
  },
  
  // For errors
  error: {
    message: String,
    stack: String,
    code: String,
    frequency: Number,  // How many times occurred
    lastOccurred: Date
  },
  
  // For metrics
  metrics: {
    responseTime: Number,  // milliseconds
    memoryUsage: Number,   // MB
    cpuUsage: Number,      // percentage
    errorRate: Number,     // percentage
    successRate: Number,   // percentage
    requestCount: Number
  },
  
  // For events/features
  event: {
    name: String,
    category: String,
    userAction: Boolean,
    data: mongoose.Schema.Types.Mixed
  },
  
  // Performance data
  performance: {
    operationName: String,
    duration: Number,      // milliseconds
    slow: Boolean,        // if > threshold
    threshold: Number     // expected duration
  },
  
  // Health checks
  health: {
    status: {
      type: String,
      enum: ['healthy', 'degraded', 'unhealthy']
    },
    dependencies: {
      database: String,
      cache: String,
      externalApis: [String],
      uptime: Number  // percentage
    }
  },
  
  // Metadata
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  version: String,  // Project/app version
  userId: String,   // If user-specific
  severity: {
    type: String,
    enum: ['info', 'warning', 'error', 'critical'],
    default: 'info'
  },
  
  // Processing status
  processed: {
    type: Boolean,
    default: false,
    index: true
  },
  processedAt: Date,
  processedBy: String,  // Which agent processed it
  actionTaken: String   // What improvement was made
});

// Indexes for efficient querying
telemetrySchema.index({ projectId: 1, timestamp: -1 });
telemetrySchema.index({ type: 1, processed: 1 });
telemetrySchema.index({ severity: 1 });

const Telemetry = mongoose.model('Telemetry', telemetrySchema);

/**
 * POST /api/telemetry
 * 
 * Receive telemetry data from running projects
 * 
 * Headers:
 *   X-Project-ID: project identifier
 *   X-Project-Key: secret key for verification
 *   X-Instance-ID: running instance identifier
 * 
 * Body: {
 *   type: 'error' | 'metric' | 'event' | 'performance' | 'health',
 *   data: { ... telemetry specific data ... }
 * }
 */
router.post('/telemetry', async (req, res) => {
  try {
    const { type, data } = req.body;
    const projectId = req.headers['x-project-id'];
    const projectKey = req.headers['x-project-key'];
    const instanceId = req.headers['x-instance-id'];
    
    // Validate required fields
    if (!projectId || !projectKey || !type) {
      return res.status(400).json({
        error: 'Missing required headers/fields',
        required: ['X-Project-ID', 'X-Project-Key', 'type']
      });
    }
    
    // Verify project key (in production, check against database)
    // For now, verify it's a valid format
    if (!projectKey.startsWith('pk_')) {
      return res.status(401).json({
        error: 'Invalid project key format'
      });
    }
    
    // Create telemetry record
    const telemetry = new Telemetry({
      projectId,
      instanceId: instanceId || 'default',
      type,
      timestamp: new Date(),
      ...formatTelemetryData(type, data)
    });
    
    await telemetry.save();
    
    // Queue for processing by agents
    await queueForAgentProcessing(telemetry);
    
    res.status(202).json({
      success: true,
      message: 'Telemetry data received',
      telemetryId: telemetry._id
    });
    
  } catch (error) {
    console.error('Telemetry endpoint error:', error);
    res.status(500).json({
      error: 'Failed to process telemetry',
      message: error.message
    });
  }
});

/**
 * POST /api/telemetry/batch
 * 
 * Receive multiple telemetry records at once
 */
router.post('/telemetry/batch', async (req, res) => {
  try {
    const { telemetryList } = req.body;
    const projectId = req.headers['x-project-id'];
    const projectKey = req.headers['x-project-key'];
    
    if (!Array.isArray(telemetryList) || telemetryList.length === 0) {
      return res.status(400).json({
        error: 'telemetryList must be a non-empty array'
      });
    }
    
    // Insert all at once
    const records = telemetryList.map(item => ({
      projectId,
      instanceId: item.instanceId || 'default',
      type: item.type,
      timestamp: new Date(),
      ...formatTelemetryData(item.type, item.data)
    }));
    
    const inserted = await Telemetry.insertMany(records);
    
    // Queue for processing
    for (const telemetry of inserted) {
      await queueForAgentProcessing(telemetry);
    }
    
    res.status(202).json({
      success: true,
      message: `${inserted.length} telemetry records received`,
      count: inserted.length
    });
    
  } catch (error) {
    console.error('Batch telemetry endpoint error:', error);
    res.status(500).json({
      error: 'Failed to process batch telemetry'
    });
  }
});

/**
 * GET /api/telemetry/:projectId
 * 
 * Retrieve telemetry data for a project
 */
router.get('/telemetry/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { type, limit = 100, processed } = req.query;
    
    const query = { projectId };
    if (type) query.type = type;
    if (processed !== undefined) query.processed = processed === 'true';
    
    const telemetry = await Telemetry.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .lean();
    
    res.json({
      projectId,
      count: telemetry.length,
      data: telemetry
    });
    
  } catch (error) {
    res.status(500).json({
      error: 'Failed to retrieve telemetry'
    });
  }
});

/**
 * GET /api/telemetry/:projectId/summary
 * 
 * Get telemetry summary for a project
 */
router.get('/telemetry/:projectId/summary', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { days = 7 } = req.query;
    
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));
    
    // Get aggregated stats
    const stats = await Telemetry.aggregate([
      {
        $match: {
          projectId,
          timestamp: { $gte: since }
        }
      },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          avgSeverity: {
            $avg: {
              $cond: [
                { $eq: ['$severity', 'critical'] }, 4,
                { $cond: [
                  { $eq: ['$severity', 'error'] }, 3,
                  { $cond: [
                    { $eq: ['$severity', 'warning'] }, 2, 1
                  ]}
                ]}
              ]
            }
          }
        }
      }
    ]);
    
    // Get errors summary
    const errors = await Telemetry.find({
      projectId,
      type: 'error',
      timestamp: { $gte: since }
    })
    .select('error.message error.frequency')
    .limit(10)
    .lean();
    
    // Get health status
    const lastHealth = await Telemetry.findOne({
      projectId,
      type: 'health'
    })
    .sort({ timestamp: -1 })
    .lean();
    
    res.json({
      projectId,
      period: `Last ${days} days`,
      summary: stats,
      topErrors: errors,
      lastHealthCheck: lastHealth
    });
    
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get telemetry summary'
    });
  }
});

/**
 * Format telemetry data based on type
 */
function formatTelemetryData(type, data) {
  switch (type) {
    case 'error':
      return {
        error: {
          message: data.message,
          stack: data.stack,
          code: data.code,
          frequency: data.frequency || 1
        }
      };
      
    case 'metric':
      return {
        metrics: {
          responseTime: data.responseTime,
          memoryUsage: data.memoryUsage,
          cpuUsage: data.cpuUsage,
          errorRate: data.errorRate,
          successRate: data.successRate,
          requestCount: data.requestCount
        }
      };
      
    case 'event':
      return {
        event: {
          name: data.name,
          category: data.category,
          userAction: data.userAction || false,
          data: data.eventData
        }
      };
      
    case 'performance':
      return {
        performance: {
          operationName: data.operationName,
          duration: data.duration,
          slow: data.duration > (data.threshold || 1000),
          threshold: data.threshold || 1000
        }
      };
      
    case 'health':
      return {
        health: {
          status: data.status,
          dependencies: {
            database: data.database,
            cache: data.cache,
            externalApis: data.externalApis || [],
            uptime: data.uptime
          }
        }
      };
      
    default:
      return { metadata: data };
  }
}

/**
 * Queue telemetry for agent processing
 * 
 * Critical data (errors, health issues) → High priority
 * Regular metrics → Normal priority
 * Events → Low priority
 */
async function queueForAgentProcessing(telemetry) {
  // Priority based on type and severity
  let priority = 'normal';
  
  if (telemetry.severity === 'critical' || telemetry.type === 'error') {
    priority = 'high';
  } else if (telemetry.type === 'event') {
    priority = 'low';
  }
  
  // Queue for agents to process
  // (Implementation would use a job queue like Bull/RabbitMQ)
  console.log(`Queued telemetry ${telemetry._id} for processing (priority: ${priority})`);
  
  // For now, just mark when it's queued
  telemetry.queuedFor = 'agent-processing';
  await telemetry.save();
}

/**
 * Get unprocessed telemetry for agent pipeline
 */
async function getUnprocessedTelemetry(projectId, type, limit = 100) {
  return await Telemetry.find({
    projectId,
    processed: false,
    ...(type && { type })
  })
  .sort({ timestamp: -1 })
  .limit(limit)
  .lean();
}

/**
 * Mark telemetry as processed by agent
 */
async function markAsProcessed(telemetryId, agentName, actionTaken) {
  return await Telemetry.findByIdAndUpdate(
    telemetryId,
    {
      processed: true,
      processedAt: new Date(),
      processedBy: agentName,
      actionTaken: actionTaken
    },
    { new: true }
  );
}

module.exports = {
  router,
  Telemetry,
  getUnprocessedTelemetry,
  markAsProcessed
};
