/**
 * Agent Rules & Standards API Routes
 * 
 * Endpoints for viewing and managing AI agent rules and standards
 * Frontend can view which agents process telemetry, modify thresholds, enable/disable rules
 * 
 * Routes:
 * - GET  /api/agents/rules           - Get all agent rules
 * - GET  /api/agents/:agentId/rules  - Get specific agent rules
 * - POST /api/agents/:agentId/rules  - Update specific agent rules
 * - PUT  /api/agents/:agentId/rules/:ruleName - Update specific rule
 */

const express = require('express');
const router = express.Router();
const {
  getAllAgentsRules,
  getAgentRules,
  updateAgentRules,
  toggleRule,
  updateRuleThreshold,
  getTelemetryProcessingAgents
} = require('../services/agentRulesService');

/**
 * GET /api/agents/rules
 * 
 * Get all agent rules and standards
 * Returns array of all 12 agents with their rules, standards, and processesTelemetry flag
 */
router.get('/rules', async (req, res) => {
  try {
    const allRules = await getAllAgentsRules();
    
    res.json({
      success: true,
      count: allRules.length,
      agents: allRules.map(agent => ({
        agentId: agent.agentId,
        agentName: agent.agentName,
        description: agent.description,
        processesTelemetry: agent.processesTelemetry,
        rulesCount: agent.rules.length,
        standardsCount: agent.standards.length,
        updatedAt: agent.updatedAt,
        rules: agent.rules,
        standards: agent.standards
      }))
    });
  } catch (error) {
    console.error('Error fetching all agent rules:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch agent rules'
    });
  }
});

/**
 * GET /api/agents/rules/telemetry-processors
 * 
 * Get list of agents that process telemetry
 * Only Agents 5 & 6 should return true
 */
router.get('/rules/telemetry-processors', async (req, res) => {
  try {
    const telemetryAgents = await getTelemetryProcessingAgents();
    
    res.json({
      success: true,
      telemetryProcessingAgents: telemetryAgents,
      count: telemetryAgents.length
    });
  } catch (error) {
    console.error('Error fetching telemetry processing agents:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch telemetry processing agents'
    });
  }
});

/**
 * GET /api/agents/:agentId/rules
 * 
 * Get specific agent rules
 * Includes: rules, standards, processesTelemetry flag
 */
router.get('/:agentId/rules', async (req, res) => {
  try {
    const agentId = parseInt(req.params.agentId);
    
    // Validate agent ID
    if (isNaN(agentId) || agentId < 0 || agentId > 11) {
      return res.status(400).json({
        success: false,
        error: 'Invalid agent ID. Must be 0-11'
      });
    }
    
    const agentRules = await getAgentRules(agentId);
    
    res.json({
      success: true,
      agent: {
        agentId: agentRules.agentId,
        agentName: agentRules.agentName,
        description: agentRules.description,
        processesTelemetry: agentRules.processesTelemetry,
        rules: agentRules.rules,
        standards: agentRules.standards,
        createdAt: agentRules.createdAt,
        updatedAt: agentRules.updatedAt,
        lastModifiedBy: agentRules.lastModifiedBy
      }
    });
  } catch (error) {
    console.error(`Error fetching rules for agent ${req.params.agentId}:`, error);
    res.status(error.message.includes('No rules found') ? 404 : 500).json({
      success: false,
      error: error.message || 'Failed to fetch agent rules'
    });
  }
});

/**
 * POST /api/agents/:agentId/rules
 * 
 * Update agent rules and standards
 * Can modify rules array, standards array, or processesTelemetry flag
 */
router.post('/:agentId/rules', async (req, res) => {
  try {
    const agentId = parseInt(req.params.agentId);
    const updates = req.body;
    
    // Validate agent ID
    if (isNaN(agentId) || agentId < 0 || agentId > 11) {
      return res.status(400).json({
        success: false,
        error: 'Invalid agent ID. Must be 0-11'
      });
    }
    
    // Only allow certain fields to be updated
    const allowedUpdates = ['rules', 'standards', 'processesTelemetry'];
    const updateKeys = Object.keys(updates);
    const isValidOperation = updateKeys.every(key => allowedUpdates.includes(key));
    
    if (!isValidOperation) {
      return res.status(400).json({
        success: false,
        error: `Only these fields can be updated: ${allowedUpdates.join(', ')}`
      });
    }
    
    // Important: Only Agents 5 & 6 should have processesTelemetry = true
    if (updates.processesTelemetry && ![5, 6].includes(agentId)) {
      return res.status(403).json({
        success: false,
        error: 'Only Agents 5 & 6 are allowed to process telemetry'
      });
    }
    
    const updatedRules = await updateAgentRules(agentId, updates);
    
    res.json({
      success: true,
      message: `Agent ${agentId} rules updated`,
      agent: {
        agentId: updatedRules.agentId,
        agentName: updatedRules.agentName,
        processesTelemetry: updatedRules.processesTelemetry,
        rules: updatedRules.rules,
        standards: updatedRules.standards,
        updatedAt: updatedRules.updatedAt
      }
    });
  } catch (error) {
    console.error(`Error updating rules for agent ${req.params.agentId}:`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to update agent rules'
    });
  }
});

/**
 * PUT /api/agents/:agentId/rules/:ruleName/toggle
 * 
 * Enable or disable specific rule
 */
router.put('/:agentId/rules/:ruleName/toggle', async (req, res) => {
  try {
    const agentId = parseInt(req.params.agentId);
    const { ruleName } = req.params;
    const { enabled } = req.body;
    
    // Validate inputs
    if (isNaN(agentId) || agentId < 0 || agentId > 11) {
      return res.status(400).json({
        success: false,
        error: 'Invalid agent ID'
      });
    }
    
    if (typeof enabled !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'enabled must be true or false'
      });
    }
    
    const updatedRules = await toggleRule(agentId, ruleName, enabled);
    
    const updatedRule = updatedRules.rules.find(r => r.name === ruleName);
    
    res.json({
      success: true,
      message: `Rule ${ruleName} is now ${enabled ? 'enabled' : 'disabled'}`,
      agent: {
        agentId: updatedRules.agentId,
        rule: updatedRule,
        updatedAt: updatedRules.updatedAt
      }
    });
  } catch (error) {
    console.error(`Error toggling rule:`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to toggle rule'
    });
  }
});

/**
 * PUT /api/agents/:agentId/rules/:ruleName/threshold
 * 
 * Update rule thresholds
 * Body: { thresholds: { ... } }
 */
router.put('/:agentId/rules/:ruleName/threshold', async (req, res) => {
  try {
    const agentId = parseInt(req.params.agentId);
    const { ruleName } = req.params;
    const { thresholds } = req.body;
    
    // Validate inputs
    if (isNaN(agentId) || agentId < 0 || agentId > 11) {
      return res.status(400).json({
        success: false,
        error: 'Invalid agent ID'
      });
    }
    
    if (!thresholds || typeof thresholds !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'thresholds must be an object'
      });
    }
    
    const updatedRules = await updateRuleThreshold(agentId, ruleName, thresholds);
    
    const updatedRule = updatedRules.rules.find(r => r.name === ruleName);
    
    res.json({
      success: true,
      message: `Rule ${ruleName} thresholds updated`,
      agent: {
        agentId: updatedRules.agentId,
        rule: updatedRule,
        updatedAt: updatedRules.updatedAt
      }
    });
  } catch (error) {
    console.error(`Error updating rule threshold:`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to update rule threshold'
    });
  }
});

module.exports = router;
