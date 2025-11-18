# Integration Recipes

## Overview

This document provides practical recipes for integrating the Community Civilization OS Hub with other systems in the ecosystem.

## Table of Contents

1. [Authentication Integration](#authentication-integration)
2. [Notification Systems](#notification-systems)
3. [Analytics & Metrics](#analytics--metrics)
4. [External Modules](#external-modules)
5. [Data Sync Patterns](#data-sync-patterns)
6. [Webhook Consumers](#webhook-consumers)

---

## Authentication Integration

### Recipe: Integrate with Universal Auth IDP

**Scenario**: Use a centralized authentication provider

**Architecture**:
```
User → Auth IDP → JWT Token → Hub API
                                  ↓
                        Verify Token → Allow Access
```

**Implementation**:

1. **Create Auth Adapter**:
```typescript
// src/lib/adapters/auth/jwt-adapter.ts
import { IAuthAdapter, AuthUser } from '@/lib/adapters/types'
import jwt from 'jsonwebtoken'

export class JWTAuthAdapter implements IAuthAdapter {
  async verifyToken(token: string): Promise<AuthUser | null> {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!)
      return {
        id: decoded.sub as string,
        email: decoded.email as string,
        name: decoded.name as string,
      }
    } catch (error) {
      return null
    }
  }

  // ... other methods
}
```

2. **Register Adapter**:
```typescript
// src/lib/adapters/init.ts
import { adapterRegistry } from '@/lib/adapters'
import { JWTAuthAdapter } from './auth/jwt-adapter'

adapterRegistry.register('auth', new JWTAuthAdapter())
```

3. **Use in Middleware**:
```typescript
// src/middleware.ts
import { NextResponse } from 'next/server'
import { getAuthAdapter } from '@/lib/adapters'

export async function middleware(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '')

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const adapter = getAuthAdapter()
  const user = await adapter.verifyToken(token)

  if (!user) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }

  // Add user to request
  request.user = user
  return NextResponse.next()
}
```

---

## Notification Systems

### Recipe: Send Notifications on Member Events

**Scenario**: Notify admins when members join

**Pattern**: Event-driven notification

**Implementation**:

1. **Listen to Member Events**:
```typescript
// src/lib/listeners/notification-listener.ts
import { eventEmitter, EventTypes } from '@/lib/events'
import { getNotificationAdapter } from '@/lib/adapters'

eventEmitter.on(EventTypes.MEMBER_JOINED, async (event) => {
  const adapter = getNotificationAdapter()

  if (!adapter) return

  // Find community admins
  const admins = await prisma.communityMember.findMany({
    where: {
      communityId: event.payload.communityId,
      role: { in: ['owner', 'admin'] },
    },
  })

  // Send notifications
  await adapter.sendBulk(
    admins.map(admin => ({
      to: admin.email,
      subject: 'New Member Joined',
      body: `${event.payload.email} has joined the community`,
      template: 'member-joined',
      data: event.payload,
    }))
  )
})
```

2. **Initialize Listeners**:
```typescript
// src/lib/listeners/index.ts
import './notification-listener'
// Import other listeners
```

3. **Register Notification Adapter**:
```typescript
import { SendGridAdapter } from './notification/sendgrid-adapter'

adapterRegistry.register('notification', new SendGridAdapter({
  apiKey: process.env.SENDGRID_API_KEY!,
}))
```

---

## Analytics & Metrics

### Recipe: Export Metrics to Prometheus

**Scenario**: Monitor hub health with Prometheus

**Implementation**:

1. **Create Metrics Endpoint**:
```typescript
// src/app/api/metrics/route.ts
import { NextResponse } from 'next/server'
import { metrics } from '@/lib/metrics'

export async function GET() {
  const prometheusFormat = metrics.exportPrometheus()

  return new NextResponse(prometheusFormat, {
    headers: {
      'Content-Type': 'text/plain; version=0.0.4',
    },
  })
}
```

2. **Configure Prometheus**:
```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'civilization-hub'
    static_configs:
      - targets: ['hub.example.com:3000']
    metrics_path: '/api/metrics'
    scrape_interval: 30s
```

3. **Add Custom Metrics**:
```typescript
// Anywhere in your code
import { incrementCounter, setGauge } from '@/lib/metrics'

// Track API calls
incrementCounter('api_requests_total', {
  endpoint: '/api/communities',
  method: 'GET',
  status: '200',
})

// Track active communities
setGauge('active_communities_total', activeCount)
```

---

## External Modules

### Recipe: Integrate Gamification Module

**Scenario**: Enable gamification for a community

**Module Contract**:
```typescript
// Expected by hub
interface GamificationModule {
  GET /health
  GET /communities/{id}/metrics
  POST /communities/{id}/enable
  POST /communities/{id}/disable
}
```

**Implementation**:

1. **Create Module Client**:
```typescript
// src/lib/modules/gamification-http-client.ts
import { BaseModuleClient } from './base-client'
import { GamificationMetrics } from './types'

export class GamificationHTTPClient extends BaseModuleClient {
  async getHealth(communityId: string): Promise<GamificationMetrics> {
    const response = await fetch(
      `${this.baseUrl}/communities/${communityId}/metrics`,
      { timeout: this.timeout }
    )

    if (!response.ok) {
      throw new ExternalServiceError('gamification-module')
    }

    return response.json()
  }

  async enableForCommunity(communityId: string, config: any) {
    await fetch(`${this.baseUrl}/communities/${communityId}/enable`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    })
  }
}
```

2. **Register Client**:
```typescript
moduleClients.set(
  'gamification-loyalty-engine',
  new GamificationHTTPClient(process.env.GAMIFICATION_URL!)
)
```

3. **Handle Enable Event**:
```typescript
eventEmitter.on(EventTypes.MODULE_TOGGLED, async (event) => {
  if (event.payload.status === 'enabled') {
    const client = getModuleClient(event.payload.moduleKey)
    await client.enableForCommunity(
      event.payload.communityId,
      event.payload.config
    )
  }
})
```

---

## Data Sync Patterns

### Recipe: Sync Members to External CRM

**Scenario**: Keep Salesforce CRM in sync with hub members

**Pattern**: Event-driven sync with idempotency

**Implementation**:

1. **Create CRM Adapter**:
```typescript
// src/lib/adapters/crm/salesforce-adapter.ts
export class SalesforceCRMAdapter {
  async syncMember(member: CommunityMember) {
    // Check if exists
    const existing = await this.findContact(member.email)

    if (existing) {
      // Update
      await this.updateContact(existing.id, {
        name: member.name,
        role: member.role,
        lastSync: new Date(),
      })
    } else {
      // Create
      await this.createContact({
        email: member.email,
        name: member.name,
        role: member.role,
        communityId: member.communityId,
      })
    }
  }
}
```

2. **Listen to Member Events**:
```typescript
const crmAdapter = new SalesforceCRMAdapter()

eventEmitter.on(EventTypes.MEMBER_JOINED, async (event) => {
  const member = await memberService.getMember(event.payload.memberId)
  await crmAdapter.syncMember(member)
})

eventEmitter.on(EventTypes.MEMBER_ROLE_CHANGED, async (event) => {
  const member = await memberService.getMember(event.payload.memberId)
  await crmAdapter.syncMember(member)
})
```

3. **Handle Sync Failures**:
```typescript
// Add to queue for retry
if (!syncSuccessful) {
  await queueAdapter.enqueue({
    type: 'crm-sync',
    payload: { memberId: member.id },
    delay: 60000, // Retry in 1 minute
    maxAttempts: 3,
  })
}
```

---

## Webhook Consumers

### Recipe: Consume Hub Webhooks in External Service

**Scenario**: External analytics service receives hub events

**Implementation**:

1. **Register Webhook in Hub**:
```bash
curl -X POST http://hub.example.com/api/communities/inner-circle/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Analytics Pipeline",
    "url": "https://analytics.example.com/webhooks/hub",
    "events": ["member.joined", "module.toggled"],
    "secret": "webhook-secret-xyz"
  }'
```

2. **Implement Webhook Endpoint**:
```typescript
// External service: analytics.example.com
app.post('/webhooks/hub', async (req, res) => {
  // Verify signature
  const signature = req.headers['x-webhook-signature']
  const isValid = verifyHMACSignature(
    req.body,
    signature,
    process.env.WEBHOOK_SECRET
  )

  if (!isValid) {
    return res.status(401).json({ error: 'Invalid signature' })
  }

  // Process event
  const { eventType, payload } = req.body

  switch (eventType) {
    case 'member.joined':
      await analytics.trackEvent('community_member_joined', {
        communityId: payload.communityId,
        memberId: payload.memberId,
        timestamp: new Date(),
      })
      break

    case 'module.toggled':
      await analytics.trackEvent('community_module_toggled', {
        communityId: payload.communityId,
        moduleKey: payload.moduleKey,
        status: payload.status,
      })
      break
  }

  res.json({ received: true })
})
```

3. **Verify HMAC Signature**:
```typescript
import crypto from 'crypto'

function verifyHMACSignature(
  payload: any,
  signature: string,
  secret: string
): boolean {
  const hmac = crypto.createHmac('sha256', secret)
  hmac.update(JSON.stringify(payload))
  const expected = `sha256=${hmac.digest('hex')}`

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  )
}
```

---

## Advanced Patterns

### Pattern: Circuit Breaker for External Modules

**Problem**: External module failures cascade to hub

**Solution**: Implement circuit breaker pattern

```typescript
class CircuitBreaker {
  private state: 'closed' | 'open' | 'half-open' = 'closed'
  private failures = 0
  private threshold = 5
  private timeout = 60000 // 1 minute

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      throw new Error('Circuit breaker is open')
    }

    try {
      const result = await fn()
      this.onSuccess()
      return result
    } catch (error) {
      this.onFailure()
      throw error
    }
  }

  private onSuccess() {
    this.failures = 0
    if (this.state === 'half-open') {
      this.state = 'closed'
    }
  }

  private onFailure() {
    this.failures++
    if (this.failures >= this.threshold) {
      this.state = 'open'
      setTimeout(() => {
        this.state = 'half-open'
        this.failures = 0
      }, this.timeout)
    }
  }
}
```

### Pattern: Eventual Consistency with Saga

**Problem**: Multi-step operations across services

**Solution**: Saga pattern with compensation

```typescript
class MemberOnboardingSaga {
  async execute(member: CreateMemberInput) {
    const steps: SagaStep[] = []

    try {
      // Step 1: Create member in hub
      const hubMember = await memberService.addMember(member)
      steps.push({
        compensate: () => memberService.removeMember(hubMember.id),
      })

      // Step 2: Create profile in soul registry
      const profile = await soulProfileService.createProfile(hubMember)
      steps.push({
        compensate: () => soulProfileService.deleteProfile(profile.id),
      })

      // Step 3: Send welcome notification
      await notificationService.sendWelcome(hubMember)

      return { success: true, member: hubMember }
    } catch (error) {
      // Compensate in reverse order
      for (const step of steps.reverse()) {
        await step.compensate()
      }
      throw error
    }
  }
}
```

## Best Practices

1. **Idempotency**: Make all external calls idempotent
2. **Retries**: Use exponential backoff for failures
3. **Timeouts**: Set reasonable timeouts for external calls
4. **Circuit Breakers**: Protect against cascading failures
5. **Event Ordering**: Don't assume event order
6. **Webhook Signatures**: Always verify webhook authenticity
7. **Error Handling**: Log all integration failures
8. **Monitoring**: Track integration health metrics

## Conclusion

These integration recipes provide reusable patterns for connecting the hub with external systems. The key principles are:

- **Loose Coupling**: Use events and adapters
- **Resilience**: Handle failures gracefully
- **Observability**: Log and monitor all integrations
- **Security**: Verify all external communication
- **Flexibility**: Make integration points pluggable

Refer to the [Architecture](./ARCHITECTURE.md) documentation for more details on the adapter pattern and event system.
