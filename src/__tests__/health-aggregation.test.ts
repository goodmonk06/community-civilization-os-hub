/**
 * Tests for health metric aggregation
 */

import { getModuleClient } from '@/lib/modules'

describe('Health Metric Aggregation', () => {
  it('should aggregate health from multiple modules', async () => {
    const moduleKeys = [
      'gamification-loyalty-engine',
      'unified-notification-hub',
      'org-knowledge-graph-hub',
    ]

    const healthPromises = moduleKeys.map(async (key) => {
      const client = getModuleClient(key)
      if (!client) return null

      const health = await client.getHealth('test-community')
      return {
        moduleKey: key,
        ...health,
      }
    })

    const results = await Promise.all(healthPromises)
    const validResults = results.filter((r) => r !== null)

    expect(validResults.length).toBe(moduleKeys.length)

    // Verify all have required fields
    validResults.forEach((result) => {
      expect(result).toHaveProperty('moduleKey')
      expect(result).toHaveProperty('status')
      expect(result?.status).toMatch(/healthy|degraded|down/)
    })
  })

  it('should calculate overall health score from module statuses', async () => {
    const moduleKeys = [
      'gamification-loyalty-engine',
      'unified-notification-hub',
      'org-knowledge-graph-hub',
      'member-soul-profile-registry',
    ]

    const healthPromises = moduleKeys.map(async (key) => {
      const client = getModuleClient(key)
      if (!client) return null
      return client.getHealth('test-community')
    })

    const results = await Promise.all(healthPromises)
    const validResults = results.filter((r) => r !== null)

    const healthyCount = validResults.filter((r) => r?.status === 'healthy').length
    const totalCount = validResults.length
    const overallScore = (healthyCount / totalCount) * 100

    expect(overallScore).toBeGreaterThanOrEqual(0)
    expect(overallScore).toBeLessThanOrEqual(100)
    expect(typeof overallScore).toBe('number')
  })

  it('should handle partial failures gracefully', async () => {
    const moduleKeys = [
      'gamification-loyalty-engine',
      'non-existent-module', // This will fail
      'unified-notification-hub',
    ]

    const healthPromises = moduleKeys.map(async (key) => {
      const client = getModuleClient(key)

      if (!client) {
        return {
          moduleKey: key,
          status: 'down' as const,
          error: 'Client not available',
        }
      }

      try {
        const health = await client.getHealth('test-community')
        return {
          moduleKey: key,
          ...health,
        }
      } catch (error) {
        return {
          moduleKey: key,
          status: 'down' as const,
          error: error instanceof Error ? error.message : 'Unknown error',
        }
      }
    })

    const results = await Promise.all(healthPromises)

    expect(results.length).toBe(moduleKeys.length)

    // Should have handled the non-existent module
    const failedModule = results.find((r) => r.moduleKey === 'non-existent-module')
    expect(failedModule).toBeDefined()
    expect(failedModule?.status).toBe('down')
  })

  it('should aggregate metrics with different response times', async () => {
    const start = Date.now()

    const moduleKeys = [
      'gamification-loyalty-engine',
      'unified-notification-hub',
      'org-knowledge-graph-hub',
    ]

    const healthPromises = moduleKeys.map(async (key) => {
      const client = getModuleClient(key)
      if (!client) return null
      return client.getHealth('test-community')
    })

    const results = await Promise.all(healthPromises)
    const elapsed = Date.now() - start

    // Should complete reasonably quickly (all modules run in parallel)
    expect(elapsed).toBeLessThan(1000) // 1 second

    // All results should be present
    expect(results.filter((r) => r !== null).length).toBe(moduleKeys.length)
  })
})
