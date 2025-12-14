# Fluxion Application Setup & Credentials Guide

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local or Atlas)
- Redis (local or cloud)
- GitHub account (for GitHub token)
- OpenAI API account (for AI features)

### Application Architecture
```
┌─────────────────────────────────────────────┐
│ Frontend (React/Vite) - Port 8080           │
├─────────────────────────────────────────────┤
│ Backend (Express.js) - Port 4000            │
├─────────────────────────────────────────────┤
│ MongoDB (Data Store)                        │
│ Redis (Cache/Queue)                         │
│ OpenAI API (AI Models)                      │
│ GitHub API (Repository Access)              │
└─────────────────────────────────────────────┘
```

---

## 📋 Credentials Checklist

### Backend (.env) - Required Credentials

#### 1. **Database - MongoDB**
```
MONGO_URI=mongodb://[username:password@]host:port/database
```

**Where to get:**
- **Local Development**: `mongodb://localhost:27017/fluxion`
  - Install MongoDB: https://www.mongodb.com/try/download/community
  - Start: `mongod` or `brew services start mongodb-community`
  
- **Production/Cloud**: MongoDB Atlas
  - Sign up: https://www.mongodb.com/cloud/atlas
  - Create cluster → Get connection string
  - Format: `mongodb+srv://username:password@cluster.mongodb.net/fluxion?retryWrites=true&w=majority`

**Status**: ✅ Pre-configured for localhost

---

#### 2. **Cache - Redis**
```
REDIS_URL=redis://[username:password@]host:port
```

**Where to get:**
- **Local Development**: `redis://localhost:6379`
  - Install Redis: https://redis.io/download
  - Start: `redis-server` or `brew services start redis`
  
- **Production/Cloud**: Redis Cloud or AWS ElastiCache
  - Sign up: https://redis.com/cloud/
  - Create database → Get connection URL
  - Format: `redis://username:password@host:port`

**Status**: ✅ Pre-configured for localhost

---

#### 3. **AI Models - OpenAI API Key**
```
AI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**What it's used for:**
- AI agents for code analysis
- Generating improvements
- Complex analysis and synthesis
- Natural language processing

**Where to get:**
1. Go to: https://platform.openai.com/account/api-keys
2. Sign in or create account
3. Click "Create new secret key"
4. Copy the key (starts with `sk-proj-`)
5. ⚠️ **NEVER share or commit this key**

**Important:**
- Requires OpenAI paid account
- Keep key secure - it's used for billing
- Set usage limits: https://platform.openai.com/account/billing/limits

**Status**: ⚠️ Needs to be set in .env (template provided)

---

#### 4. **GitHub - Personal Access Token**
```
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
or
GITHUB_TOKEN=github_pat_xxxxxxxxxxxxxxxxxxxx
```

**What it's used for:**
- Cloning GitHub repositories
- Accessing repository files
- Making commits and pushes
- GitHub API calls
- Reading repository metadata

**Where to get:**
1. Go to: https://github.com/settings/tokens
2. Click "Generate new token"
3. Choose token type (Classic or Fine-grained)
   - **Classic**: Easier setup, broader access
   - **Fine-grained**: More secure, limited to specific repos
4. Required scopes:
   - `repo` (full control of private/public repos)
   - `read:user` (read user profile)
   - `read:org` (read organization data)
5. Set expiration (90 days recommended for security)
6. Click "Generate token"
7. Copy immediately (can't see again)

**Usage:**
- Format: `ghp_xxxx` (classic) or `github_pat_xxxx` (fine-grained)
- Used for: `git clone`, GitHub API calls, pushing changes

**Status**: ⚠️ Needs to be set in .env (optional for public repos only)

---

#### 5. **GitHub - Username**
```
GITHUB_USERNAME=your_github_username
```

**What it's used for:**
- Identifying the user making API calls
- Accessing user repositories
- Rate limiting context

**Where to get:**
- Your GitHub username (visible on your profile)
- Usually your login name

**Status**: ⚠️ Needs to be set in .env (optional if using token auth)

---

#### 6. **Telemetry Endpoint** (Optional)
```
TELEMETRY_ENDPOINT=http://localhost:4000/api/telemetry/collect
```

**What it's used for:**
- Where running projects send telemetry data
- Metrics, errors, performance data
- Health checks

**Default**: `http://localhost:4000/api/telemetry/collect` (localhost)
**Production**: Set to your domain

**Status**: ✅ Pre-configured

---

### Frontend (.env) - Configuration

#### 1. **Backend API Base URL** (Optional)
```
VITE_API_BASE=http://localhost:4000
```

**What it's used for:**
- Frontend knows where to send API requests
- Leave empty for local dev (proxy handles it)
- Set to backend domain for production

**Default**: Empty (Vite proxy to localhost:4000)
**Production**: `https://your-backend-domain.com`

**Status**: ✅ Pre-configured (empty for dev)

---

## 🔧 Setup Instructions

### Step 1: Clone Repository
```bash
git clone https://github.com/your-repo/fluxion.git
cd fluxion
```

### Step 2: Setup Backend Credentials

```bash
# Copy template
cp backend/.env.example backend/.env

# Edit with your credentials
nano backend/.env  # or your editor

# Required to fill in:
# - MONGO_URI (or keep localhost if running locally)
# - REDIS_URL (or keep localhost if running locally)
# - AI_API_KEY (required - get from OpenAI)
# - GITHUB_TOKEN (required for private repos)
# - GITHUB_USERNAME (required for private repos)
```

### Step 3: Setup Frontend Configuration

```bash
# Copy template
cp frontend/.env.example frontend/.env

# Usually no edits needed for local development
# Leave VITE_API_BASE empty for Vite proxy to work
```

### Step 4: Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in separate terminal)
cd frontend
npm install
```

### Step 5: Start Services

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
# Expected output:
# Connected to MongoDB
# Connected to Redis
# Server listening on 4000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# Expected output:
# VITE v5.x.x ready in XXX ms
# Local: http://localhost:8080/
```

**Terminal 3 - Optional: Agent Worker**
```bash
cd backend
npm run worker
```

### Step 6: Verify Setup

```bash
# Check backend health
curl http://localhost:4000/api/health

# Check frontend
open http://localhost:8080
```

---

## 🔐 Security Best Practices

### ✅ DO:
- ✅ Keep `.env` files in `.gitignore` (already configured)
- ✅ Use strong, unique API keys
- ✅ Rotate keys regularly (90-180 days)
- ✅ Set API key usage limits in OpenAI dashboard
- ✅ Use fine-grained GitHub tokens when possible
- ✅ Never share keys in Slack, email, or code
- ✅ Use environment variables for all secrets

### ❌ DON'T:
- ❌ Commit `.env` files to git
- ❌ Put AI keys in frontend code
- ❌ Use API keys in URLs
- ❌ Log or print API keys
- ❌ Share keys across environments
- ❌ Use personal access tokens as shared team tokens

---

## 🚨 Troubleshooting

### MongoDB Connection Failed
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:**
- Check if MongoDB is running: `brew services list`
- Start MongoDB: `mongod` or `brew services start mongodb-community`
- Verify connection string in .env

### Redis Connection Failed
```
Error: ECONNREFUSED 127.0.0.1:6379
```
**Solution:**
- Check if Redis is running: `redis-cli ping`
- Start Redis: `redis-server` or `brew services start redis`
- Verify connection string in .env

### OpenAI API Key Invalid
```
Error: 401 Unauthorized
```
**Solution:**
- Check if key exists: https://platform.openai.com/account/api-keys
- Verify key is copied correctly (no spaces)
- Check if account has credit/billing set up
- Verify key starts with `sk-proj-`

### GitHub Token Fails
```
Error: 401 Bad credentials
```
**Solution:**
- Check token isn't expired: https://github.com/settings/tokens
- Verify token has required scopes: `repo`, `read:user`, `read:org`
- Check token is copied correctly
- Try regenerating token if needed

### Frontend Can't Reach Backend
```
Error: Failed to connect to http://localhost:4000
```
**Solution:**
- Check backend is running: http://localhost:4000/api/health
- Leave VITE_API_BASE empty in frontend .env
- Clear browser cache and hard refresh (Ctrl+Shift+R)
- Check if port 4000 is in use: `lsof -i :4000`

---

## 📊 Environment Variables Reference

### Backend (.env)
```
PORT                    = Server port (default: 4000)
MONGO_URI              = MongoDB connection string (required)
REDIS_URL              = Redis connection URL (required)
AI_API_KEY             = OpenAI API key (required)
GITHUB_TOKEN           = GitHub personal access token (required)
GITHUB_USERNAME        = GitHub username (required)
TELEMETRY_ENDPOINT     = Telemetry collection endpoint (default: localhost:4000)
NODE_ENV               = Environment: development|production (default: development)
LOG_LEVEL              = Logging level: debug|info|warn|error (optional)
MAX_WORKERS            = Concurrent agent workers (default: 4)
BATCH_INTERVAL         = Telemetry batch interval in ms (default: 180000)
PROJECT_STORAGE_PATH   = Local project storage path (default: ~/.fluxion/projects)
```

### Frontend (.env)
```
VITE_API_BASE          = Backend API base URL (leave empty for dev proxy)
VITE_ENV               = Environment: development|production (default: development)
```

---

## 📚 Service Endpoints

### Backend API
- **Health Check**: `http://localhost:4000/api/health`
- **Projects**: `http://localhost:4000/api/projects`
- **Telemetry**: `http://localhost:4000/api/telemetry/collect`
- **Agents**: `http://localhost:4000/api/agents/rules`

### Frontend
- **Main App**: `http://localhost:8080`
- **Dashboard**: `http://localhost:8080/dashboard`
- **Projects**: `http://localhost:8080/projects`

---

## 🔄 Development Workflow

### Making Changes

**Backend Changes:**
```bash
cd backend
npm run dev
# Auto-restarts on file changes (nodemon)
```

**Frontend Changes:**
```bash
cd frontend
npm run dev
# Hot module reload (HMR) - instant updates
```

### Testing
```bash
# Smoke tests
cd backend
npm run test:smoke
```

### Building for Production
```bash
# Frontend build
cd frontend
npm run build
# Output in: frontend/dist/

# Backend (no build needed for Node.js)
# Just run with: NODE_ENV=production node src/index.js
```

---

## ✅ Complete Checklist

- [ ] MongoDB running (or Atlas URI configured)
- [ ] Redis running (or cloud Redis URI configured)
- [ ] OpenAI API key obtained and set in backend/.env
- [ ] GitHub token obtained and set in backend/.env
- [ ] GitHub username set in backend/.env
- [ ] Backend dependencies installed (`npm install`)
- [ ] Frontend dependencies installed (`npm install`)
- [ ] Backend running on port 4000 (`npm run dev`)
- [ ] Frontend running on port 8080 (`npm run dev`)
- [ ] Frontend can reach backend (health check passes)
- [ ] All 5 required credentials configured
- [ ] .env files NOT committed to git
- [ ] Able to create and analyze projects

---

## 🎯 Next Steps

After setup is complete:

1. **Create Test Project**: Add a GitHub repo to test the system
2. **Monitor Telemetry**: Check telemetry data collection
3. **Run Agents**: Watch agents analyze and improve code
4. **View Results**: Check frontend for improvements

---

## 📞 Support

For issues:
1. Check troubleshooting section above
2. Review logs: `backend.log` and `frontend.log`
3. Verify all 5 required credentials are set
4. Ensure all services are running (MongoDB, Redis, Backend, Frontend)

**Generated**: 2024-12-14  
**Status**: ✅ Application Running
