# API Reference & Integration Guide

## Base URL

```
Development:  http://localhost:3001
Staging:      https://staging-api.fluxion.io
Production:   https://api.fluxion.io
```

---

## Projects API

### Add a GitHub Project

```http
POST /api/projects
Content-Type: application/json

{
  "githubUrl": "https://github.com/owner/repo",
  "name": "Project Display Name"
}
```

**Response (201 Created)**:
```json
{
  "projectId": "owner-repo",
  "name": "Project Display Name",
  "sourcePath": "/home/user/.fluxion/projects/owner-repo/source",
  "status": "initialized",
  "createdAt": "2025-12-14T10:30:00Z"
}
```

**Error (400)**:
```json
{
  "error": "Invalid GitHub URL format",
  "details": "Expected format: https://github.com/owner/repo"
}
```

**Error (409)**:
```json
{
  "error": "Project already exists",
  "projectId": "owner-repo"
}
```

---

### List All Projects

```http
GET /api/projects
```

**Response (200 OK)**:
```json
{
  "count": 3,
  "projects": [
    {
      "projectId": "owner-repo-1",
      "name": "First Project",
      "status": "initialized",
      "githubUrl": "https://github.com/owner/repo-1",
      "lastUpdated": "2025-12-14T10:50:00Z",
      "telemetryEnabled": true
    },
    {
      "projectId": "owner-repo-2",
      "name": "Second Project",
      "status": "analyzing",
      "githubUrl": "https://github.com/owner/repo-2",
      "lastUpdated": "2025-12-14T10:30:00Z",
      "telemetryEnabled": true
    }
  ]
}
```

---

### Get Project Details

```http
GET /api/projects/{projectId}
```

**Response (200 OK)**:
```json
{
  "projectId": "owner-repo",
  "name": "My Application",
  "githubUrl": "https://github.com/owner/repo",
  "status": "initialized",
  "createdAt": "2025-12-14T10:30:00Z",
  
  "config": {
    "deploymentStatus": "pending",
    "telemetryEnabled": true,
    "telemetryEndpoint": "https://api.fluxion.io/api/telemetry",
    "autoDeployEnabled": true,
    "reviewRequired": true
  },
  
  "stats": {
    "improvementsCount": 5,
    "deploymentsCount": 2,
    "backupsCount": 7,
    "reportsCount": 12
  },
  
  "sourcePath": "/home/user/.fluxion/projects/owner-repo/source",
  "sourceSizeBytes": 2500000,
  
  "history": {
    "improvements": [
      {
        "id": "imp-1702620800",
        "timestamp": "2025-12-14T10:30:00Z",
        "agents": ["5", "6", "7", "8"],
        "description": "Fix database timeout",
        "status": "completed"
      }
    ],
    "deployments": [
      {
        "id": "deploy-1702621900",
        "timestamp": "2025-12-14T10:50:00Z",
        "improvements": ["imp-1702620800"],
        "version": "v1.2.3",
        "status": "success"
      }
    ]
  }
}
```

**Error (404)**:
```json
{
  "error": "Project not found",
  "projectId": "owner-repo"
}
```

---

### Get Project Telemetry

```http
GET /api/projects/{projectId}/telemetry?limit=100&days=7
```

**Query Parameters**:
- `limit`: Max entries to return (default: 100, max: 1000)
- `days`: Time range (default: 30)
- `type`: Filter by type (error|metric|event|performance|health)
- `severity`: Filter by severity (critical|high|medium|low)

**Response (200 OK)**:
```json
{
  "projectId": "owner-repo",
  "summary": {
    "totalEvents": 1250,
    "eventsByType": {
      "error": 45,
      "metric": 800,
      "event": 300,
      "performance": 100,
      "health": 5
    },
    "errorStats": {
      "count": 45,
      "errorRate": 3.6,
      "topErrors": [
        {
          "code": "DB_TIMEOUT",
          "message": "Database connection timeout",
          "count": 15,
          "firstSeen": "2025-12-14T08:00:00Z",
          "lastSeen": "2025-12-14T10:30:00Z"
        }
      ]
    },
    "healthStatus": "degraded",
    "performanceMetrics": {
      "p50": 145,
      "p90": 340,
      "p99": 850,
      "unit": "ms"
    }
  },
  
  "recent": [
    {
      "type": "error",
      "message": "Database connection timeout",
      "code": "DB_TIMEOUT",
      "severity": "critical",
      "timestamp": "2025-12-14T10:30:00Z",
      "count": 3,
      "affectedUsers": 45
    },
    {
      "type": "metric",
      "name": "memory_usage",
      "value": 78.5,
      "unit": "%",
      "timestamp": "2025-12-14T10:29:00Z"
    },
    {
      "type": "health",
      "service": "database",
      "status": "degraded",
      "responseTime": 2500,
      "timestamp": "2025-12-14T10:25:00Z"
    }
  ],
  
  "queryMetadata": {
    "limit": 100,
    "returned": 3,
    "timeRange": {
      "from": "2025-12-07T10:30:00Z",
      "to": "2025-12-14T10:30:00Z"
    }
  }
}
```

---

### Push Changes to GitHub

```http
POST /api/projects/{projectId}/push
Content-Type: application/json

{
  "branchName": "test",
  "commitMessage": "Fluxion AI improvements"
}
```

**Response (200 OK)**:
```json
{
  "projectId": "owner-repo",
  "branch": "test",
  "commitHash": "abc123def456",
  "commitMessage": "Fluxion AI improvements",
  "pushedAt": "2025-12-14T10:30:00Z",
  "status": "success",
  "details": {
    "filesChanged": 5,
    "insertions": 120,
    "deletions": 45
  }
}
```

**Error (400)**:
```json
{
  "error": "No local changes to push",
  "projectId": "owner-repo"
}
```

**Error (409)**:
```json
{
  "error": "Git conflict",
  "projectId": "owner-repo",
  "details": "Remote has changes. Please pull first.",
  "conflictedFiles": ["src/main.js", "package.json"]
}
```

---

### Update Project Configuration

```http
POST /api/projects/{projectId}/config
Content-Type: application/json

{
  "autoDeployEnabled": true,
  "reviewRequired": false,
  "defaultBranch": "main"
}
```

**Response (200 OK)**:
```json
{
  "projectId": "owner-repo",
  "config": {
    "autoDeployEnabled": true,
    "reviewRequired": false,
    "defaultBranch": "main",
    "updatedAt": "2025-12-14T10:30:00Z"
  }
}
```

---

### Get Source Code Info

```http
GET /api/projects/{projectId}/source
```

**Response (200 OK)**:
```json
{
  "projectId": "owner-repo",
  "githubUrl": "https://github.com/owner/repo",
  "sourcePath": "/home/user/.fluxion/projects/owner-repo/source",
  "localPath": "/home/user/.fluxion/projects/owner-repo",
  "size": {
    "source": 2500000,
    "backups": 5000000,
    "changes": 150000,
    "total": 7650000,
    "unit": "bytes"
  },
  "git": {
    "branch": "master",
    "latestCommit": "abc123def456",
    "latestTag": "v1.2.3",
    "hasUncommittedChanges": true
  }
}
```

---

## Telemetry API

### Send Single Telemetry Event

```http
POST /api/telemetry
X-Project-ID: owner-repo
X-Project-Key: pk_live_xxxxxxxxxxxxx
X-Instance-ID: prod-server-1
Content-Type: application/json

{
  "type": "error",
  "data": {
    "message": "Database connection timeout",
    "code": "DB_TIMEOUT",
    "stack": "Error: timeout\n    at Database.connect (db.js:45)",
    "frequency": 5,
    "affectedUsers": 234
  }
}
```

**Response (201 Created)**:
```json
{
  "id": "tel-1702620800000",
  "projectId": "owner-repo",
  "type": "error",
  "status": "queued_for_processing",
  "receivedAt": "2025-12-14T10:30:00.123Z"
}
```

**Required Headers**:
- `X-Project-ID`: Project identifier (owner-repo)
- `X-Project-Key`: Secret project key (pk_live_xxx)
- `X-Instance-ID`: Running instance identifier (prod-server-1)

**Error (401 Unauthorized)**:
```json
{
  "error": "Invalid project credentials",
  "reason": "X-Project-Key does not match"
}
```

**Error (400 Bad Request)**:
```json
{
  "error": "Invalid telemetry format",
  "details": "Type must be one of: error, metric, event, performance, health"
}
```

---

### Send Batch Telemetry Events

```http
POST /api/telemetry/batch
X-Project-ID: owner-repo
X-Project-Key: pk_live_xxxxxxxxxxxxx
X-Instance-ID: prod-server-1
Content-Type: application/json

{
  "events": [
    {
      "type": "error",
      "data": {
        "message": "Database timeout",
        "code": "DB_TIMEOUT"
      }
    },
    {
      "type": "metric",
      "data": {
        "name": "response_time",
        "value": 450,
        "unit": "ms"
      }
    },
    {
      "type": "health",
      "data": {
        "service": "database",
        "status": "healthy",
        "responseTime": 45
      }
    }
  ]
}
```

**Response (201 Created)**:
```json
{
  "status": "success",
  "count": 3,
  "inserted": 3,
  "failed": 0,
  "projectId": "owner-repo",
  "receivedAt": "2025-12-14T10:30:00.123Z"
}
```

**Batching Benefits**:
- Single API request for multiple events
- Reduced network overhead
- Better performance
- Easier retry logic

---

### Get Telemetry Data

```http
GET /api/telemetry/{projectId}?limit=100&type=error&days=7
```

**Query Parameters**:
- `limit`: Entries to return (default: 100, max: 1000)
- `type`: Filter (error|metric|event|performance|health)
- `severity`: Filter (critical|high|medium|low)
- `days`: Time range (default: 30)
- `processed`: Filter (true|false|all) - default: all

**Response (200 OK)**:
```json
{
  "projectId": "owner-repo",
  "count": 5,
  "data": [
    {
      "id": "tel-1702620800000",
      "type": "error",
      "timestamp": "2025-12-14T10:30:00Z",
      "severity": "critical",
      "message": "Database timeout",
      "code": "DB_TIMEOUT",
      "processed": false,
      "processedBy": null,
      "frequency": 5
    },
    {
      "id": "tel-1702621900000",
      "type": "metric",
      "timestamp": "2025-12-14T10:45:00Z",
      "name": "memory_usage",
      "value": 78.5,
      "unit": "%",
      "processed": true,
      "processedBy": "agent-5",
      "processedAt": "2025-12-14T10:46:00Z"
    }
  ]
}
```

---

### Get Telemetry Summary

```http
GET /api/telemetry/{projectId}/summary?days=7
```

**Query Parameters**:
- `days`: Analysis period (default: 30)

**Response (200 OK)**:
```json
{
  "projectId": "owner-repo",
  "period": {
    "from": "2025-12-07T10:30:00Z",
    "to": "2025-12-14T10:30:00Z",
    "days": 7
  },
  
  "summary": {
    "totalEvents": 1250,
    "processedEvents": 450,
    "unprocessedEvents": 800,
    
    "byType": {
      "error": { "count": 45, "processed": 45 },
      "metric": { "count": 800, "processed": 300 },
      "event": { "count": 300, "processed": 100 },
      "performance": { "count": 100, "processed": 5 },
      "health": { "count": 5, "processed": 0 }
    },
    
    "errorAnalysis": {
      "criticalErrors": 15,
      "highErrors": 20,
      "mediumErrors": 10,
      "topErrors": [
        {
          "code": "DB_TIMEOUT",
          "message": "Database connection timeout",
          "count": 15,
          "severity": "critical",
          "trend": "increasing"
        },
        {
          "code": "AUTH_FAILED",
          "message": "Authentication failed",
          "count": 12,
          "severity": "high",
          "trend": "stable"
        }
      ]
    },
    
    "healthStatus": "degraded",
    "healthDetails": {
      "database": "degraded",
      "cache": "healthy",
      "api": "healthy",
      "worker": "unhealthy"
    },
    
    "performanceStats": {
      "avg": 245,
      "p50": 145,
      "p90": 340,
      "p99": 850,
      "slowOperations": 12,
      "unit": "ms"
    }
  }
}
```

---

## Telemetry Data Structures

### Error Type

```json
{
  "type": "error",
  "data": {
    "message": "Database connection timeout",
    "code": "DB_TIMEOUT",
    "stack": "Error: timeout\n    at Database.connect",
    "frequency": 5,
    "affectedUsers": 234,
    "context": {
      "endpoint": "/api/users",
      "method": "GET"
    }
  }
}
```

### Metric Type

```json
{
  "type": "metric",
  "data": {
    "name": "response_time",
    "value": 450,
    "unit": "ms",
    "service": "api-gateway",
    "tags": {
      "endpoint": "/api/users",
      "method": "GET"
    }
  }
}
```

### Event Type

```json
{
  "type": "event",
  "data": {
    "name": "premium_feature_accessed",
    "userId": "user_123",
    "planType": "enterprise",
    "featureName": "advanced_analytics",
    "tags": {
      "region": "us-east-1",
      "version": "1.2.3"
    }
  }
}
```

### Performance Type

```json
{
  "type": "performance",
  "data": {
    "operation": "user_authentication",
    "duration": 234,
    "unit": "ms",
    "status": "success",
    "timestamp": "2025-12-14T10:30:00Z",
    "metadata": {
      "authProvider": "oauth",
      "userCount": 5000
    }
  }
}
```

### Health Type

```json
{
  "type": "health",
  "data": {
    "service": "database",
    "status": "degraded",
    "responseTime": 2500,
    "details": {
      "connectionsUsed": 95,
      "connectionsMax": 100,
      "queryLatencyP99": 2000,
      "errors": 5
    },
    "timestamp": "2025-12-14T10:30:00Z"
  }
}
```

---

## Authentication & Authorization

### Required Headers

All requests to telemetry endpoints require:

```http
X-Project-ID: owner-repo
X-Project-Key: pk_live_xxxxxxxxxxxxx
X-Instance-ID: prod-server-1
```

### Header Validation

| Header | Format | Example | Notes |
|--------|--------|---------|-------|
| `X-Project-ID` | owner-repo | owner-repo | From GitHub URL |
| `X-Project-Key` | pk_live_* | pk_live_abc123def | Secret key (store safely) |
| `X-Instance-ID` | String | prod-server-1 | Unique per deployment |

### Error Responses

```json
{
  "error": "Unauthorized",
  "code": "INVALID_CREDENTIALS",
  "details": "X-Project-Key does not match"
}
```

HTTP Status: 401

---

## Rate Limiting

### Limits

- **Telemetry**: 1000 requests/minute per project
- **Batch Telemetry**: 100 requests/minute per project
- **Projects API**: 100 requests/minute per user
- **Read Operations**: 500 requests/minute per project

### Headers

Response includes:

```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1702620060
```

### Exceeding Limits

```json
{
  "error": "Rate limit exceeded",
  "code": "RATE_LIMIT_EXCEEDED",
  "retryAfter": 60
}
```

HTTP Status: 429

---

## Error Codes

| Code | Status | Meaning |
|------|--------|---------|
| `INVALID_URL` | 400 | GitHub URL format incorrect |
| `PROJECT_EXISTS` | 409 | Project already added |
| `PROJECT_NOT_FOUND` | 404 | Project doesn't exist |
| `INVALID_CREDENTIALS` | 401 | X-Project-Key mismatch |
| `NO_CHANGES` | 400 | Nothing to push |
| `GIT_CONFLICT` | 409 | Merge conflict |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server error |

---

## Webhooks (Future)

### GitHub Workflow Status

When improvements are pushed to test branch, GitHub webhook triggers:

```json
POST https://your-fluxion-instance/webhooks/github

{
  "action": "completed",
  "workflow": "Fluxion Improvements",
  "projectId": "owner-repo",
  "branch": "test",
  "status": "success|failure",
  "runId": "12345",
  "timestamp": "2025-12-14T10:30:00Z"
}
```

### Agent Completion Webhook

When agents complete processing:

```json
POST https://your-application/webhooks/agent-complete

{
  "projectId": "owner-repo",
  "agent": 8,
  "status": "success|failure",
  "improvement": {
    "id": "imp-1702620800",
    "description": "Fix database timeout",
    "filesChanged": 3
  },
  "timestamp": "2025-12-14T10:30:00Z"
}
```

---

## Pagination

Endpoints that return lists support pagination:

```http
GET /api/projects?page=1&limit=20
GET /api/telemetry/{projectId}?limit=50&offset=100
```

**Response**:
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

## Timestamps

All timestamps are in ISO 8601 format with UTC timezone:

```
2025-12-14T10:30:00Z
```

---

## Example: Complete Integration

### 1. Add Project

```bash
curl -X POST https://api.fluxion.io/api/projects \
  -H "Content-Type: application/json" \
  -d '{
    "githubUrl": "https://github.com/myorg/myapp",
    "name": "My Application"
  }'
```

### 2. Get Project Credentials

```bash
curl https://api.fluxion.io/api/projects/myorg-myapp
```

### 3. Integrate SDK in Your App

```javascript
const telemetry = new TelemetryCollector({
  projectId: 'myorg-myapp',
  projectKey: 'pk_live_xxx',
  endpoint: 'https://api.fluxion.io'
});
```

### 4. Send Telemetry

```javascript
// In production
try {
  await database.connect();
} catch (error) {
  telemetry.error({
    message: error.message,
    code: 'DB_TIMEOUT',
    frequency: 1
  });
}
```

### 5. Monitor Improvements

```bash
# Check telemetry
curl -H "X-Project-ID: myorg-myapp" \
  https://api.fluxion.io/api/projects/myorg-myapp/telemetry

# View improvements applied
curl https://api.fluxion.io/api/projects/myorg-myapp
```

---

**API Version**: v1.0
**Last Updated**: 2025-12-14
**Status**: Documentation Complete, API Implementation In Progress
