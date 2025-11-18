/**
 * Tests for module client functionality
 */

import { getModuleClient, hasModuleClient, getAllModuleClients } from '@/lib/modules'

describe('Module Client Registry', () => {
  it('should return a valid client for known modules', () => {
    const client = getModuleClient('gamification-loyalty-engine')
    expect(client).not.toBeNull()
    expect(client?.getMetadata()).toBeDefined()
  })

  it('should return null for unknown modules', () => {
    const client = getModuleClient('non-existent-module')
    expect(client).toBeNull()
  })

  it('should correctly check module existence', () => {
    expect(hasModuleClient('gamification-loyalty-engine')).toBe(true)
    expect(hasModuleClient('unified-notification-hub')).toBe(true)
    expect(hasModuleClient('non-existent-module')).toBe(false)
  })

  it('should return all registered module clients', () => {
    const clients = getAllModuleClients()
    expect(clients.size).toBeGreaterThan(0)
    expect(clients.has('gamification-loyalty-engine')).toBe(true)
    expect(clients.has('unified-notification-hub')).toBe(true)
  })
})

describe('Module Client Functionality', () => {
  it('should successfully ping a module client', async () => {
    const client = getModuleClient('gamification-loyalty-engine')
    expect(client).not.toBeNull()

    if (client) {
      const result = await client.ping()
      expect(result).toBe(true)
    }
  })

  it('should return health metrics for a community', async () => {
    const client = getModuleClient('gamification-loyalty-engine')
    expect(client).not.toBeNull()

    if (client) {
      const health = await client.getHealth('test-community-id')
      expect(health).toBeDefined()
      expect(health.status).toMatch(/healthy|degraded|down/)
      expect(typeof health.responseTime).toBe('number')
    }
  })

  it('should return module metadata', () => {
    const client = getModuleClient('unified-notification-hub')
    expect(client).not.toBeNull()

    if (client) {
      const metadata = client.getMetadata()
      expect(metadata.name).toBeDefined()
      expect(metadata.version).toBeDefined()
      expect(Array.isArray(metadata.capabilities)).toBe(true)
      expect(metadata.capabilities.length).toBeGreaterThan(0)
    }
  })

  it('should return gamification-specific metrics', async () => {
    const client = getModuleClient('gamification-loyalty-engine')
    expect(client).not.toBeNull()

    if (client) {
      const health = await client.getHealth('test-community-id')
      expect('totalPoints' in health).toBe(true)
      expect('activeQuests' in health).toBe(true)
      expect('completionRate' in health).toBe(true)
    }
  })

  it('should return notification-specific metrics', async () => {
    const client = getModuleClient('unified-notification-hub')
    expect(client).not.toBeNull()

    if (client) {
      const health = await client.getHealth('test-community-id')
      expect('messagesSent24h' in health).toBe(true)
      expect('deliveryRate' in health).toBe(true)
      expect('channelsActive' in health).toBe(true)
    }
  })

  it('should return knowledge graph-specific metrics', async () => {
    const client = getModuleClient('org-knowledge-graph-hub')
    expect(client).not.toBeNull()

    if (client) {
      const health = await client.getHealth('test-community-id')
      expect('totalNodes' in health).toBe(true)
      expect('totalRelationships' in health).toBe(true)
      expect('graphDensity' in health).toBe(true)
    }
  })

  it('should return soul profile-specific metrics', async () => {
    const client = getModuleClient('member-soul-profile-registry')
    expect(client).not.toBeNull()

    if (client) {
      const health = await client.getHealth('test-community-id')
      expect('totalProfiles' in health).toBe(true)
      expect('completionAverage' in health).toBe(true)
      expect('dimensionsCaptured' in health).toBe(true)
    }
  })
})
