/**
 * Adapter registry and exports
 */

export * from './types'
export * from './stubs'

import {
  INotificationAdapter,
  IMetricsAdapter,
  IStorageAdapter,
  ICacheAdapter,
  IAuthAdapter,
  IQueueAdapter,
} from './types'

/**
 * Adapter registry for managing different adapter implementations
 */
class AdapterRegistry {
  private adapters: Map<string, unknown> = new Map()

  register<T>(name: string, adapter: T): void {
    this.adapters.set(name, adapter)
  }

  get<T>(name: string): T | null {
    return (this.adapters.get(name) as T) || null
  }

  has(name: string): boolean {
    return this.adapters.has(name)
  }

  list(): string[] {
    return Array.from(this.adapters.keys())
  }
}

export const adapterRegistry = new AdapterRegistry()

// Convenience getters for common adapters
export function getNotificationAdapter(): INotificationAdapter | null {
  return adapterRegistry.get<INotificationAdapter>('notification')
}

export function getMetricsAdapter(): IMetricsAdapter | null {
  return adapterRegistry.get<IMetricsAdapter>('metrics')
}

export function getStorageAdapter(): IStorageAdapter | null {
  return adapterRegistry.get<IStorageAdapter>('storage')
}

export function getCacheAdapter(): ICacheAdapter | null {
  return adapterRegistry.get<ICacheAdapter>('cache')
}

export function getAuthAdapter(): IAuthAdapter | null {
  return adapterRegistry.get<IAuthAdapter>('auth')
}

export function getQueueAdapter(): IQueueAdapter | null {
  return adapterRegistry.get<IQueueAdapter>('queue')
}
