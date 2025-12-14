#!/usr/bin/env node
/**
 * Example: Enable GitHub push and run analysis
 * This demonstrates how to use the GitHub push feature
 */

const BASE_URL = 'http://localhost:4000';

async function example() {
  console.log('Fluxion GitHub Push Example');
  console.log('============================\n');

  // For this example, we'll use a test repository
  const testRepo = 'https://github.com/elphas-simiyu/fluxion.git';
  const gitHubToken = process.env.GITHUB_TOKEN || 'ghp_xxxxxxxxxxxx'; // User provides this

  if (gitHubToken === 'ghp_xxxxxxxxxxxx') {
    console.log('⚠️  Warning: Set GITHUB_TOKEN environment variable with a valid GitHub Personal Access Token\n');
    console.log('To generate a token:');
    console.log('1. Go to https://github.com/settings/tokens');
    console.log('2. Click "Generate new token (classic)"');
    console.log('3. Select "repo" scope');
    console.log('4. Copy the token and set: export GITHUB_TOKEN=ghp_...\n');
    return;
  }

  try {
    // Step 1: Create a project from GitHub
    console.log('Step 1: Creating project from GitHub...');
    const projectRes = await fetch(`${BASE_URL}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'fluxion-test',
        sourceType: 'github',
        repoUrl: testRepo
      })
    });

    const project = await projectRes.json();
    const projectId = project._id;
    console.log(`✓ Project created: ${projectId}\n`);

    // Step 2: Enable GitHub push
    console.log('Step 2: Enabling GitHub push...');
    const enableRes = await fetch(`${BASE_URL}/projects/${projectId}/github-push/enable`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repoUrl: testRepo,
        gitHubToken,
        branch: 'main',
        createPullRequest: true,
        prTitle: 'AI Code Improvements from Fluxion'
      })
    });

    const enableResult = await enableRes.json();
    console.log(`✓ GitHub push enabled\n`);
    console.log('Push Config:');
    console.log(JSON.stringify(enableResult.pushConfig, null, 2));
    console.log('');

    // Step 3: Run analysis
    console.log('Step 3: Running analysis...');
    const analysisRes = await fetch(`${BASE_URL}/projects/${projectId}/run-analysis`, {
      method: 'POST'
    });
    console.log(`✓ Analysis queued\n`);

    // Step 4: Monitor with SSE (optional)
    console.log('Step 4: Monitoring analysis progress...');
    console.log(`(You can monitor via: curl http://localhost:4000/projects/${projectId}/stream)\n`);

    // Wait a moment then check status
    await new Promise(r => setTimeout(r, 5000));

    const statusRes = await fetch(`${BASE_URL}/projects/${projectId}/github-push/status`);
    const status = await statusRes.json();

    console.log('Current Push Status:');
    console.log(JSON.stringify(status, null, 2));
    console.log('');

    // Final instructions
    console.log('✨ Example complete!');
    console.log('\nNext steps:');
    console.log('1. Wait for analysis to complete');
    console.log(`2. Check push status again: curl ${BASE_URL}/projects/${projectId}/github-push/status`);
    console.log('3. Review the pull request on GitHub');
    console.log('4. Merge if satisfied with the improvements\n');

  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

example();
