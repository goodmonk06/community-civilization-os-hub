/**
 * Event emitter for domain events
 * Simple pub/sub system for application-wide event handling
 */

import { DomainEvent, EventType } from './types'
import { logger } from '../logger'
import { incrementCounter } from '../metrics'

export type EventHandler<T = unknown> = (event: DomainEvent<T>) => void | Promise<void>

class EventEmitter {
  private handlers: Map<string, Set<EventHandler>> = new Map()
  private wildcard Handler: Set<EventHandler<unknown>> = new Set()

  /**
   * Subscribe to a specific event type
   */
  on<T = unknown>(eventType: EventType | string, handler: EventHandler<T>): () => void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set())
    }

    this.handlers.get(eventType)!.add(handler as EventHandler)

    // Return unsubscribe function
    return () => {
      this.handlers.get(eventType)?.delete(handler as EventHandler)
    }
  }

  /**
   * Subscribe to all events
   */
  onAll(handler: EventHandler<unknown>): () => void {
    this.wildcardHandler.add(handler)

    return () => {
      this.wildcardHandler.delete(handler)
    }
  }

  /**
   * Subscribe to an event that fires only once
   */
  once<T = unknown>(eventType: EventType | string, handler: EventHandler<T>): void {
    const wrappedHandler: EventHandler<T> = async (event) => {
      await handler(event)
      this.off(eventType, wrappedHandler)
    }

    this.on(eventType, wrappedHandler)
  }

  /**
   * Unsubscribe from an event
   */
  off<T = unknown>(eventType: EventType | string, handler: EventHandler<T>): void {
    this.handlers.get(eventType)?.delete(handler as EventHandler)
  }

  /**
   * Emit an event
   */
  async emit<T = unknown>(eventType: EventType | string, payload: T, metadata?: DomainEvent['metadata']): Promise<void> {
    const event: DomainEvent<T> = {
      type: eventType,
      payload,
      timestamp: new Date(),
      metadata,
    }

    logger.debug('Event emitted', {
      eventType,
      payload: typeof payload === 'object' ? JSON.stringify(payload) : payload,
      metadata,
    })

    incrementCounter('events_emitted_total', { event_type: eventType })

    // Execute type-specific handlers
    const typeHandlers = this.handlers.get(eventType)
    if (typeHandlers) {
      for (const handler of typeHandlers) {
        try {
          await handler(event)
        } catch (error) {
          logger.error(`Error in event handler for ${eventType}`, error as Error)
          incrementCounter('events_handler_errors_total', { event_type: eventType })
        }
      }
    }

    // Execute wildcard handlers
    for (const handler of this.wildcardHandler) {
      try {
        await handler(event)
      } catch (error) {
        logger.error(`Error in wildcard event handler for ${eventType}`, error as Error)
        incrementCounter('events_handler_errors_total', { event_type: 'wildcard' })
      }
    }
  }

  /**
   * Get count of handlers for a specific event
   */
  listenerCount(eventType: EventType | string): number {
    return this.handlers.get(eventType)?.size || 0
  }

  /**
   * Remove all listeners
   */
  removeAllListeners(eventType?: EventType | string): void {
    if (eventType) {
      this.handlers.delete(eventType)
    } else {
      this.handlers.clear()
      this.wildcardHandler.clear()
    }
  }
}

// Export singleton instance
export const eventEmitter = new EventEmitter()

// Export class for custom instances
export { EventEmitter }
