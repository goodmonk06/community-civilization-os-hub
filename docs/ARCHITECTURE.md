# Architecture Deep-Dive

## Overview

The Community Civilization OS Hub is built as a **modular, event-driven orchestration platform** following clean architecture principles. It serves as the central nervous system for a distributed ecosystem of community management modules.

## Design Principles

1. **Registry Pattern**: External modules are registered, not hard-coded
2. **Event-Driven**: Loose coupling via domain events
3. **Adapter-Based**: Pluggable integrations for external services
4. **Multi-Tenant**: Communities are first-class isolated tenants
5. **API-First**: All functionality exposed via REST APIs
6. **Observable**: Built-in logging, metrics, and event tracking

## Architectural Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                       │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Dashboard   │  │  REST API    │  │     CLI      │     │
│  │  (Next.js)   │  │  (Handlers)  │  │   (Scripts)  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                           │
┌─────────────────────────────────────────────────────────────┐
│                     SERVICE LAYER                           │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Member     │  │    Event     │  │   Webhook    │     │
│  │   Service    │  │   Service    │  │   Service    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                             │
│  Business logic, validation, orchestration                 │
└─────────────────────────────────────────────────────────────┘
                           │
┌─────────────────────────────────────────────────────────────┐
│                   INFRASTRUCTURE LAYER                      │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Prisma     │  │    Events    │  │   Adapters   │     │
│  │     ORM      │  │   Emitter    │  │   Registry   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │   Logger     │  │   Metrics    │                        │
│  └──────────────┘  └──────────────┘                        │
└─────────────────────────────────────────────────────────────┘
                           │
┌─────────────────────────────────────────────────────────────┐
│                       DATA LAYER                            │
│                                                             │
│         PostgreSQL Database (via Prisma)                    │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Module Registry System

**Purpose**: Catalog and manage external capability modules

**Components**:
- `ModuleDefinition`: Metadata about available modules
- `CommunityModule`: Per-community module configuration
- `Module Clients`: Stub adapters for module communication

**Data Flow**:
```
1. Module registered in registry (manual or API)
2. Community admin enables module via dashboard
3. CommunityModule record created with config
4. Hub can now communicate with module via client
5. Health checks periodically verify module status
```

### 2. Event System

**Purpose**: Decouple components via domain events

**Architecture**:
```
Event Producer → EventEmitter → Event Handlers
     ↓                              ↓
  Services                    (Log, Notify, Webhook)
```

**Event Flow**:
1. Service performs action (e.g., member added)
2. Service emits domain event
3. EventEmitter broadcasts to all subscribers
4. Handlers execute (logging, webhooks, metrics)
5. System remains loosely coupled

**Key Events**:
- `community.created`, `community.updated`
- `module.toggled`, `module.health.changed`
- `member.joined`, `member.role.changed`
- `webhook.delivered`

### 3. Adapter System

**Purpose**: Abstract external integrations

**Interfaces**:
- `INotificationAdapter`: Email, SMS, push notifications
- `IMetricsAdapter`: Metrics collection (Prometheus, Datadog)
- `IStorageAdapter`: File/object storage (S3, local)
- `ICacheAdapter`: Caching layer (Redis, in-memory)
- `IAuthAdapter`: Authentication (JWT, OAuth)
- `IQueueAdapter`: Job queue (Redis, SQS)

**Pattern**:
```typescript
// Define interface
interface INotificationAdapter {
  send(message: NotificationMessage): Promise<Result>
}

// Implement for specific provider
class SendGridAdapter implements INotificationAdapter {
  async send(message) {
    // SendGrid-specific implementation
  }
}

// Register adapter
adapterRegistry.register('notification', new SendGridAdapter())

// Use adapter
const adapter = getNotificationAdapter()
await adapter.send(message)
```

### 4. Webhook Engine

**Purpose**: Reliable event delivery to external systems

**Architecture**:
```
Event → Webhook Service → HTTP POST → External System
                ↓
        WebhookDelivery (logged)
```

**Features**:
- Event filtering per webhook
- HMAC signature generation
- Retry logic with backoff
- Delivery history tracking
- Status monitoring

### 5. Observability Stack

**Components**:
- **Logger**: Structured logging with context
- **Metrics**: In-memory metrics with export
- **Audit Log**: Comprehensive operation tracking

**Logger Usage**:
```typescript
logger.info('Operation started', { userId, action })
logger.error('Operation failed', error)
logger.child({ requestId }).info('Processing request')
```

**Metrics Usage**:
```typescript
incrementCounter('api_requests_total', { endpoint: '/api/users' })
setGauge('active_connections', connectionCount)
recordHistogram('request_duration_ms', duration)
```

## Data Flow Patterns

### Pattern 1: API Request Flow

```
1. Next.js API route receives request
2. Validate input with Zod
3. Call service layer method
4. Service performs business logic
5. Service emits domain events
6. Service returns result
7. API route formats response
8. Error handler catches any failures
```

### Pattern 2: Module Health Check Flow

```
1. Cron job triggers health check
2. Fetch all enabled modules for community
3. Call module client getHealth() in parallel
4. Aggregate results
5. Store HealthSnapshot in database
6. Emit health.changed events if status changed
7. Trigger webhooks for degraded/down modules
```

### Pattern 3: Member Addition Flow

```
1. POST /api/communities/{slug}/members
2. MemberService.addMember()
3. Validate community exists
4. Check for duplicate email
5. Create CommunityMember record
6. Emit MEMBER_JOINED event
7. Event handlers:
   - Log to AuditLog
   - Trigger webhooks
   - Send notification (if adapter configured)
8. Return member to API
```

## Database Schema Design

### Normalization Strategy

- **3NF Normalized**: Core entities (Community, ModuleDefinition)
- **Flexible JSON**: Config and metrics (allows evolution)
- **Junction Tables**: Many-to-many relationships
- **Audit Trail**: Comprehensive change tracking

### Indexing Strategy

```sql
-- High-frequency lookups
INDEX ON communities(slug)
INDEX ON community_members(communityId, email)

-- Time-series queries
INDEX ON health_snapshots(communityId, takenAt)
INDEX ON module_events(communityId, timestamp)

-- Filtering
INDEX ON community_modules(status)
INDEX ON module_events(severity)
```

## Scalability Considerations

### Current Architecture (Phase 3)

- **Single Node**: Suitable for 1-1000 communities
- **In-Memory**: Events and metrics are in-process
- **PostgreSQL**: Single database instance

### Future Scaling Path

1. **Horizontal API Scaling**
   - Multiple Next.js instances
   - Load balancer (Nginx, ALB)
   - Shared PostgreSQL

2. **Event System Upgrade**
   - Replace in-memory with Redis Pub/Sub
   - Or use message queue (SQS, RabbitMQ)

3. **Background Jobs**
   - Move health checks to queue
   - Dedicated worker processes

4. **Database Optimization**
   - Read replicas for queries
   - Partitioning for time-series data
   - Caching layer (Redis)

5. **Module Communication**
   - gRPC for high-performance calls
   - Circuit breakers for resilience
   - Service mesh (Istio) for observability

## Security Architecture

### Current Implementation

1. **Input Validation**: All inputs validated with Zod
2. **SQL Injection**: Protected by Prisma ORM
3. **XSS**: Next.js sanitizes outputs
4. **Webhook Signatures**: HMAC verification support

### Future Enhancements

1. **Authentication**: Integration with Auth0/Cognito
2. **Authorization**: RBAC with Permissions model
3. **Rate Limiting**: Per-endpoint and per-user limits
4. **API Keys**: For programmatic access
5. **Audit Logging**: Enhanced with IP, user agent

## Deployment Architecture

### Development

```
Developer → pnpm dev → Local PostgreSQL
                    ↓
              Next.js Dev Server (port 3000)
```

### Production (Docker)

```
docker-compose up
    ↓
┌─────────────┐     ┌──────────────┐
│  Next.js    │────→│  PostgreSQL  │
│  Container  │     │   Container  │
└─────────────┘     └──────────────┘
```

### Cloud Production

```
                  ┌─────────────┐
Internet ────────→│     CDN     │
                  └─────────────┘
                         ↓
                  ┌─────────────┐
                  │Load Balancer│
                  └─────────────┘
                         ↓
        ┌────────────────┴────────────────┐
        ↓                                  ↓
┌───────────────┐               ┌───────────────┐
│  Next.js (1)  │               │  Next.js (2)  │
└───────────────┘               └───────────────┘
        ↓                                  ↓
        └──────────────┬───────────────────┘
                       ↓
              ┌─────────────────┐
              │   PostgreSQL    │
              │   (RDS/Managed) │
              └─────────────────┘
```

## Testing Strategy

### Test Pyramid

```
        ┌─────┐
        │ E2E │  ← Few, expensive
        └─────┘
       ┌───────┐
       │ Integ │  ← Moderate
       └───────┘
      ┌─────────┐
      │  Unit   │  ← Many, fast
      └─────────┘
```

### Current Coverage

- **Unit Tests**: Services, utilities, pure functions
- **Integration Tests**: API routes with mocked database
- **Contract Tests**: Module client interfaces

### Future Testing

- **E2E Tests**: Playwright/Cypress for full flows
- **Load Tests**: k6 for performance validation
- **Chaos Engineering**: Resilience testing

## Monitoring & Observability

### Metrics to Track

**Application Metrics**:
- Request rate, duration, errors
- Active communities, modules, members
- Event emission rate
- Webhook delivery success rate

**Business Metrics**:
- Communities created per day
- Module adoption rates
- Member growth trends
- Health score distribution

**Infrastructure Metrics**:
- Database connection pool
- Memory usage
- CPU utilization
- Disk I/O

### Logging Strategy

**Log Levels**:
- `DEBUG`: Detailed diagnostic info
- `INFO`: General operational events
- `WARN`: Degraded but functional
- `ERROR`: Failures that need attention
- `FATAL`: System cannot continue

**Log Aggregation** (Future):
- Centralized logging (ELK, Datadog)
- Structured JSON logs
- Correlation IDs for tracing

## Extension Points

### Adding a New Module Type

1. Create module definition in seed/API
2. Implement `IModuleClient` interface
3. Register client in module registry
4. Define health check contract
5. Document integration requirements

### Adding a New Adapter

1. Define interface in `lib/adapters/types.ts`
2. Create stub implementation
3. Register in adapter registry
4. Update services to use adapter
5. Document configuration

### Adding a New Event

1. Define event type in `lib/events/types.ts`
2. Add to `EventTypes` constants
3. Emit from appropriate service
4. Create handlers as needed
5. Document event schema

## Conclusion

This architecture provides:
- **Flexibility**: Easy to add modules and integrations
- **Scalability**: Clear path from single-node to distributed
- **Observability**: Built-in logging, metrics, events
- **Maintainability**: Clean layers, separation of concerns
- **Extensibility**: Multiple plugin points for customization

The system is designed to evolve from a centralized hub to a distributed microservices architecture as needs grow, while maintaining backward compatibility.
