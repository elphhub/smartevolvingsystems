# Telemetry SDK Setup Guide

This guide helps you integrate Fluxion telemetry collection into your running application.

## Installation

### For Node.js Projects

```bash
npm install @fluxion/telemetry-client
# or
yarn add @fluxion/telemetry-client
```

### For Browser/Frontend Projects

```html
<script src="https://cdn.fluxion.io/telemetry-client.min.js"></script>
```

## Configuration

Get your project credentials:

1. Add your GitHub project to Fluxion
   ```bash
   curl -X POST https://fluxion.api.example.com/api/projects \
     -H "Content-Type: application/json" \
     -d '{
       "githubUrl": "https://github.com/your-org/your-repo",
       "name": "My Application"
     }'
   ```

2. You'll receive:
   - `projectId`: `your-org-your-repo`
   - `projectKey`: `pk_live_xxxxxxxxxxxxx`

3. Set environment variables:
   ```bash
   export FLUXION_PROJECT_ID="your-org-your-repo"
   export FLUXION_PROJECT_KEY="pk_live_xxxxxxxxxxxxx"
   export FLUXION_ENDPOINT="https://fluxion.api.example.com"
   export INSTANCE_ID="prod-server-1"  # Unique per deployment
   ```

## Basic Setup

### Node.js

```javascript
// src/telemetry.js
const TelemetryCollector = require('@fluxion/telemetry-client');

const telemetry = new TelemetryCollector({
  projectId: process.env.FLUXION_PROJECT_ID,
  projectKey: process.env.FLUXION_PROJECT_KEY,
  endpoint: process.env.FLUXION_ENDPOINT || 'https://fluxion.api.example.com',
  instanceId: process.env.INSTANCE_ID || 'local-dev',
  
  // Optional: automatic batching
  batchSize: 50,           // Collect 50 events before sending
  flushInterval: 300000,   // Or every 5 minutes
  
  // Optional: automatic retry
  retryAttempts: 3,
  retryBackoff: 1000,      // 1 second initial backoff
  
  // Optional: local buffering (for offline resilience)
  bufferPath: '/var/log/fluxion-buffer',
  bufferMaxSize: 10000     // Keep up to 10K events locally
});

module.exports = telemetry;
```

### Browser/React

```javascript
// src/telemetry.js
import TelemetryCollector from '@fluxion/telemetry-client';

const telemetry = new TelemetryCollector({
  projectId: process.env.REACT_APP_FLUXION_PROJECT_ID,
  projectKey: process.env.REACT_APP_FLUXION_PROJECT_KEY,
  endpoint: 'https://fluxion.api.example.com',
  instanceId: `web-${navigator.userAgent.substring(0, 20)}`,
  
  batchSize: 20,
  flushInterval: 60000  // Flush every minute for web
});

export default telemetry;
```

## Usage Examples

### Logging Errors

```javascript
try {
  // Your code
  await database.connect();
} catch (error) {
  telemetry.error({
    message: error.message,
    code: 'DB_CONNECTION_ERROR',
    stack: error.stack,
    context: {
      endpoint: 'database.connect()',
      severity: 'critical'
    }
  });
}
```

### Tracking Metrics

```javascript
const startTime = Date.now();

// Do some work
await processUserRequest(user);

const duration = Date.now() - startTime;

telemetry.metric({
  name: 'user_request_duration',
  value: duration,
  unit: 'ms',
  tags: {
    userId: user.id,
    endpoint: '/api/users'
  }
});
```

### Monitoring Health

```javascript
// Check database connection
const dbHealthy = await database.healthCheck();

telemetry.health({
  service: 'database',
  status: dbHealthy ? 'healthy' : 'unhealthy',
  responseTime: 45,  // ms
  lastCheckTime: new Date()
});
```

### Performance Tracking

```javascript
telemetry.performance({
  operation: 'user_login',
  duration: 234,  // milliseconds
  timestamp: new Date(),
  status: 'success',
  metadata: {
    authProvider: 'oauth',
    location: 'us-east-1'
  }
});
```

### User Events

```javascript
// Track feature usage
telemetry.event({
  name: 'premium_feature_accessed',
  timestamp: new Date(),
  data: {
    featureName: 'advanced_analytics',
    userId: 'user_123',
    planType: 'enterprise'
  }
});
```

## Express.js Integration

```javascript
// src/middleware/telemetry.js
const telemetry = require('./telemetry');

function telemetryMiddleware(req, res, next) {
  const startTime = Date.now();

  // Capture response finish to log metrics
  res.on('finish', () => {
    const duration = Date.now() - startTime;

    telemetry.metric({
      name: 'http_request_duration',
      value: duration,
      unit: 'ms',
      tags: {
        method: req.method,
        path: req.path,
        status: res.statusCode
      }
    });

    // Log slow requests
    if (duration > 1000) {
      telemetry.performance({
        operation: `${req.method} ${req.path}`,
        duration,
        status: res.statusCode >= 400 ? 'error' : 'success',
        metadata: {
          queryParams: Object.keys(req.query).length,
          bodySize: req.get('content-length') || 0
        }
      });
    }
  });

  // Capture unhandled errors
  const originalJson = res.json;
  res.json = function(data) {
    if (res.statusCode >= 400 && data.error) {
      telemetry.error({
        message: data.error.message || 'HTTP Error',
        code: data.error.code || `HTTP_${res.statusCode}`,
        context: {
          endpoint: req.path,
          method: req.method,
          status: res.statusCode
        }
      });
    }
    return originalJson.call(this, data);
  };

  next();
}

module.exports = telemetryMiddleware;
```

Usage:
```javascript
// src/server.js
const express = require('express');
const telemetryMiddleware = require('./middleware/telemetry');

const app = express();
app.use(telemetryMiddleware);
```

## React Integration

```javascript
// src/hooks/useTelemetry.js
import { useEffect, useRef } from 'react';
import telemetry from '../telemetry';

export function useTelemetry() {
  const metricsRef = useRef({
    pageLoadTime: 0,
    interactionCount: 0,
    errorCount: 0
  });

  // Track page load time
  useEffect(() => {
    if (typeof window !== 'undefined' && window.performance) {
      const perfData = window.performance.timing;
      const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart;
      
      telemetry.metric({
        name: 'page_load_time',
        value: pageLoadTime,
        unit: 'ms'
      });
    }
  }, []);

  // Track user interactions
  const trackInteraction = (action, data) => {
    telemetry.event({
      name: action,
      data: {
        ...data,
        timestamp: new Date()
      }
    });
  };

  // Global error handler
  useEffect(() => {
    const handleError = (event) => {
      telemetry.error({
        message: event.message,
        code: 'REACT_ERROR',
        stack: event.error?.stack
      });
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  return { trackInteraction, telemetry };
}
```

Usage:
```javascript
// src/components/LoginForm.js
import { useTelemetry } from '../hooks/useTelemetry';

export function LoginForm() {
  const { trackInteraction } = useTelemetry();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      trackInteraction('login_success', { email });
    } catch (error) {
      trackInteraction('login_failed', { email, error: error.message });
    }
  };

  return <form onSubmit={handleSubmit}>...</form>;
}
```

## Advanced: Custom Health Checks

```javascript
// src/health.js
const telemetry = require('./telemetry');

async function performHealthChecks() {
  const checks = {};

  // Database
  try {
    const pingTime = await database.ping();
    checks.database = {
      status: 'healthy',
      responseTime: pingTime
    };
  } catch (error) {
    checks.database = {
      status: 'unhealthy',
      error: error.message
    };
  }

  // Redis
  try {
    await redis.ping();
    checks.redis = {
      status: 'healthy',
      responseTime: 5
    };
  } catch (error) {
    checks.redis = {
      status: 'unhealthy',
      error: error.message
    };
  }

  // External API
  try {
    const response = await fetch('https://api.example.com/health');
    checks.externalApi = {
      status: response.ok ? 'healthy' : 'degraded',
      statusCode: response.status
    };
  } catch (error) {
    checks.externalApi = {
      status: 'unhealthy',
      error: error.message
    };
  }

  // Send comprehensive health report
  telemetry.health({
    service: 'application',
    status: Object.values(checks).every(c => c.status === 'healthy') ? 'healthy' : 'degraded',
    services: checks,
    timestamp: new Date()
  });
}

// Run health checks every 5 minutes
setInterval(performHealthChecks, 300000);

module.exports = { performHealthChecks };
```

## Environment Variables

Create a `.env` file:

```bash
# Telemetry Configuration
FLUXION_PROJECT_ID=your-org-your-repo
FLUXION_PROJECT_KEY=pk_live_xxxxxxxxxxxxx
FLUXION_ENDPOINT=https://fluxion.api.example.com

# Instance/Deployment Identifier
INSTANCE_ID=prod-server-1

# Telemetry Settings (Optional)
FLUXION_BATCH_SIZE=50
FLUXION_FLUSH_INTERVAL=300000
FLUXION_RETRY_ATTEMPTS=3
```

For development:
```bash
INSTANCE_ID=local-dev
FLUXION_ENDPOINT=http://localhost:3001
```

## Data Privacy & Security

### Authentication Headers
Every telemetry request includes:
```
X-Project-ID: your-org-your-repo
X-Project-Key: pk_live_xxxxxxxxxxxxx
X-Instance-ID: prod-server-1
```

### What NOT to Send
❌ User passwords
❌ Credit card numbers
❌ API keys or secrets
❌ Personal identification (SSN, email addresses beyond context)

### Redaction Example
```javascript
// Automatically redact sensitive data
telemetry.error({
  message: 'Login failed',
  code: 'AUTH_ERROR',
  context: {
    email: 'user@example.com'.replace(/@.+/, '@***'),  // Redact domain
    ip: '192.168.1.1'  // Safe to send
  }
});
```

## Offline Support

If your application loses connectivity:

```javascript
const telemetry = new TelemetryCollector({
  // ...
  bufferPath: './telemetry-buffer',      // Local disk buffer
  bufferMaxSize: 50000,                  // Max events to buffer
  maxOfflineTime: 86400000               // 24 hours
});

// Automatically retries when connection restored
```

Buffered telemetry is sent when connection returns.

## Monitoring Dashboard

View your telemetry in Fluxion:

```bash
# Real-time telemetry
curl https://fluxion.api.example.com/api/projects/your-org-your-repo/telemetry

# Summary statistics
curl https://fluxion.api.example.com/api/projects/your-org-your-repo/telemetry/summary

# Last 24 hours
curl "https://fluxion.api.example.com/api/projects/your-org-your-repo/telemetry/summary?days=1"
```

## Best Practices

1. **Batch Events** - Let the SDK batch before sending (reduces network calls)
2. **Include Context** - Add relevant metadata for better analysis
3. **Consistent Naming** - Use snake_case for event names
4. **Sample Data** - In high-volume scenarios, sample 1-10% of non-error events
5. **Version Tracking** - Include app version in events:
   ```javascript
   telemetry.event({
     name: 'feature_used',
     data: {
       appVersion: process.env.APP_VERSION || 'unknown'
     }
   });
   ```

## Troubleshooting

### Events not appearing
- Check `FLUXION_PROJECT_ID` and `FLUXION_PROJECT_KEY` are correct
- Verify network connectivity to endpoint
- Check browser console for errors
- Look in local buffer: `./telemetry-buffer/`

### High latency
- Increase `batchSize` to reduce HTTP requests
- Increase `flushInterval` to batch more events
- Enable local buffering for offline resilience

### Data loss
- Enable `bufferPath` for offline support
- Implement retry logic with exponential backoff
- Use batch endpoint for multiple events

---

**Next**: Deploy your app with telemetry enabled, and watch Fluxion AI agents automatically improve your code based on real-world data!
