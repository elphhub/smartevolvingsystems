# Fluxion - AI-Powered Code Analysis with Automatic GitHub Integration

Fluxion is a multi-agent AI system that analyzes your codebase and automatically pushes improvements back to GitHub.

## Quick Start

### 1. Prerequisites

- Node.js 16+
- Docker & Docker Compose
- GitHub Personal Access Token (for GitHub push feature)

### 2. Setup

```bash
# Start MongoDB and Redis
docker compose up -d

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### 3. Start Services

```bash
# Terminal 1: Start backend server
cd backend
node src/index.js

# Terminal 2: Start worker
cd backend
node src/worker.js

# Terminal 3: Start frontend dev server
cd frontend
npm run dev
```

### 4. Analyze a Project

#### Option A: Upload a ZIP file

```bash
curl -X POST http://localhost:4000/projects/upload \
  -F "file=@myproject.zip"
```

#### Option B: Clone from GitHub

```bash
curl -X POST http://localhost:4000/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "my-project",
    "sourceType": "github",
    "repoUrl": "https://github.com/username/myrepo.git"
  }'
```

### 5. Enable Automatic GitHub Push (Optional)

Generate a GitHub Personal Access Token first:
1. Go to https://github.com/settings/tokens
2. Click "Generate new token"
3. Select "repo" scope
4. Copy the token

Then enable push:

```bash
curl -X POST http://localhost:4000/projects/<PROJECT_ID>/github-push/enable \
  -H "Content-Type: application/json" \
  -d '{
    "repoUrl": "https://github.com/username/myrepo.git",
    "gitHubToken": "ghp_...",
    "createPullRequest": true
  }'
```

### 6. Run Analysis

```bash
curl -X POST http://localhost:4000/projects/<PROJECT_ID>/run-analysis
```

The pipeline will:
1. ✓ Scan project and detect languages/frameworks
2. ✓ Run static analysis
3. ✓ Check dependencies and security
4. ✓ Apply safe improvements
5. ✓ Create a GitHub PR with improvements (if enabled)
6. ✓ Generate a detailed report

### 7. Monitor Progress

```bash
# Via SSE (real-time)
curl http://localhost:4000/projects/<PROJECT_ID>/stream

# Or check status
curl http://localhost:4000/projects/<PROJECT_ID>
curl http://localhost:4000/projects/<PROJECT_ID>/github-push/status
```

## The 10-Agent Pipeline

1. **AI-0: Project Intake** - Validates and prepares the project
2. **AI-1: Scanner** - Detects languages, frameworks, and project structure
3. **AI-2: Static Analysis** - Analyzes code quality and patterns
4. **AI-3: Dependency Audit** - Checks for outdated/vulnerable dependencies
5. **AI-4: Instrumentation** - Optionally injects safe telemetry (with consent)
6. **AI-5: Feedback Collection** - Gathers runtime insights
7. **AI-6: Feedback Analysis** - Analyzes collected feedback
8. **AI-7: Improvement Planner** - Plans code improvements
9. **AI-8: Code Modifier** - Applies safe improvements to code
10. **AI-9: Reviewer** - Reviews all changes and generates final report

## What Gets Analyzed

### Languages Supported
- JavaScript / TypeScript
- Python
- Java
- Go
- Rust
- Ruby
- PHP
- C/C++

### Frameworks Detected
- **JavaScript**: React, Vue, Angular, Next.js, Express
- **Python**: Django, Flask, FastAPI, Pyramid
- **Java**: Maven (pom.xml), Gradle

### Analysis Includes
- Code quality metrics
- Security vulnerabilities
- Performance issues
- Dependency updates
- Test coverage
- Code complexity
- Best practice violations

## GitHub Integration

When enabled, Fluxion can:
- ✓ Clone your GitHub repositories
- ✓ Analyze the code
- ✓ Apply improvements
- ✓ Create a feature branch
- ✓ Push changes back
- ✓ Create a pull request for review

All changes are:
- Fully documented in commit messages
- Tracked in a feature branch (not force-pushed to main)
- Optional pull request review before merge
- Easily rollback-able

## API Reference

### Projects

```bash
# Create project
POST /projects
POST /projects/upload

# Get project
GET /projects
GET /projects/:id

# Run analysis
POST /projects/:id/run-analysis

# Get progress
GET /projects/:id/progress

# Get report
GET /projects/:id/report
POST /projects/:id/report/export

# Stream live updates
GET /projects/:id/stream
```

### GitHub Push

```bash
# Enable push
POST /projects/:id/github-push/enable

# Disable push
POST /projects/:id/github-push/disable

# Check status
GET /projects/:id/github-push/status
```

## Architecture

```
Frontend (React + Vite)
    ↓
Backend (Express.js)
    ↓
Worker (Node.js)
    ↓
Redis (Queue + Pub/Sub)
    ↓
MongoDB (Data persistence)
    ↓
GitHub API (Optional: Push changes)
```

## Environment Variables

```bash
# Backend (.env)
MONGODB_URI=mongodb://localhost:27017/fluxion
REDIS_URL=redis://localhost:6379
AI_API_KEY=sk-...  # LLM provider key
GITHUB_TOKEN=ghp_...  # (Optional) Default GitHub token
```

## Troubleshooting

### Services won't start
- Ensure Docker is running: `docker ps`
- Check MongoDB: `docker compose logs mongo`
- Check Redis: `docker compose logs redis`

### Analysis hangs
- Check worker logs: `tail -f backend/worker.log`
- Ensure Redis is connected: `redis-cli PING`
- Check MongoDB: `mongo fluxion`

### GitHub push fails
- Verify token has `repo` scope
- Check repo URL format (must be HTTPS)
- Ensure token has write access to the repository

## Security Notes

⚠️ Important:
- GitHub tokens are stored in the database (not encrypted by default)
- For production: implement token encryption at rest
- Use tokens with minimal required scopes
- Regenerate tokens periodically
- Never commit tokens to version control

## License

See [LICENSE](LICENSE) file

## Support

For issues and feature requests, visit: https://github.com/elphas-simiyu/fluxion
