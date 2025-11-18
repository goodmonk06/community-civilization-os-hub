/**
 * Stub adapter implementations for testing and development
 */

import {
  INotificationAdapter,
  IMetricsAdapter,
  IStorageAdapter,
  ICacheAdapter,
  NotificationMessage,
  NotificationResult,
  MetricData,
  StorageObject,
} from './types'
import { logger } from '../logger'

// ============================================================================
// Stub Notification Adapter
// ============================================================================

export class StubNotificationAdapter implements INotificationAdapter {
  async send(message: NotificationMessage): Promise<NotificationResult> {
    logger.info('Stub notification sent', {
      to: message.to,
      subject: message.subject,
    })

    return {
      success: true,
      messageId: `stub-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }
  }

  async sendBulk(messages: NotificationMessage[]): Promise<NotificationResult[]> {
    return Promise.all(messages.map((msg) => this.send(msg)))
  }

  getMetadata() {
    return {
      name: 'Stub Notification Adapter',
      channels: ['email', 'sms', 'push'],
      features: ['templating', 'bulk-send'],
    }
  }
}

// ============================================================================
// Stub Metrics Adapter
// ============================================================================

export class StubMetricsAdapter implements IMetricsAdapter {
  private buffer: MetricData[] = []

  async record(metric: MetricData): Promise<void> {
    this.buffer.push(metric)
    logger.debug('Metric recorded', {
      name: metric.name,
      value: metric.value,
      labels: metric.labels,
    })
  }

  async recordBatch(metrics: MetricData[]): Promise<void> {
    this.buffer.push(...metrics)
    logger.debug(`Batch of ${metrics.length} metrics recorded`)
  }

  async flush(): Promise<void> {
    logger.info(`Flushing ${this.buffer.length} metrics`)
    this.buffer = []
  }

  getMetadata() {
    return {
      name: 'Stub Metrics Adapter',
      protocol: 'in-memory',
      batchSize: 100,
    }
  }
}

// ============================================================================
// Stub Storage Adapter (In-Memory)
// ============================================================================

export class StubStorageAdapter implements IStorageAdapter {
  private storage: Map<string, Map<string, StorageObject>> = new Map()

  async put(bucket: string, object: StorageObject): Promise<void> {
    if (!this.storage.has(bucket)) {
      this.storage.set(bucket, new Map())
    }

    this.storage.get(bucket)!.set(object.key, object)
    logger.debug('Object stored', { bucket, key: object.key })
  }

  async get(bucket: string, key: string): Promise<StorageObject | null> {
    const bucketStore = this.storage.get(bucket)
    if (!bucketStore) return null

    return bucketStore.get(key) || null
  }

  async delete(bucket: string, key: string): Promise<void> {
    const bucketStore = this.storage.get(bucket)
    if (bucketStore) {
      bucketStore.delete(key)
      logger.debug('Object deleted', { bucket, key })
    }
  }

  async list(bucket: string, prefix?: string): Promise<string[]> {
    const bucketStore = this.storage.get(bucket)
    if (!bucketStore) return []

    const keys = Array.from(bucketStore.keys())
    if (prefix) {
      return keys.filter((key) => key.startsWith(prefix))
    }

    return keys
  }

  getMetadata() {
    return {
      name: 'Stub Storage Adapter',
      type: 'in-memory',
      features: ['put', 'get', 'delete', 'list'],
    }
  }
}

// ============================================================================
// Stub Cache Adapter (In-Memory)
// ============================================================================

interface CacheItem<T> {
  value: T
  expiresAt?: number
}

export class StubCacheAdapter implements ICacheAdapter {
  private cache: Map<string, CacheItem<unknown>> = new Map()

  private isExpired(item: CacheItem<unknown>): boolean {
    if (!item.expiresAt) return false
    return Date.now() > item.expiresAt
  }

  async get<T = unknown>(key: string): Promise<T | null> {
    const item = this.cache.get(key)
    if (!item) return null

    if (this.isExpired(item)) {
      this.cache.delete(key)
      return null
    }

    return item.value as T
  }

  async set<T = unknown>(key: string, value: T, ttl?: number): Promise<void> {
    const item: CacheItem<T> = {
      value,
      expiresAt: ttl ? Date.now() + ttl * 1000 : undefined,
    }

    this.cache.set(key, item)
    logger.debug('Cache entry set', { key, ttl })
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key)
    logger.debug('Cache entry deleted', { key })
  }

  async exists(key: string): Promise<boolean> {
    const item = this.cache.get(key)
    if (!item) return false

    if (this.isExpired(item)) {
      this.cache.delete(key)
      return false
    }

    return true
  }

  async clear(): Promise<void> {
    this.cache.clear()
    logger.info('Cache cleared')
  }

  getMetadata() {
    return {
      name: 'Stub Cache Adapter',
      backend: 'in-memory',
      features: ['ttl', 'exists', 'clear'],
    }
  }
}
