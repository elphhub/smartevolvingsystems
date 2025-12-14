# GitHub Push Feature

The Fluxion analysis pipeline can automatically push code improvements back to GitHub repositories after analysis and modification are complete.

## How It Works

1. **Enable GitHub Push**: Configure a project to push improvements back to its GitHub repository
2. **Analysis & Modifications**: The pipeline analyzes code and applies safe improvements
3. **Commit & Push**: Changes are automatically committed and pushed to a feature branch
4. **Pull Request** (Optional): A pull request is created for manual review before merging

## Setup

### 1. Create a GitHub Personal Access Token

1. Go to GitHub Settings → Developer Settings → Personal Access Tokens
2. Create a new token with `repo` scope
3. Copy the token (you'll need it shortly)

### 2. Enable GitHub Push for a Project

Once a project is created, enable GitHub push with:

```bash
curl -X POST http://localhost:4000/projects/<PROJECT_ID>/github-push/enable \
  -H "Content-Type: application/json" \
  -d '{
    "repoUrl": "https://github.com/username/repo.git",
    "gitHubToken": "ghp_xxxxxxxxxxxx",
    "branch": "main",
    "createPullRequest": true,
    "prTitle": "AI Code Improvements"
  }'
```

**Parameters:**
- `repoUrl`: Full GitHub repository URL (must be HTTPS format)
- `gitHubToken`: Your GitHub Personal Access Token
- `branch`: Target branch (default: "main")
- `createPullRequest`: Whether to create a PR instead of direct push (default: true)
- `prTitle`: Title for the pull request (default: "AI-Powered Code Improvements")

### 3. Run Analysis

Run the analysis as normal:

```bash
curl -X POST http://localhost:4000/projects/<PROJECT_ID>/run-analysis
```

### 4. Check Push Status

After analysis completes:

```bash
curl http://localhost:4000/projects/<PROJECT_ID>/github-push/status
```

Response:
```json
{
  "pushConfig": {
    "enabled": true,
    "repoUrl": "https://github.com/username/repo.git",
    "branch": "main",
    "createPullRequest": true,
    "prBranch": "ai-improvements-1702546800000"
  },
  "pushResult": {
    "status": "success",
    "message": "Improvements pushed to ai-improvements-1702546800000 with pull request",
    "pushUrl": "https://github.com/username/repo/pull/1",
    "timestamp": "2023-12-14T..."
  }
}
```

## Disable GitHub Push

To disable GitHub push for a project:

```bash
curl -X POST http://localhost:4000/projects/<PROJECT_ID>/github-push/disable
```

## Security Considerations

⚠️ **Important**: 
- GitHub tokens should be stored securely (consider encrypting in the database)
- Tokens are sensitive - never expose them in logs or API responses
- Use tokens with minimal required scopes (`repo` scope only)
- Regenerate tokens periodically
- Consider using GitHub Actions or webhooks for production deployments

## What Gets Pushed

1. **Improvements Documentation**: A new `README_IMPROVEMENTS.md` file listing all applied improvements
2. **Code Modifications**: Any safe code changes applied by the analysis pipeline
3. **Commit Message**: Includes the list of improvements in the commit message

## Pull Request Workflow

When `createPullRequest: true`:

1. A feature branch `ai-improvements-<timestamp>` is created
2. All changes are committed to the feature branch
3. A pull request is opened against the target branch
4. PR includes:
   - Title: Your configured title
   - Body: Details of all improvements applied
   - Link to the analysis report

This allows for manual review before merging improvements into the main codebase.

## Example Workflow

```bash
# 1. Create a project from GitHub
curl -X POST http://localhost:4000/projects \
  -H "Content-Type: application/json" \
  -d '{"name": "my-project", "sourceType": "github", "repoUrl": "https://github.com/user/myrepo.git"}'
# Returns: { "_id": "PROJECT_ID", ... }

# 2. Enable GitHub push
curl -X POST http://localhost:4000/projects/PROJECT_ID/github-push/enable \
  -H "Content-Type: application/json" \
  -d '{
    "repoUrl": "https://github.com/user/myrepo.git",
    "gitHubToken": "ghp_xxxx",
    "createPullRequest": true
  }'

# 3. Run analysis (which will apply improvements and push)
curl -X POST http://localhost:4000/projects/PROJECT_ID/run-analysis

# 4. Monitor push status via SSE
curl http://localhost:4000/projects/PROJECT_ID/stream

# 5. Check final result
curl http://localhost:4000/projects/PROJECT_ID/github-push/status
```

## FAQ

**Q: What if the analysis finds no improvements?**  
A: No commit or push will be made. The push status will show "No improvements to commit".

**Q: Can I push directly to the main branch instead of creating a PR?**  
A: Yes, set `createPullRequest: false`. This is not recommended for production.

**Q: What if push fails?**  
A: The `pushResult` will show `status: "failed"` with an error message. The analysis itself completes successfully.

**Q: Can I use SSH instead of HTTPS?**  
A: Currently, only HTTPS with token authentication is supported.

**Q: How are tokens stored?**  
A: Tokens are currently stored in plaintext in the database. For production, implement encryption at rest.
