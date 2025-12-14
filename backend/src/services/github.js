// GitHub integration service for pushing improvements back to repositories
const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');

const execAsync = promisify(exec);

/**
 * Push code improvements back to GitHub repository
 * @param {Object} project - The project document from MongoDB
 * @param {String} projectPath - Local path to the project
 * @param {Array} diffs - Array of changes made
 * @returns {Object} { success: boolean, message: string, pushUrl: string }
 */
async function pushImprovementsToGitHub(project, projectPath, diffs) {
  try {
    if (!project.pushConfig || !project.pushConfig.enabled) {
      return { success: false, message: 'GitHub push not enabled for this project' };
    }

    const { repoUrl, branch, gitHubToken, createPullRequest, prTitle } = project.pushConfig;

    if (!repoUrl || !gitHubToken) {
      return { success: false, message: 'Missing GitHub repository URL or token' };
    }

    console.info(`[GITHUB] Pushing improvements to ${repoUrl}`);

    // Configure git with GitHub token for authentication
    const authUrl = repoUrl.replace('https://', `https://${gitHubToken}@`);

    // Create a feature branch for the improvements
    const timestamp = new Date().getTime();
    const featureBranch = `ai-improvements-${timestamp}`;

    try {
      // Initialize git if not already done
      try {
        await execAsync(`git status`, { cwd: projectPath });
      } catch (e) {
        console.info(`[GITHUB] Initializing git repository`);
        await execAsync(`git init && git config user.email "ai-agent@fluxion.dev" && git config user.name "Fluxion AI"`, { cwd: projectPath });
        await execAsync(`git remote add origin ${authUrl}`, { cwd: projectPath });
      }

      // Fetch latest changes
      console.info(`[GITHUB] Fetching latest changes from ${branch}`);
      try {
        await execAsync(`git fetch origin ${branch}`, { cwd: projectPath });
        await execAsync(`git checkout ${branch}`, { cwd: projectPath });
      } catch (e) {
        // If fetch fails, try to set up the remote
        try {
          await execAsync(`git remote remove origin`, { cwd: projectPath });
        } catch (e2) { }
        await execAsync(`git remote add origin ${authUrl}`, { cwd: projectPath });
        await execAsync(`git fetch origin ${branch}`, { cwd: projectPath });
      }

      // Create feature branch
      await execAsync(`git checkout -b ${featureBranch}`, { cwd: projectPath });

      // Stage all changes
      await execAsync(`git add -A`, { cwd: projectPath });

      // Check if there are changes to commit
      const { stdout: statusOutput } = await execAsync(`git status --porcelain`, { cwd: projectPath });
      if (!statusOutput.trim()) {
        console.info(`[GITHUB] No changes to commit`);
        project.pushConfig.prBranch = featureBranch;
        return {
          success: true,
          message: 'No improvements to commit',
          pushUrl: `${repoUrl.replace('.git', '')}/tree/${featureBranch}`
        };
      }

      // Create commit with improvements
      const commitMessage = `AI improvements: ${diffs.length} changes applied\n\nChanges:\n${diffs.map((d) => `- ${d.summary}`).join('\n')}`;
      await execAsync(`git commit -m "${commitMessage.replace(/"/g, '\\"')}"`, { cwd: projectPath });

      console.info(`[GITHUB] Pushing to feature branch ${featureBranch}`);
      // Push to feature branch
      await execAsync(`git push -u origin ${featureBranch}`, { cwd: projectPath });

      // Create pull request if enabled
      let prUrl = `${repoUrl.replace('.git', '')}/tree/${featureBranch}`;
      if (createPullRequest) {
        prUrl = await createGitHubPullRequest(repoUrl, featureBranch, branch, prTitle, gitHubToken, diffs);
      }

      project.pushConfig.prBranch = featureBranch;
      return {
        success: true,
        message: `Improvements pushed to ${featureBranch}${createPullRequest ? ' with pull request' : ''}`,
        pushUrl: prUrl
      };

    } catch (e) {
      console.error(`[GITHUB] Error during push: ${e.message}`);
      return {
        success: false,
        message: `Git error: ${e.message}`
      };
    }

  } catch (e) {
    console.error(`[GITHUB] Unexpected error: ${e.message}`);
    return {
      success: false,
      message: e.message
    };
  }
}

/**
 * Create a GitHub pull request for the improvements
 */
async function createGitHubPullRequest(repoUrl, featureBranch, baseBranch, title, token, diffs) {
  try {
    // Extract owner and repo from URL
    const match = repoUrl.match(/github\.com[:/]([^/]+)\/([^/]+?)(\.git)?$/);
    if (!match) throw new Error('Invalid GitHub URL format');

    const owner = match[1];
    const repo = match[2];

    const body = `# AI-Powered Code Improvements\n\nAutomatically generated improvements from Fluxion analysis.\n\n## Changes:\n${diffs.map((d) => `- ${d.summary}`).join('\n')}\n\nReview and merge if satisfied with the improvements.`;

    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
      method: 'POST',
      headers: {
        'Authorization': `token ${token}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title,
        head: featureBranch,
        base: baseBranch,
        body
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`GitHub API error: ${error.message}`);
    }

    const pr = await response.json();
    console.info(`[GITHUB] Pull request created: ${pr.html_url}`);
    return pr.html_url;

  } catch (e) {
    console.warn(`[GITHUB] Could not create PR: ${e.message}`);
    // Return the branch URL as fallback
    return `${repoUrl.replace('.git', '')}/tree/${featureBranch}`;
  }
}

module.exports = { pushImprovementsToGitHub, createGitHubPullRequest };
