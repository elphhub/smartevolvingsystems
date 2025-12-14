/**
 * Local Project Storage Service
 * 
 * Manages local storage of:
 * - Project source code (cloned from GitHub)
 * - Generated improvements and changes
 * - Project configurations and metadata
 * - Analysis reports and telemetry data
 * 
 * Directory structure:
 * ~/.fluxion/
 *   └── projects/
 *       └── {projectId}/
 *           ├── source/           (git clone)
 *           ├── changes/          (generated improvements)
 *           ├── reports/          (analysis results)
 *           ├── telemetry/        (telemetry data)
 *           ├── config.json       (project metadata)
 *           └── history.json      (improvement history)
 */

const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class LocalProjectStorage {
  constructor(basePath = null) {
    // Default: ~/.fluxion/projects/
    this.basePath = basePath || path.join(
      process.env.HOME || process.env.USERPROFILE,
      '.fluxion',
      'projects'
    );
  }

  /**
   * Initialize project storage
   */
  async initializeProject(projectId, githubUrl, projectMetadata = {}) {
    const projectPath = path.join(this.basePath, projectId);
    
    // Create project directory
    await fs.mkdir(projectPath, { recursive: true });
    
    // Clone from GitHub
    const sourcePath = path.join(projectPath, 'source');
    
    try {
      console.log(`[LocalStorage] Cloning ${githubUrl} to ${sourcePath}`);
      
      await execAsync(`git clone ${githubUrl} "${sourcePath}"`, {
        timeout: 300000  // 5 minutes
      });
      
    } catch (error) {
      throw new Error(`Failed to clone repository: ${error.message}`);
    }
    
    // Create subdirectories
    const subdirs = ['changes', 'reports', 'telemetry', 'backups'];
    for (const subdir of subdirs) {
      await fs.mkdir(path.join(projectPath, subdir), { recursive: true });
    }
    
    // Save project config
    const config = {
      projectId,
      githubUrl,
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      metadata: projectMetadata,
      sourcePath: sourcePath,
      status: 'initialized',
      deploymentStatus: 'pending'
    };
    
    await fs.writeFile(
      path.join(projectPath, 'config.json'),
      JSON.stringify(config, null, 2)
    );
    
    // Initialize history
    const history = {
      projectId,
      improvements: [],
      deployments: [],
      rollbacks: []
    };
    
    await fs.writeFile(
      path.join(projectPath, 'history.json'),
      JSON.stringify(history, null, 2)
    );
    
    console.log(`[LocalStorage] Project initialized: ${projectId}`);
    
    return {
      projectId,
      path: projectPath,
      sourcePath,
      config
    };
  }

  /**
   * Get project path
   */
  getProjectPath(projectId) {
    return path.join(this.basePath, projectId);
  }

  /**
   * Get source code path
   */
  getSourcePath(projectId) {
    return path.join(this.basePath, projectId, 'source');
  }

  /**
   * Save improvement changes
   */
  async saveChanges(projectId, changes) {
    const projectPath = this.getProjectPath(projectId);
    const sourcePath = this.getSourcePath(projectId);
    
    // Create backup of original
    const backupPath = path.join(projectPath, 'backups', `backup-${Date.now()}`);
    await execAsync(`cp -r "${sourcePath}" "${backupPath}"`, {
      timeout: 60000
    });
    
    // Apply changes
    for (const change of changes) {
      const filePath = path.join(sourcePath, change.file);
      
      // Create directory if needed
      const dirPath = path.dirname(filePath);
      await fs.mkdir(dirPath, { recursive: true });
      
      // Write the improved code
      await fs.writeFile(filePath, change.content, 'utf8');
    }
    
    // Commit changes to local git
    await execAsync(
      `cd "${sourcePath}" && git add -A && git commit -m "Improvements by Fluxion AI agents"`,
      { timeout: 30000 }
    );
    
    // Save changes metadata
    const changesData = {
      timestamp: new Date().toISOString(),
      fileCount: changes.length,
      changes: changes.map(c => ({
        file: c.file,
        type: c.type,  // 'add', 'modify', 'delete'
        size: c.content.length
      }))
    };
    
    const changesPath = path.join(projectPath, 'changes', `${Date.now()}.json`);
    await fs.writeFile(changesPath, JSON.stringify(changesData, null, 2));
    
    // Update history
    await this.addToHistory(projectId, {
      type: 'improvement',
      timestamp: new Date().toISOString(),
      fileCount: changes.length,
      status: 'completed'
    });
    
    return changesData;
  }

  /**
   * Push changes to GitHub
   */
  async pushToGitHub(projectId, branchName = 'test') {
    const sourcePath = this.getSourcePath(projectId);
    
    try {
      // Create test branch if it doesn't exist
      await execAsync(
        `cd "${sourcePath}" && git checkout -b ${branchName} 2>/dev/null || git checkout ${branchName}`,
        { timeout: 30000 }
      );
      
      // Push to GitHub
      await execAsync(
        `cd "${sourcePath}" && git push origin ${branchName}`,
        { timeout: 60000 }
      );
      
      console.log(`[LocalStorage] Pushed changes to ${branchName}`);
      
      return {
        success: true,
        branch: branchName,
        projectId
      };
      
    } catch (error) {
      throw new Error(`Failed to push to GitHub: ${error.message}`);
    }
  }

  /**
   * Save analysis report
   */
  async saveReport(projectId, reportName, reportData) {
    const reportPath = path.join(
      this.getProjectPath(projectId),
      'reports',
      `${reportName}-${Date.now()}.json`
    );
    
    await fs.writeFile(reportPath, JSON.stringify(reportData, null, 2));
    
    return reportPath;
  }

  /**
   * Save telemetry data locally
   */
  async saveTelemetry(projectId, telemetryData) {
    const telemetryPath = path.join(
      this.getProjectPath(projectId),
      'telemetry',
      `${Date.now()}.json`
    );
    
    await fs.writeFile(telemetryPath, JSON.stringify(telemetryData, null, 2));
    
    return telemetryPath;
  }

  /**
   * Get all telemetry for project
   */
  async getTelemetry(projectId, limit = 100) {
    const telemetryDir = path.join(this.getProjectPath(projectId), 'telemetry');
    
    try {
      const files = await fs.readdir(telemetryDir);
      
      // Get latest N files
      const telemetryFiles = files
        .sort((a, b) => parseInt(b) - parseInt(a))
        .slice(0, limit);
      
      const telemetryList = [];
      
      for (const file of telemetryFiles) {
        const data = await fs.readFile(
          path.join(telemetryDir, file),
          'utf8'
        );
        telemetryList.push(JSON.parse(data));
      }
      
      return telemetryList;
      
    } catch (error) {
      console.error(`Failed to read telemetry: ${error.message}`);
      return [];
    }
  }

  /**
   * Add entry to project history
   */
  async addToHistory(projectId, entry) {
    const historyPath = path.join(this.getProjectPath(projectId), 'history.json');
    
    try {
      const historyData = JSON.parse(await fs.readFile(historyPath, 'utf8'));
      
      // Determine entry type
      if (!historyData[entry.type]) {
        historyData[entry.type] = [];
      }
      
      historyData[entry.type].push(entry);
      
      // Keep only last 1000 entries per type
      for (const key in historyData) {
        if (historyData[key].length > 1000) {
          historyData[key] = historyData[key].slice(-1000);
        }
      }
      
      await fs.writeFile(historyPath, JSON.stringify(historyData, null, 2));
      
    } catch (error) {
      console.error(`Failed to update history: ${error.message}`);
    }
  }

  /**
   * Get project config
   */
  async getConfig(projectId) {
    const configPath = path.join(this.getProjectPath(projectId), 'config.json');
    
    try {
      const data = await fs.readFile(configPath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      throw new Error(`Failed to read project config: ${error.message}`);
    }
  }

  /**
   * Update project config
   */
  async updateConfig(projectId, updates) {
    const configPath = path.join(this.getProjectPath(projectId), 'config.json');
    
    const config = await this.getConfig(projectId);
    const updated = {
      ...config,
      ...updates,
      lastUpdated: new Date().toISOString()
    };
    
    await fs.writeFile(configPath, JSON.stringify(updated, null, 2));
    
    return updated;
  }

  /**
   * Get project history
   */
  async getHistory(projectId) {
    const historyPath = path.join(this.getProjectPath(projectId), 'history.json');
    
    try {
      const data = await fs.readFile(historyPath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error(`Failed to read history: ${error.message}`);
      return { improvements: [], deployments: [], rollbacks: [] };
    }
  }

  /**
   * List all projects
   */
  async listProjects() {
    try {
      const projects = await fs.readdir(this.basePath);
      const projectList = [];
      
      for (const projectId of projects) {
        try {
          const config = await this.getConfig(projectId);
          projectList.push({
            projectId,
            name: config.metadata?.name || projectId,
            status: config.status,
            lastUpdated: config.lastUpdated,
            githubUrl: config.githubUrl
          });
        } catch (error) {
          console.error(`Failed to read ${projectId}: ${error.message}`);
        }
      }
      
      return projectList;
      
    } catch (error) {
      console.error(`Failed to list projects: ${error.message}`);
      return [];
    }
  }

  /**
   * Get project stats
   */
  async getProjectStats(projectId) {
    const projectPath = this.getProjectPath(projectId);
    const config = await this.getConfig(projectId);
    const history = await this.getHistory(projectId);
    
    // Count files in different directories
    const countFiles = async (dir) => {
      try {
        const files = await fs.readdir(dir);
        return files.filter(f => !f.startsWith('.')).length;
      } catch {
        return 0;
      }
    };
    
    return {
      projectId,
      config,
      stats: {
        improvementsApplied: history.improvements?.length || 0,
        deploymentsCount: history.deployments?.length || 0,
        rollbacksCount: history.rollbacks?.length || 0,
        changesCount: await countFiles(path.join(projectPath, 'changes')),
        reportsCount: await countFiles(path.join(projectPath, 'reports')),
        telemetryEntriesCount: await countFiles(path.join(projectPath, 'telemetry')),
        backupsCount: await countFiles(path.join(projectPath, 'backups'))
      }
    };
  }

  /**
   * Clean up old backups (keep only last N)
   */
  async cleanupBackups(projectId, keepCount = 5) {
    const backupDir = path.join(this.getProjectPath(projectId), 'backups');
    
    try {
      const backups = await fs.readdir(backupDir);
      
      // Sort by timestamp (descending) and delete old ones
      const sorted = backups.sort().reverse();
      const toDelete = sorted.slice(keepCount);
      
      for (const backup of toDelete) {
        await execAsync(`rm -rf "${path.join(backupDir, backup)}"`, {
          timeout: 30000
        });
      }
      
      console.log(`[LocalStorage] Cleaned up ${toDelete.length} old backups`);
      
      return toDelete.length;
      
    } catch (error) {
      console.error(`Failed to cleanup backups: ${error.message}`);
      return 0;
    }
  }
}

module.exports = { LocalProjectStorage };
