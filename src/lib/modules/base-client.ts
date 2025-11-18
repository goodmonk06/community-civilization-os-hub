import { ModuleClient, ModuleHealthMetrics } from './types'

/**
 * Base class for module clients
 * Provides common functionality and structure
 */
export abstract class BaseModuleClient implements ModuleClient {
  protected baseUrl: string
  protected timeout: number

  constructor(baseUrl: string, timeout: number = 5000) {
    this.baseUrl = baseUrl
    this.timeout = timeout
  }

  abstract getHealth(communityId: string): Promise<ModuleHealthMetrics>

  async ping(): Promise<boolean> {
    try {
      // In a real implementation, this would make an HTTP request
      // For now, we simulate network latency
      await this.simulateNetworkDelay(100, 300)
      return true
    } catch (error) {
      console.error(`Ping failed for ${this.baseUrl}:`, error)
      return false
    }
  }

  abstract getMetadata(): {
    name: string
    version: string
    capabilities: string[]
  }

  /**
   * Simulates network delay for stub implementations
   */
  protected async simulateNetworkDelay(min: number = 50, max: number = 200): Promise<void> {
    const delay = Math.random() * (max - min) + min
    return new Promise(resolve => setTimeout(resolve, delay))
  }

  /**
   * Generates realistic random metrics within a range
   */
  protected randomMetric(min: number, max: number, decimals: number = 0): number {
    const value = Math.random() * (max - min) + min
    return Number(value.toFixed(decimals))
  }

  /**
   * Randomly determines status with weighted probabilities
   */
  protected randomStatus(): 'healthy' | 'degraded' | 'down' {
    const rand = Math.random()
    if (rand < 0.85) return 'healthy'
    if (rand < 0.97) return 'degraded'
    return 'down'
  }
}
