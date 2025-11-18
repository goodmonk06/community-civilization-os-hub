# Domain Model Guide

## Overview

The Community Civilization OS Hub domain model represents the core concepts of a multi-tenant community orchestration platform. The model is designed to be **flexible, extensible, and multi-tenant by default**.

## Entity Relationship Diagram

```
┌──────────────┐         ┌───────────────────┐         ┌──────────────────┐
│  Community   │◄────┬───│ CommunityModule   │───┬────►│ModuleDefinition  │
└──────────────┘     │   └───────────────────┘   │     └──────────────────┘
      │              │                            │
      │              │                            │
      │              │                            │
      ▼              │                            │
┌──────────────┐     │                            │
│CommunityMember│    │                            │
└──────────────┘     │                            │
      │              │                            │
      │              │                            │
      ▼              │                            │
┌──────────────┐     │                            │
│  AuditLog    │     │                            │
└──────────────┘     │                            │
                     │                            │
                     ▼                            │
┌──────────────────────────┐                     │
│   HealthSnapshot         │                     │
└──────────────────────────┘                     │
                     │                            │
                     │                            │
                     ▼                            │
┌──────────────────────────┐                     │
│    ModuleEvent           │◄────────────────────┘
└──────────────────────────┘
                     │
                     │
                     ▼
┌──────────────────────────┐
│  IntegrationWebhook      │
└──────────────────────────┘
                     │
                     │
                     ▼
┌──────────────────────────┐
│   WebhookDelivery        │
└──────────────────────────┘
```

## Core Entities

### Community

**Purpose**: Represents a distinct tenant/organization

**Attributes**:
- `id` (CUID): Unique identifier
- `slug` (String): URL-friendly identifier (e.g., "inner-circle-alpha")
- `name` (String): Human-readable name
- `description` (Text): Optional description
- `createdAt`, `updatedAt`: Timestamps

**Relationships**:
- Has many: `CommunityModule`, `CommunityMember`, `HealthSnapshot`, `ModuleEvent`, `IntegrationWebhook`, `AuditLog`

**Business Rules**:
- Slug must be globally unique
- Slug format: lowercase, alphanumeric, hyphens only
- Cannot delete community with active modules
- Cascade deletes all related records

**Use Cases**:
- Multi-tenant SaaS platform
- Isolated data per organization
- Per-community branding and configuration

### ModuleDefinition

**Purpose**: Catalog of available external capability modules

**Attributes**:
- `id` (CUID): Unique identifier
- `key` (String): Module identifier (e.g., "gamification-loyalty-engine")
- `name` (String): Display name
- `description` (Text): Module description
- `category` (String): Categorization (engagement, communication, knowledge)
- `docsUrl` (URL): Link to documentation

**Relationships**:
- Has many: `CommunityModule`

**Business Rules**:
- Key must be globally unique
- Cannot delete if in use by any community
- Key format: kebab-case, descriptive

**Categories**:
- `engagement`: User engagement and gamification
- `communication`: Messaging and notifications
- `knowledge`: Information and learning
- `member-experience`: Member journey and profiles
- `operations`: Administrative and operational

### CommunityModule

**Purpose**: Junction table linking communities to modules with configuration

**Attributes**:
- `id` (CUID): Unique identifier
- `communityId`: Reference to Community
- `moduleDefinitionId`: Reference to ModuleDefinition
- `status`: Enum (enabled | disabled)
- `configJson` (JSON): Flexible module-specific configuration
- `createdAt`, `updatedAt`: Timestamps

**Relationships**:
- Belongs to: `Community`, `ModuleDefinition`

**Business Rules**:
- Unique constraint on (communityId, moduleDefinitionId)
- Cascade delete when community is deleted
- Config JSON structure is module-specific

**Config Examples**:
```json
// Gamification module config
{
  "pointsMultiplier": 1.5,
  "questsDifficulty": "advanced",
  "leaderboardEnabled": true
}

// Notification module config
{
  "channels": ["email", "sms", "push"],
  "timezone": "America/Los_Angeles",
  "quietHours": { "start": "22:00", "end": "08:00" }
}
```

### CommunityMember

**Purpose**: Users/members within a community

**Attributes**:
- `id` (CUID): Unique identifier
- `communityId`: Reference to Community
- `email` (String): Member email (unique per community)
- `name` (String): Display name
- `role`: Enum (owner | admin | moderator | member | guest)
- `status`: Enum (active | inactive | suspended | invited)
- `metadata` (JSON): Flexible member data
- `joinedAt`: Membership start date
- `lastSeenAt`: Last activity timestamp

**Relationships**:
- Belongs to: `Community`
- Has many: `AuditLog`

**Business Rules**:
- Email unique per community (not globally unique)
- Owner role required per community
- Cannot delete last owner
- Status transitions: invited → active, active → suspended → active

**Roles & Permissions**:
- `owner`: Full control, billing access
- `admin`: Manage modules, members, settings
- `moderator`: Content moderation, member support
- `member`: Standard participant
- `guest`: Limited read-only access

**Metadata Examples**:
```json
{
  "bio": "Community facilitator and coach",
  "timezone": "Europe/London",
  "preferences": {
    "emailNotifications": true,
    "newsletter": false
  },
  "customFields": {
    "expertise": ["meditation", "breathwork"],
    "joinReason": "Personal growth journey"
  }
}
```

### HealthSnapshot

**Purpose**: Point-in-time health metrics for communities

**Attributes**:
- `id` (CUID): Unique identifier
- `communityId`: Reference to Community
- `takenAt`: Timestamp of snapshot
- `source`: Enum (stub | external)
- `metricsJson` (JSON): Health metrics data

**Relationships**:
- Belongs to: `Community`

**Business Rules**:
- Automatic cleanup of old snapshots (retention policy)
- Used for trending and alerting

**Metrics Schema**:
```json
{
  "overallHealthScore": 94.5,
  "totalModules": 5,
  "healthyModules": 5,
  "degradedModules": 0,
  "downModules": 0,
  "moduleDetails": [
    {
      "moduleKey": "gamification-loyalty-engine",
      "status": "healthy",
      "responseTime": 120,
      "uptime": 99.9
    }
  ]
}
```

### ModuleEvent

**Purpose**: Event log for module operations and state changes

**Attributes**:
- `id` (CUID): Unique identifier
- `communityId`: Reference to Community
- `moduleDefinitionId`: Optional reference to module
- `eventType` (String): Event classification
- `eventData` (JSON): Event payload
- `severity`: Enum (debug | info | warning | error | critical)
- `source` (String): Event originator
- `timestamp`: Event time

**Relationships**:
- Belongs to: `Community`

**Business Rules**:
- Immutable once created
- Automatic retention policy
- Indexed for fast time-series queries

**Event Types**:
- `module.enabled`, `module.disabled`
- `module.health.changed`, `module.health.recovered`
- `community.config.updated`
- `integration.connected`, `integration.failed`

**Event Data Examples**:
```json
// Module enabled event
{
  "action": "Module enabled by administrator",
  "configUpdated": true,
  "previousStatus": "disabled"
}

// Health degraded event
{
  "previousHealth": "healthy",
  "currentHealth": "degraded",
  "reason": "Response time exceeded 500ms threshold",
  "affectedEndpoints": ["/api/quests", "/api/points"]
}
```

### IntegrationWebhook

**Purpose**: Configuration for outbound webhooks

**Attributes**:
- `id` (CUID): Unique identifier
- `communityId`: Reference to Community
- `name` (String): Webhook label
- `url` (URL): Target endpoint
- `secret` (String): HMAC secret
- `events` (String[]): Event subscriptions
- `status`: Enum (active | paused | failed | disabled)
- `headers` (JSON): Custom headers
- `retryConfig` (JSON): Retry policy
- `lastSuccess`, `lastFailure`: Status timestamps
- `failureCount`: Consecutive failures

**Relationships**:
- Belongs to: `Community`
- Has many: `WebhookDelivery`

**Business Rules**:
- URL must be valid HTTPS endpoint
- Auto-pause after N consecutive failures
- Events can include wildcards ("*")
- Headers can include secrets (stored encrypted)

**Retry Config Schema**:
```json
{
  "maxAttempts": 3,
  "backoffMs": 1000,
  "backoffMultiplier": 2,
  "maxBackoffMs": 60000
}
```

### WebhookDelivery

**Purpose**: Log of individual webhook delivery attempts

**Attributes**:
- `id` (CUID): Unique identifier
- `webhookId`: Reference to IntegrationWebhook
- `eventId`: Optional reference to ModuleEvent
- `eventType` (String): Event classification
- `payload` (JSON): Delivered data
- `responseStatus` (Int): HTTP status code
- `responseBody` (Text): Response content
- `attempt` (Int): Attempt number
- `deliveredAt`: Delivery timestamp
- `success` (Boolean): Success flag

**Relationships**:
- Belongs to: `IntegrationWebhook`

**Business Rules**:
- Immutable log record
- Used for debugging and monitoring
- Retention policy (30-90 days)

### SystemConfig

**Purpose**: Global and community-scoped configuration

**Attributes**:
- `id` (CUID): Unique identifier
- `key` (String): Config key (unique)
- `value` (JSON): Config value
- `description` (Text): Purpose description
- `scope`: Enum (global | community)
- `communityId`: Optional community reference
- `isSecret` (Boolean): Encryption flag

**Relationships**:
- None (standalone)

**Business Rules**:
- Key must be unique
- Global configs apply to all communities
- Community configs override globals
- Secrets encrypted at rest

**Key Patterns**:
- `global.*`: System-wide settings
- `community.*`: Community-specific overrides
- `integration.*`: External service configs
- `feature.*`: Feature flags

**Examples**:
```json
// Global maintenance mode
{
  "key": "global.maintenance_mode",
  "value": { "enabled": false, "message": null },
  "scope": "global"
}

// Community branding
{
  "key": "community.branding",
  "value": {
    "primaryColor": "#0ea5e9",
    "logoUrl": "https://cdn.example.com/logo.png",
    "customDomain": "community.example.com"
  },
  "scope": "community",
  "communityId": "comm-123"
}
```

### AuditLog

**Purpose**: Comprehensive audit trail for compliance

**Attributes**:
- `id` (CUID): Unique identifier
- `communityId`: Optional community reference
- `memberId`: Optional member reference
- `action` (String): Action performed
- `entityType` (String): Affected entity type
- `entityId` (String): Affected entity ID
- `changes` (JSON): Before/after state
- `metadata` (JSON): Additional context
- `ipAddress` (String): Client IP
- `userAgent` (String): Client info
- `timestamp`: Action time

**Relationships**:
- Belongs to: `Community` (optional), `CommunityMember` (optional)

**Business Rules**:
- Immutable once created
- Long retention (7+ years for compliance)
- Indexed for search and reporting

**Action Patterns**:
- `community.created`, `community.updated`, `community.deleted`
- `module.toggled`, `module.config.updated`
- `member.added`, `member.removed`, `member.role.changed`
- `webhook.created`, `webhook.deleted`

**Changes Schema**:
```json
{
  "before": {
    "status": "disabled",
    "config": { "enabled": false }
  },
  "after": {
    "status": "enabled",
    "config": { "enabled": true, "features": ["quests"] }
  }
}
```

## Domain Rules & Invariants

### Multi-Tenancy Rules

1. **Data Isolation**: All queries filtered by communityId
2. **No Cross-Community Access**: Members cannot access other communities
3. **Independent Configuration**: Each community has isolated settings

### Module Integration Rules

1. **Enable Before Use**: Module must be enabled for community
2. **Config Validation**: Module-specific config must be valid
3. **Health Monitoring**: Enabled modules are health-checked
4. **Graceful Degradation**: Hub functions if module is down

### Member Management Rules

1. **Owner Required**: Each community must have ≥1 owner
2. **Email Uniqueness**: Email unique within community (not global)
3. **Role Hierarchy**: owner > admin > moderator > member > guest
4. **Status Transitions**: Specific state machine for member status

### Event & Webhook Rules

1. **Event Immutability**: Events cannot be edited after creation
2. **Webhook Subscription**: Webhooks only receive subscribed events
3. **Delivery Guarantees**: At-least-once delivery with retries
4. **Signature Verification**: HMAC signatures for security

## Query Patterns

### Common Queries

```typescript
// Get community with all enabled modules
await prisma.community.findUnique({
  where: { slug },
  include: {
    modules: {
      where: { status: 'enabled' },
      include: { moduleDefinition: true }
    }
  }
})

// Get member activity timeline
await prisma.auditLog.findMany({
  where: { memberId },
  orderBy: { timestamp: 'desc' },
  take: 50
})

// Get recent critical events
await prisma.moduleEvent.findMany({
  where: {
    communityId,
    severity: { in: ['error', 'critical'] },
    timestamp: { gte: last24Hours }
  }
})

// Webhook delivery stats
await prisma.webhookDelivery.groupBy({
  by: ['success'],
  where: { webhookId },
  _count: true
})
```

## Data Migration Strategies

### Schema Evolution

1. **Additive Changes**: New fields/tables added without breaking
2. **Deprecation Period**: Old fields marked deprecated before removal
3. **Data Backfill**: Migration scripts for existing records
4. **Zero-Downtime**: Migrations run without service interruption

### Version History

- **v1.0**: Core entities (Community, ModuleDefinition, CommunityModule, HealthSnapshot)
- **v2.0**: Added member management (CommunityMember)
- **v3.0**: Added events and webhooks (ModuleEvent, IntegrationWebhook, WebhookDelivery)
- **v3.1**: Added configuration and audit (SystemConfig, AuditLog)

## Conclusion

This domain model provides:
- **Flexibility**: JSON fields for evolving requirements
- **Traceability**: Comprehensive audit logging
- **Scalability**: Efficient indexes and query patterns
- **Multi-Tenancy**: Built-in isolation and security
- **Extensibility**: Easy to add new entity types

The model balances normalization (for consistency) with flexibility (for rapid evolution), making it suitable for a fast-moving product in a dynamic ecosystem.
