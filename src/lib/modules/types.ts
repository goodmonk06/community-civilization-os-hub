/**
 * Module client types and interfaces
 * These define the contract for communicating with external modules
 */

export interface ModuleHealthMetrics {
  status: 'healthy' | 'degraded' | 'down'
  responseTime?: number
  uptime?: number
  errorRate?: number
  [key: string]: unknown
}

export interface ModuleClient {
  /**
   * Get health metrics for a specific community from this module
   */
  getHealth(communityId: string): Promise<ModuleHealthMetrics>

  /**
   * Test connectivity to the module
   */
  ping(): Promise<boolean>

  /**
   * Get module-specific metadata
   */
  getMetadata(): {
    name: string
    version: string
    capabilities: string[]
  }
}

export interface GamificationMetrics extends ModuleHealthMetrics {
  totalPoints: number
  activeQuests: number
  completionRate: number
  topMembers: number
}

export interface NotificationMetrics extends ModuleHealthMetrics {
  messagesSent24h: number
  deliveryRate: number
  channelsActive: number
  queueDepth: number
}

export interface KnowledgeGraphMetrics extends ModuleHealthMetrics {
  totalNodes: number
  totalRelationships: number
  graphDensity: number
  recentUpdates: number
}

export interface SoulProfileMetrics extends ModuleHealthMetrics {
  totalProfiles: number
  completionAverage: number
  recentlyUpdated: number
  dimensionsCaptured: number
}
