/**
 * Domain event types and interfaces
 * Type-safe event system for pub/sub within the application
 */

export interface DomainEvent<T = unknown> {
  type: string
  payload: T
  timestamp: Date
  metadata?: {
    userId?: string
    communityId?: string
    correlationId?: string
    [key: string]: unknown
  }
}

// Community Events
export interface CommunityCreatedPayload {
  communityId: string
  slug: string
  name: string
}

export interface CommunityUpdatedPayload {
  communityId: string
  changes: Record<string, unknown>
}

export interface CommunityDeletedPayload {
  communityId: string
  slug: string
}

// Module Events
export interface ModuleToggledPayload {
  communityId: string
  moduleKey: string
  moduleId: string
  status: 'enabled' | 'disabled'
  previousStatus: 'enabled' | 'disabled'
}

export interface ModuleHealthChangedPayload {
  communityId: string
  moduleKey: string
  previousHealth: 'healthy' | 'degraded' | 'down' | 'unknown'
  currentHealth: 'healthy' | 'degraded' | 'down' | 'unknown'
  metrics: Record<string, unknown>
}

// Member Events
export interface MemberJoinedPayload {
  communityId: string
  memberId: string
  email: string
  role: string
}

export interface MemberRoleChangedPayload {
  communityId: string
  memberId: string
  previousRole: string
  newRole: string
}

export interface MemberRemovedPayload {
  communityId: string
  memberId: string
  email: string
}

// Webhook Events
export interface WebhookDeliveredPayload {
  webhookId: string
  eventType: string
  success: boolean
  responseStatus?: number
  attempt: number
}

// Event type constants
export const EventTypes = {
  // Community events
  COMMUNITY_CREATED: 'community.created',
  COMMUNITY_UPDATED: 'community.updated',
  COMMUNITY_DELETED: 'community.deleted',

  // Module events
  MODULE_TOGGLED: 'module.toggled',
  MODULE_HEALTH_CHANGED: 'module.health.changed',

  // Member events
  MEMBER_JOINED: 'member.joined',
  MEMBER_ROLE_CHANGED: 'member.role.changed',
  MEMBER_REMOVED: 'member.removed',

  // Webhook events
  WEBHOOK_DELIVERED: 'webhook.delivered',
  WEBHOOK_FAILED: 'webhook.failed',
} as const

export type EventType = typeof EventTypes[keyof typeof EventTypes]
