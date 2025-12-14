/**
 * Project Management API
 * 
 * Endpoints for managing projects:
 * - Add project (GitHub only)
 * - List projects
 * - Get project details & stats
 * - Manage project configuration
 */

const express = require('express');
const { LocalProjectStorage } = require('../services/localProjectStorage');

const router = express.Router();
const storage = new LocalProjectStorage();

/**
 * POST /api/projects
 * 
 * Add a new project from GitHub
 * 
 * Body: {
 *   githubUrl: "https://github.com/owner/repo",
 *   name: "Project Name",
 *   description: "Project description"
 * }
 */
router.post('/projects', async (req, res) => {
  try {
    const { githubUrl, name, description } = req.body;
    
    // Validate GitHub URL
    if (!githubUrl || !githubUrl.includes('github.com')) {
      return res.status(400).json({
        error: 'Invalid GitHub URL',
        message: 'Only GitHub repositories are supported'
      });
    }
    
    // Extract project ID from URL
    const projectId = extractProjectId(githubUrl);
    
    // Check if already added
    const existingProjects = await storage.listProjects();
    if (existingProjects.some(p => p.projectId === projectId)) {
      return res.status(409).json({
        error: 'Project already added',
        projectId
      });
    }
    
    // Initialize project locally
    const result = await storage.initializeProject(
      projectId,
      githubUrl,
      { name, description }
    );
    
    res.status(201).json({
      success: true,
      projectId,
      message: 'Project added successfully',
      project: {
        projectId,
        name,
        githubUrl,
        sourcePath: result.sourcePath,
        status: 'initialized',
        createdAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('Error adding project:', error);
    res.status(500).json({
      error: 'Failed to add project',
      message: error.message
    });
  }
});

/**
 * GET /api/projects
 * 
 * List all projects
 */
router.get('/projects', async (req, res) => {
  try {
    const projects = await storage.listProjects();
    
    res.json({
      count: projects.length,
      projects
    });
    
  } catch (error) {
    res.status(500).json({
      error: 'Failed to list projects',
      message: error.message
    });
  }
});

/**
 * GET /api/projects/:projectId
 * 
 * Get project details
 */
router.get('/projects/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const config = await storage.getConfig(projectId);
    const stats = await storage.getProjectStats(projectId);
    const history = await storage.getHistory(projectId);
    
    res.json({
      projectId,
      config,
      stats: stats.stats,
      history
    });
    
  } catch (error) {
    res.status(404).json({
      error: 'Project not found',
      message: error.message
    });
  }
});

/**
 * GET /api/projects/:projectId/telemetry
 * 
 * Get project telemetry data
 */
router.get('/projects/:projectId/telemetry', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { limit = 100 } = req.query;
    
    const telemetry = await storage.getTelemetry(projectId, parseInt(limit));
    
    // Aggregate telemetry
    const summary = aggregateTelemetry(telemetry);
    
    res.json({
      projectId,
      count: telemetry.count || telemetry.length,
      summary,
      data: telemetry.slice(0, 10)  // Return latest 10
    });
    
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get telemetry',
      message: error.message
    });
  }
});

/**
 * POST /api/projects/:projectId/push
 * 
 * Push changes to GitHub
 * 
 * Body: {
 *   branchName: "test" (optional, defaults to "test")
 * }
 */
router.post('/projects/:projectId/push', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { branchName = 'test' } = req.body;
    
    const result = await storage.pushToGitHub(projectId, branchName);
    
    res.json({
      success: true,
      message: 'Changes pushed to GitHub',
      projectId,
      branch: branchName
    });
    
  } catch (error) {
    res.status(500).json({
      error: 'Failed to push changes',
      message: error.message
    });
  }
});

/**
 * POST /api/projects/:projectId/config
 * 
 * Update project configuration
 */
router.post('/projects/:projectId/config', async (req, res) => {
  try {
    const { projectId } = req.params;
    const updates = req.body;
    
    const config = await storage.updateConfig(projectId, updates);
    
    res.json({
      success: true,
      message: 'Project configuration updated',
      config
    });
    
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update configuration',
      message: error.message
    });
  }
});

/**
 * GET /api/projects/:projectId/source
 * 
 * Get project source information
 */
router.get('/projects/:projectId/source', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const sourcePath = storage.getSourcePath(projectId);
    const config = await storage.getConfig(projectId);
    
    res.json({
      projectId,
      sourcePath,
      githubUrl: config.githubUrl,
      message: 'Source code is stored locally and can be pushed to GitHub'
    });
    
  } catch (error) {
    res.status(404).json({
      error: 'Project not found'
    });
  }
});

/**
 * Helper: Extract project ID from GitHub URL
 * 
 * Examples:
 * - https://github.com/owner/repo → owner-repo
 * - git@github.com:owner/repo.git → owner-repo
 */
function extractProjectId(githubUrl) {
  let url = githubUrl.trim();
  
  // Handle HTTPS URLs
  if (url.startsWith('https://')) {
    url = url.replace('https://github.com/', '');
  }
  // Handle SSH URLs
  else if (url.startsWith('git@')) {
    url = url.replace('git@github.com:', '');
  }
  
  // Remove .git suffix
  url = url.replace('.git', '');
  
  // Replace / with - for valid directory name
  return url.replace('/', '-');
}

/**
 * Helper: Aggregate telemetry data
 */
function aggregateTelemetry(telemetry) {
  if (!telemetry || telemetry.length === 0) {
    return {
      totalEntries: 0,
      byType: {},
      errors: 0,
      warnings: 0,
      health: 'unknown'
    };
  }
  
  let errors = 0, warnings = 0;
  const byType = {};
  let lastHealth = 'unknown';
  
  for (const entry of telemetry) {
    // Count by type
    byType[entry.type] = (byType[entry.type] || 0) + 1;
    
    // Count severity
    if (entry.severity === 'error' || entry.severity === 'critical') errors++;
    if (entry.severity === 'warning') warnings++;
    
    // Track health
    if (entry.health?.status) lastHealth = entry.health.status;
  }
  
  return {
    totalEntries: telemetry.length,
    byType,
    errors,
    warnings,
    health: lastHealth
  };
}

module.exports = { router };
