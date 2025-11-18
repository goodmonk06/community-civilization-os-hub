/**
 * Module client registry and factory
 * Central place to get module clients
 */

import { ModuleClient } from './types'
import { GamificationClient } from './gamification-client'
import { NotificationClient } from './notification-client'
import { KnowledgeGraphClient } from './knowledge-graph-client'
import { SoulProfileClient } from './soul-profile-client'

export * from './types'

// Module client instances (singleton pattern for stubs)
const moduleClients = new Map<string, ModuleClient>()

/**
 * Initialize all module clients
 * In production, base URLs would come from environment variables
 */
function initializeClients() {
  if (moduleClients.size > 0) return

  // In production, these would be actual service URLs
  const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000'

  moduleClients.set(
    'gamification-loyalty-engine',
    new GamificationClient(`${baseUrl}/modules/gamification`)
  )

  moduleClients.set(
    'unified-notification-hub',
    new NotificationClient(`${baseUrl}/modules/notifications`)
  )

  moduleClients.set(
    'org-knowledge-graph-hub',
    new KnowledgeGraphClient(`${baseUrl}/modules/knowledge-graph`)
  )

  moduleClients.set(
    'member-soul-profile-registry',
    new SoulProfileClient(`${baseUrl}/modules/soul-profiles`)
  )
}

/**
 * Get a module client by key
 */
export function getModuleClient(moduleKey: string): ModuleClient | null {
  initializeClients()
  return moduleClients.get(moduleKey) || null
}

/**
 * Get all module clients
 */
export function getAllModuleClients(): Map<string, ModuleClient> {
  initializeClients()
  return moduleClients
}

/**
 * Check if a module client exists
 */
export function hasModuleClient(moduleKey: string): boolean {
  initializeClients()
  return moduleClients.has(moduleKey)
}
