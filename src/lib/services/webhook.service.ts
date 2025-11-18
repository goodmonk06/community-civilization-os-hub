/**
 * Webhook Service
 * Handles webhook management and delivery
 */

import { prisma } from '../db'
import { WebhookStatus } from '@prisma/client'
import { NotFoundError, ValidationError } from '../errors'
import { logger } from '../logger'
import { incrementCounter, recordHistogram } from '../metrics'
import crypto from 'crypto'

export interface CreateWebhookInput {
  communityId: string
  name: string
  url: string
  secret?: string
  events: string[]
  headers?: Record<string, string>
  retryConfig?: {
    maxAttempts?: number
    backoffMs?: number
  }
}

export interface UpdateWebhookInput {
  name?: string
  url?: string
  secret?: string
  events?: string[]
  status?: WebhookStatus
  headers?: Record<string, string>
  retryConfig?: Record<string, unknown>
}

export interface DeliverWebhookInput {
  webhookId: string
  eventType: string
  payload: Record<string, unknown>
  eventId?: string
}

export class WebhookService {
  /**
   * Create a webhook
   */
  async createWebhook(input: CreateWebhookInput) {
    logger.info('Creating webhook', {
      communityId: input.communityId,
      url: input.url,
    })

    // Validate URL
    try {
      new URL(input.url)
    } catch (error) {
      throw new ValidationError('Invalid webhook URL')
    }

    // Check if community exists
    const community = await prisma.community.findUnique({
      where: { id: input.communityId },
    })

    if (!community) {
      throw new NotFoundError('Community', input.communityId)
    }

    const webhook = await prisma.integrationWebhook.create({
      data: {
        communityId: input.communityId,
        name: input.name,
        url: input.url,
        secret: input.secret,
        events: input.events,
        status: WebhookStatus.active,
        headers: input.headers || {},
        retryConfig: input.retryConfig || {},
      },
    })

    incrementCounter('webhooks_created_total', {
      community_id: input.communityId,
    })

    logger.info('Webhook created successfully', { webhookId: webhook.id })

    return webhook
  }

  /**
   * Get webhook by ID
   */
  async getWebhook(webhookId: string) {
    const webhook = await prisma.integrationWebhook.findUnique({
      where: { id: webhookId },
      include: {
        community: true,
      },
    })

    if (!webhook) {
      throw new NotFoundError('Webhook', webhookId)
    }

    return webhook
  }

  /**
   * List webhooks for a community
   */
  async listWebhooks(communityId: string, filters?: {
    status?: WebhookStatus
    eventType?: string
  }) {
    const webhooks = await prisma.integrationWebhook.findMany({
      where: {
        communityId,
        ...(filters?.status && { status: filters.status }),
        ...(filters?.eventType && {
          events: {
            has: filters.eventType,
          },
        }),
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return webhooks
  }

  /**
   * Update webhook
   */
  async updateWebhook(webhookId: string, input: UpdateWebhookInput) {
    logger.info('Updating webhook', { webhookId })

    const existing = await prisma.integrationWebhook.findUnique({
      where: { id: webhookId },
    })

    if (!existing) {
      throw new NotFoundError('Webhook', webhookId)
    }

    // Validate URL if provided
    if (input.url) {
      try {
        new URL(input.url)
      } catch (error) {
        throw new ValidationError('Invalid webhook URL')
      }
    }

    const webhook = await prisma.integrationWebhook.update({
      where: { id: webhookId },
      data: {
        ...(input.name && { name: input.name }),
        ...(input.url && { url: input.url }),
        ...(input.secret !== undefined && { secret: input.secret }),
        ...(input.events && { events: input.events }),
        ...(input.status && { status: input.status }),
        ...(input.headers && { headers: input.headers }),
        ...(input.retryConfig && { retryConfig: input.retryConfig }),
      },
    })

    logger.info('Webhook updated successfully', { webhookId })

    return webhook
  }

  /**
   * Delete webhook
   */
  async deleteWebhook(webhookId: string) {
    logger.info('Deleting webhook', { webhookId })

    const webhook = await prisma.integrationWebhook.findUnique({
      where: { id: webhookId },
    })

    if (!webhook) {
      throw new NotFoundError('Webhook', webhookId)
    }

    await prisma.integrationWebhook.delete({
      where: { id: webhookId },
    })

    incrementCounter('webhooks_deleted_total', {
      community_id: webhook.communityId,
    })

    logger.info('Webhook deleted successfully', { webhookId })
  }

  /**
   * Deliver webhook (stub implementation)
   */
  async deliverWebhook(input: DeliverWebhookInput, attempt: number = 1) {
    const startTime = Date.now()

    logger.info('Delivering webhook', {
      webhookId: input.webhookId,
      eventType: input.eventType,
      attempt,
    })

    const webhook = await this.getWebhook(input.webhookId)

    // Check if webhook is active and should receive this event
    if (webhook.status !== WebhookStatus.active) {
      logger.warn('Webhook is not active', { webhookId: input.webhookId })
      return
    }

    if (!webhook.events.includes(input.eventType)) {
      logger.debug('Webhook not subscribed to this event', {
        webhookId: input.webhookId,
        eventType: input.eventType,
      })
      return
    }

    // Generate signature if secret is configured
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Webhook-Event': input.eventType,
      'X-Webhook-Delivery-Id': crypto.randomUUID(),
      ...((webhook.headers as Record<string, string>) || {}),
    }

    if (webhook.secret) {
      const signature = this.generateSignature(input.payload, webhook.secret)
      headers['X-Webhook-Signature'] = signature
    }

    // In a real implementation, this would make an HTTP POST request
    // For now, we'll simulate it
    const success = Math.random() > 0.1 // 90% success rate

    const delivery = await prisma.webhookDelivery.create({
      data: {
        webhookId: input.webhookId,
        eventId: input.eventId,
        eventType: input.eventType,
        payload: input.payload,
        responseStatus: success ? 200 : 500,
        responseBody: success ? 'OK' : 'Internal Server Error',
        attempt,
        success,
      },
    })

    const duration = Date.now() - startTime

    // Update webhook stats
    if (success) {
      await prisma.integrationWebhook.update({
        where: { id: input.webhookId },
        data: {
          lastSuccess: new Date(),
          failureCount: 0,
        },
      })

      incrementCounter('webhook_deliveries_total', {
        webhook_id: input.webhookId,
        success: 'true',
      })
    } else {
      await prisma.integrationWebhook.update({
        where: { id: input.webhookId },
        data: {
          lastFailure: new Date(),
          failureCount: { increment: 1 },
        },
      })

      incrementCounter('webhook_deliveries_total', {
        webhook_id: input.webhookId,
        success: 'false',
      })
    }

    recordHistogram('webhook_delivery_duration_ms', duration, {
      webhook_id: input.webhookId,
      success: success.toString(),
    })

    logger.info('Webhook delivery completed', {
      webhookId: input.webhookId,
      success,
      duration,
    })

    return delivery
  }

  /**
   * Generate HMAC signature for webhook payload
   */
  private generateSignature(payload: Record<string, unknown>, secret: string): string {
    const hmac = crypto.createHmac('sha256', secret)
    hmac.update(JSON.stringify(payload))
    return `sha256=${hmac.digest('hex')}`
  }

  /**
   * Get webhook delivery history
   */
  async getDeliveryHistory(webhookId: string, limit: number = 50) {
    const deliveries = await prisma.webhookDelivery.findMany({
      where: { webhookId },
      take: limit,
      orderBy: {
        deliveredAt: 'desc',
      },
    })

    return deliveries
  }

  /**
   * Get webhook statistics
   */
  async getWebhookStats(webhookId: string) {
    const [total, successful, failed, avgAttempts] = await Promise.all([
      prisma.webhookDelivery.count({
        where: { webhookId },
      }),
      prisma.webhookDelivery.count({
        where: { webhookId, success: true },
      }),
      prisma.webhookDelivery.count({
        where: { webhookId, success: false },
      }),
      prisma.webhookDelivery.aggregate({
        where: { webhookId },
        _avg: {
          attempt: true,
        },
      }),
    ])

    return {
      total,
      successful,
      failed,
      successRate: total > 0 ? (successful / total) * 100 : 0,
      avgAttempts: avgAttempts._avg.attempt || 0,
    }
  }
}

export const webhookService = new WebhookService()
