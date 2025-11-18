/**
 * Module Event Service
 * Handles event logging and retrieval
 */

import { prisma } from '../db'
import { EventSeverity } from '@prisma/client'
import { NotFoundError } from '../errors'
import { logger } from '../logger'
import { incrementCounter } from '../metrics'

export interface CreateEventInput {
  communityId: string
  moduleDefinitionId?: string
  eventType: string
  eventData: Record<string, unknown>
  severity?: EventSeverity
  source: string
}

export interface EventFilters {
  eventType?: string
  severity?: EventSeverity
  moduleDefinitionId?: string
  fromTimestamp?: Date
  toTimestamp?: Date
  limit?: number
  offset?: number
}

export class EventService {
  /**
   * Log a module event
   */
  async logEvent(input: CreateEventInput) {
    logger.debug('Logging module event', {
      eventType: input.eventType,
      communityId: input.communityId,
    })

    const event = await prisma.moduleEvent.create({
      data: {
        communityId: input.communityId,
        moduleDefinitionId: input.moduleDefinitionId,
        eventType: input.eventType,
        eventData: input.eventData,
        severity: input.severity || EventSeverity.info,
        source: input.source,
      },
    })

    incrementCounter('module_events_logged_total', {
      community_id: input.communityId,
      event_type: input.eventType,
      severity: event.severity,
    })

    return event
  }

  /**
   * Get event by ID
   */
  async getEvent(eventId: string) {
    const event = await prisma.moduleEvent.findUnique({
      where: { id: eventId },
      include: {
        community: true,
      },
    })

    if (!event) {
      throw new NotFoundError('Event', eventId)
    }

    return event
  }

  /**
   * List events for a community
   */
  async listEvents(communityId: string, filters?: EventFilters) {
    const events = await prisma.moduleEvent.findMany({
      where: {
        communityId,
        ...(filters?.eventType && { eventType: filters.eventType }),
        ...(filters?.severity && { severity: filters.severity }),
        ...(filters?.moduleDefinitionId && {
          moduleDefinitionId: filters.moduleDefinitionId,
        }),
        ...(filters?.fromTimestamp || filters?.toTimestamp
          ? {
              timestamp: {
                ...(filters.fromTimestamp && { gte: filters.fromTimestamp }),
                ...(filters.toTimestamp && { lte: filters.toTimestamp }),
              },
            }
          : {}),
      },
      take: filters?.limit || 100,
      skip: filters?.offset || 0,
      orderBy: {
        timestamp: 'desc',
      },
    })

    return events
  }

  /**
   * Get event statistics for a community
   */
  async getEventStats(communityId: string, timeRange?: { from: Date; to: Date }) {
    const where = {
      communityId,
      ...(timeRange && {
        timestamp: {
          gte: timeRange.from,
          lte: timeRange.to,
        },
      }),
    }

    const [total, bySeverity, byType] = await Promise.all([
      prisma.moduleEvent.count({ where }),
      prisma.moduleEvent.groupBy({
        by: ['severity'],
        where,
        _count: true,
      }),
      prisma.moduleEvent.groupBy({
        by: ['eventType'],
        where,
        _count: true,
        take: 10,
        orderBy: {
          _count: {
            eventType: 'desc',
          },
        },
      }),
    ])

    return {
      total,
      bySeverity: bySeverity.reduce((acc, item) => {
        acc[item.severity] = item._count
        return acc
      }, {} as Record<string, number>),
      topEventTypes: byType.map((item) => ({
        eventType: item.eventType,
        count: item._count,
      })),
    }
  }

  /**
   * Delete old events (cleanup)
   */
  async deleteOldEvents(olderThan: Date) {
    logger.info('Deleting old events', { olderThan })

    const result = await prisma.moduleEvent.deleteMany({
      where: {
        timestamp: {
          lt: olderThan,
        },
      },
    })

    logger.info(`Deleted ${result.count} old events`)

    return result.count
  }

  /**
   * Get recent critical events
   */
  async getRecentCriticalEvents(communityId: string, limit: number = 10) {
    const events = await prisma.moduleEvent.findMany({
      where: {
        communityId,
        severity: {
          in: [EventSeverity.error, EventSeverity.critical],
        },
      },
      take: limit,
      orderBy: {
        timestamp: 'desc',
      },
    })

    return events
  }
}

export const eventService = new EventService()
