/**
 * Adapter interfaces for external integrations
 * These define contracts that can be implemented by different providers
 */

// ============================================================================
// Notification Adapter
// ============================================================================

export interface NotificationMessage {
  to: string | string[]
  subject?: string
  body: string
  template?: string
  data?: Record<string, unknown>
}

export interface NotificationResult {
  success: boolean
  messageId?: string
  error?: string
}

export interface INotificationAdapter {
  /**
   * Send a notification
   */
  send(message: NotificationMessage): Promise<NotificationResult>

  /**
   * Send notifications in bulk
   */
  sendBulk(messages: NotificationMessage[]): Promise<NotificationResult[]>

  /**
   * Get adapter metadata
   */
  getMetadata(): {
    name: string
    channels: string[]
    features: string[]
  }
}

// ============================================================================
// Metrics Adapter
// ============================================================================

export interface MetricData {
  name: string
  value: number
  labels?: Record<string, string | number>
  timestamp?: Date
}

export interface IMetricsAdapter {
  /**
   * Record a metric
   */
  record(metric: MetricData): Promise<void>

  /**
   * Record multiple metrics
   */
  recordBatch(metrics: MetricData[]): Promise<void>

  /**
   * Flush any buffered metrics
   */
  flush(): Promise<void>

  /**
   * Get adapter metadata
   */
  getMetadata(): {
    name: string
    protocol: string
    batchSize?: number
  }
}

// ============================================================================
// Storage Adapter
// ============================================================================

export interface StorageObject {
  key: string
  value: Buffer | string
  contentType?: string
  metadata?: Record<string, string>
}

export interface IStorageAdapter {
  /**
   * Store an object
   */
  put(bucket: string, object: StorageObject): Promise<void>

  /**
   * Retrieve an object
   */
  get(bucket: string, key: string): Promise<StorageObject | null>

  /**
   * Delete an object
   */
  delete(bucket: string, key: string): Promise<void>

  /**
   * List objects with optional prefix
   */
  list(bucket: string, prefix?: string): Promise<string[]>

  /**
   * Get adapter metadata
   */
  getMetadata(): {
    name: string
    type: string
    features: string[]
  }
}

// ============================================================================
// Auth Adapter
// ============================================================================

export interface AuthUser {
  id: string
  email: string
  name?: string
  metadata?: Record<string, unknown>
}

export interface AuthToken {
  accessToken: string
  refreshToken?: string
  expiresIn: number
}

export interface IAuthAdapter {
  /**
   * Verify an access token
   */
  verifyToken(token: string): Promise<AuthUser | null>

  /**
   * Generate tokens for a user
   */
  generateTokens(user: AuthUser): Promise<AuthToken>

  /**
   * Refresh an access token
   */
  refreshToken(refreshToken: string): Promise<AuthToken>

  /**
   * Revoke tokens for a user
   */
  revokeTokens(userId: string): Promise<void>

  /**
   * Get adapter metadata
   */
  getMetadata(): {
    name: string
    provider: string
    features: string[]
  }
}

// ============================================================================
// Cache Adapter
// ============================================================================

export interface CacheEntry<T = unknown> {
  key: string
  value: T
  ttl?: number // seconds
}

export interface ICacheAdapter {
  /**
   * Get a value from cache
   */
  get<T = unknown>(key: string): Promise<T | null>

  /**
   * Set a value in cache
   */
  set<T = unknown>(key: string, value: T, ttl?: number): Promise<void>

  /**
   * Delete a value from cache
   */
  delete(key: string): Promise<void>

  /**
   * Check if a key exists
   */
  exists(key: string): Promise<boolean>

  /**
   * Clear all cache entries
   */
  clear(): Promise<void>

  /**
   * Get adapter metadata
   */
  getMetadata(): {
    name: string
    backend: string
    features: string[]
  }
}

// ============================================================================
// Queue Adapter
// ============================================================================

export interface QueueJob<T = unknown> {
  id: string
  type: string
  payload: T
  priority?: number
  delay?: number // milliseconds
  attempts?: number
  maxAttempts?: number
}

export interface IQueueAdapter {
  /**
   * Add a job to the queue
   */
  enqueue<T = unknown>(job: Omit<QueueJob<T>, 'id'>): Promise<string>

  /**
   * Process jobs from the queue
   */
  process<T = unknown>(
    jobType: string,
    handler: (job: QueueJob<T>) => Promise<void>
  ): Promise<void>

  /**
   * Get job status
   */
  getJobStatus(jobId: string): Promise<'pending' | 'processing' | 'completed' | 'failed' | null>

  /**
   * Cancel a job
   */
  cancelJob(jobId: string): Promise<boolean>

  /**
   * Get adapter metadata
   */
  getMetadata(): {
    name: string
    backend: string
    features: string[]
  }
}
