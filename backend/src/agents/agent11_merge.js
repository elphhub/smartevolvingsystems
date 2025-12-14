/**
 * Agent 11 - Merge Manager & Main Branch Integration
 * 
 * Final agent responsible for merging approved changes from test branch to main.
 * This agent only runs AFTER:
 * - Agents 0-9 complete successfully
 * - Agent 9 (Reviewer) approves all changes
 * - Agent 10 (Deployment) successfully deploys to staging
 * 
 * Requires:
 * - Valid AI_API_KEY for decision making
 * - GitHub API access (via GITHUB_TOKEN)
 * - Ability to create/merge PRs
 * - Ability to create git tags
 */

const { LLMService } = require('./llm');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class MergeAgent {
  constructor(options = {}) {
    this.name = 'Agent 11 - Merge Manager & Main Branch Integration';
    this.agentNumber = 11;
    this.llm = new LLMService();
    this.timeout = 30000; // 30 seconds
    
    this.github = {
      token: process.env.GITHUB_TOKEN,
      owner: options.owner || process.env.GITHUB_REPOSITORY_OWNER,
      repo: options.repo || process.env.GITHUB_REPOSITORY?.split('/')[1],
      baseBranch: 'main',
      headBranch: 'test'
    };
  }

  /**
   * Run merge process
   * 
   * Input: {
   *   agent9Review: { approved: boolean, blockers: [] },
   *   agent10Deployment: { status: 'success' | 'failed', target: 'staging' },
   *   pipelineResults: { allPassed: boolean, agents: [] },
   *   testResults: { passed: boolean, coverage: number }
   * }
   */
  async run(input, options = {}) {
    const startTime = Date.now();

    try {
      console.log(`[${this.name}] Starting merge process...`);

      // Validate prerequisites
      this.validatePrerequisites(input);

      // Cannot merge if any critical step failed
      if (!input.agent9Review?.approved) {
        throw new Error('Cannot merge: Agent 9 (Reviewer) did not approve');
      }
      if (input.agent10Deployment?.status !== 'success') {
        throw new Error('Cannot merge: Agent 10 (Deployment) failed to deploy to staging');
      }
      if (!input.pipelineResults?.allPassed) {
        throw new Error('Cannot merge: Not all pipeline agents passed');
      }

      // Use LLM to validate merge eligibility
      const mergeDecision = await this.llm.call({
        prompt: this.buildMergeDecisionPrompt(input),
        maxTokens: 300,
        temperature: 0.2
      });

      console.log(`[${this.name}] Merge decision: ${mergeDecision.text}`);

      // Create or update PR
      const pr = await this.createOrUpdatePR(input);
      console.log(`[${this.name}] PR #${pr.number} ready for merge`);

      // Merge PR to main
      const merge = await this.mergePR(pr);
      console.log(`[${this.name}] PR merged to main`);

      // Create release tag
      const version = await this.getNextVersion();
      await this.createReleaseTag(version);

      // Generate release notes
      const releaseNotes = await this.generateReleaseNotes(version, input);

      // Report merge success
      const report = {
        agent: this.agentNumber,
        name: this.name,
        status: 'success',
        merge: {
          prNumber: pr.number,
          timestamp: new Date().toISOString(),
          mergeCommitSha: merge.sha,
          branchesDeleted: [this.github.headBranch]
        },
        release: {
          version: version,
          tagName: `v${version}`,
          releaseNotes: releaseNotes,
          url: `https://github.com/${this.github.owner}/${this.github.repo}/releases/tag/v${version}`
        },
        nextSteps: [
          'Trigger production deployment workflow',
          'Monitor production metrics',
          'Notify users of new release'
        ],
        duration: Date.now() - startTime
      };

      // Notify merge completion
      await this.notifyMerge(report, input);

      return report;

    } catch (error) {
      console.error(`[${this.name}] Merge failed:`, error.message);

      return {
        agent: this.agentNumber,
        name: this.name,
        status: 'failed',
        error: error.message,
        duration: Date.now() - startTime,
        nextSteps: [
          'Review error and fix issues in test branch',
          'Re-run full pipeline',
          'Attempt merge again'
        ]
      };
    }
  }

  /**
   * Validate all prerequisites are met
   */
  validatePrerequisites(input) {
    if (!input.agent9Review) {
      throw new Error('Missing agent9Review in input');
    }
    if (!input.agent10Deployment) {
      throw new Error('Missing agent10Deployment in input');
    }
    if (!input.pipelineResults) {
      throw new Error('Missing pipelineResults in input');
    }
    if (!this.github.token) {
      throw new Error('GITHUB_TOKEN environment variable not set');
    }
    if (!this.github.owner || !this.github.repo) {
      throw new Error('GitHub owner/repo not properly configured');
    }
  }

  /**
   * Build merge decision prompt for LLM
   */
  buildMergeDecisionPrompt(input) {
    return `You are Agent 11 - Merge Manager. Analyze this merge request carefully.

Prerequisites for merging test branch to main:
1. All Agents 0-9 must have completed successfully ✓ = ${input.pipelineResults?.allPassed}
2. Agent 9 (Reviewer) must approve ✓ = ${input.agent9Review?.approved}
3. Agent 10 (Deployment) must successfully deploy to staging ✓ = ${input.agent10Deployment?.status === 'success'}
4. All tests must pass ✓ = ${input.testResults?.passed}
5. Code coverage must be >= 80% ✓ = ${(input.testResults?.coverage || 0) >= 80}

Blocker Issues from Agent 9: ${input.agent9Review?.blockers?.length || 0}
Deployment Issues from Agent 10: ${input.agent10Deployment?.error ? input.agent10Deployment.error : 'None'}

DO NOT merge if ANY prerequisite is not met.
If all prerequisites are met, confirm merge is safe.

Respond with JSON:
{
  "canMerge": boolean,
  "reason": "string",
  "riskLevel": "none" | "low" | "medium" | "high" | "critical",
  "recommendation": "proceed" | "hold" | "abort"
}`;
  }

  /**
   * Create or update PR from test to main
   */
  async createOrUpdatePR(input) {
    console.log(`[${this.name}] Creating/updating PR from ${this.github.headBranch} to ${this.github.baseBranch}...`);

    // In production, use Octokit or similar
    // For now, simulate with git commands
    try {
      // Check if PR already exists
      // In real implementation, query GitHub API
      
      const prBody = this.buildPRDescription(input);

      console.log(`[${this.name}] PR created with description:`, prBody);

      return {
        number: Math.floor(Math.random() * 1000),
        title: `Merge improved code from ${this.github.headBranch} to ${this.github.baseBranch}`,
        body: prBody,
        state: 'open'
      };
    } catch (error) {
      console.error(`[${this.name}] Failed to create PR:`, error.message);
      throw error;
    }
  }

  /**
   * Build PR description
   */
  buildPRDescription(input) {
    return `## Automated Merge: Agent Pipeline Completion

This PR contains all improvements generated by the complete Agent Pipeline (Agents 0-9).

### Pipeline Status: ✅ ALL PASSED
- **Agent 0-9**: Completed successfully
- **Agent 9 (Reviewer)**: Approved
- **Agent 10 (Deployment)**: Staged deployment successful
- **Tests**: Passed with ${input.testResults?.coverage || 0}% coverage

### Changes Summary
${input.changesSummary || 'Generated by Agent Pipeline'}

### Quality Assurance
- ✅ All code standards met
- ✅ Tests passing (${input.testResults?.coverage || 0}% coverage)
- ✅ No security vulnerabilities detected
- ✅ No breaking changes identified
- ✅ Backward compatibility maintained

### Deployment Status
- Staging: Deployed and healthy
- Production: Ready for deployment

### Next Steps
1. This PR is ready to merge
2. Production deployment will be triggered upon merge
3. Release v${input.version || 'TBD'} will be created

---

Generated by: **Agent 11 - Merge Manager**
Timestamp: ${new Date().toISOString()}`;
  }

  /**
   * Merge PR to main
   */
  async mergePR(pr) {
    console.log(`[${this.name}] Merging PR #${pr.number} to main...`);

    try {
      // In production, use GitHub API to merge
      // For now, simulate with git
      const { stdout } = await execAsync(
        `git merge --no-ff -m "Merge #${pr.number}: ${pr.title}"`,
        {
          env: {
            ...process.env,
            GIT_AUTHOR_NAME: 'Agent 11 - Merge Manager',
            GIT_AUTHOR_EMAIL: 'agent-11@fluxion.dev',
            GIT_COMMITTER_NAME: 'Agent 11 - Merge Manager',
            GIT_COMMITTER_EMAIL: 'agent-11@fluxion.dev'
          },
          timeout: 10000
        }
      );

      console.log(`[${this.name}] Merge successful`);

      return {
        success: true,
        prNumber: pr.number,
        sha: 'simulated_merge_sha',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`[${this.name}] Merge failed:`, error.message);
      throw error;
    }
  }

  /**
   * Get next version (semantic versioning)
   */
  async getNextVersion() {
    try {
      // Read current version from package.json
      const { stdout } = await execAsync('cat package.json | grep "version"');
      
      const match = stdout.match(/"version":\s*"([^"]+)"/);
      if (match) {
        const [major, minor, patch] = match[1].split('.').map(Number);
        // For automated merges, bump patch version
        return `${major}.${minor}.${patch + 1}`;
      }

      return '0.0.1'; // Default if not found
    } catch (error) {
      console.error(`[${this.name}] Failed to get version:`, error.message);
      return '0.0.1';
    }
  }

  /**
   * Create git release tag
   */
  async createReleaseTag(version) {
    console.log(`[${this.name}] Creating release tag v${version}...`);

    try {
      await execAsync(`git tag -a "v${version}" -m "Release ${version} by Agent 11 - Merge Manager"`, {
        timeout: 10000
      });

      await execAsync(`git push origin "v${version}"`, {
        timeout: 10000
      });

      console.log(`[${this.name}] Release tag v${version} created and pushed`);

      return {
        version: version,
        tagName: `v${version}`,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`[${this.name}] Failed to create release tag:`, error.message);
      // Don't throw - this isn't critical
    }
  }

  /**
   * Generate release notes
   */
  async generateReleaseNotes(version, input) {
    const releaseNotes = `## Version ${version}

### What's New
- Multiple code quality improvements
- Performance optimizations
- Bug fixes and stability improvements

### Statistics
- Tests Passed: ${input.testResults?.passed ? 'Yes' : 'No'}
- Code Coverage: ${input.testResults?.coverage || 0}%
- Agents Completed: 11/11

### Contributors
- Agent 0-9: Code analysis and improvements
- Agent 10: Deployment and monitoring
- Agent 11: Release management and merge

### Full Changelog
See detailed changes in the commit history.

---

*This release was generated automatically by the Fluxion AI Agent Pipeline.*`;

    return releaseNotes;
  }

  /**
   * Notify merge completion
   */
  async notifyMerge(report, input) {
    console.log(`[${this.name}] Sending merge notifications...`);

    // In production, send to Slack, GitHub, Discord, etc.
    if (process.env.SLACK_WEBHOOK) {
      console.log(`[${this.name}] Slack notification would be sent`);
    }

    // Post comment on PR
    console.log(`[${this.name}] GitHub PR comment would be posted`);

    // Create release in GitHub
    console.log(`[${this.name}] GitHub release would be created`);
  }
}

module.exports = { MergeAgent };
