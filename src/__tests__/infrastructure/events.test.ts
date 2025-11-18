/**
 * Tests for Event System
 */

import { EventEmitter } from '@/lib/events/emitter'
import { EventTypes } from '@/lib/events/types'

describe('EventEmitter', () => {
  let emitter: EventEmitter

  beforeEach(() => {
    emitter = new EventEmitter()
  })

  afterEach(() => {
    emitter.removeAllListeners()
  })

  describe('on and emit', () => {
    it('should emit and handle events', async () => {
      const handler = jest.fn()

      emitter.on(EventTypes.COMMUNITY_CREATED, handler)

      await emitter.emit(EventTypes.COMMUNITY_CREATED, {
        communityId: 'comm-1',
        slug: 'test',
        name: 'Test Community',
      })

      expect(handler).toHaveBeenCalledTimes(1)
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: EventTypes.COMMUNITY_CREATED,
          payload: expect.objectContaining({
            communityId: 'comm-1',
          }),
        })
      )
    })

    it('should handle multiple listeners for same event', async () => {
      const handler1 = jest.fn()
      const handler2 = jest.fn()

      emitter.on(EventTypes.MODULE_TOGGLED, handler1)
      emitter.on(EventTypes.MODULE_TOGGLED, handler2)

      await emitter.emit(EventTypes.MODULE_TOGGLED, {
        communityId: 'comm-1',
        moduleKey: 'test-module',
        moduleId: 'mod-1',
        status: 'enabled',
        previousStatus: 'disabled',
      })

      expect(handler1).toHaveBeenCalledTimes(1)
      expect(handler2).toHaveBeenCalledTimes(1)
    })

    it('should support wildcard listeners', async () => {
      const wildcardHandler = jest.fn()

      emitter.onAll(wildcardHandler)

      await emitter.emit(EventTypes.COMMUNITY_CREATED, { communityId: 'comm-1' })
      await emitter.emit(EventTypes.MODULE_TOGGLED, { moduleKey: 'test' })

      expect(wildcardHandler).toHaveBeenCalledTimes(2)
    })
  })

  describe('once', () => {
    it('should fire handler only once', async () => {
      const handler = jest.fn()

      emitter.once(EventTypes.MEMBER_JOINED, handler)

      await emitter.emit(EventTypes.MEMBER_JOINED, { memberId: 'member-1' })
      await emitter.emit(EventTypes.MEMBER_JOINED, { memberId: 'member-2' })

      expect(handler).toHaveBeenCalledTimes(1)
    })
  })

  describe('off', () => {
    it('should unsubscribe from events', async () => {
      const handler = jest.fn()

      emitter.on(EventTypes.COMMUNITY_UPDATED, handler)
      emitter.off(EventTypes.COMMUNITY_UPDATED, handler)

      await emitter.emit(EventTypes.COMMUNITY_UPDATED, { communityId: 'comm-1' })

      expect(handler).not.toHaveBeenCalled()
    })

    it('should return unsubscribe function', async () => {
      const handler = jest.fn()

      const unsubscribe = emitter.on(EventTypes.COMMUNITY_UPDATED, handler)
      unsubscribe()

      await emitter.emit(EventTypes.COMMUNITY_UPDATED, { communityId: 'comm-1' })

      expect(handler).not.toHaveBeenCalled()
    })
  })

  describe('error handling', () => {
    it('should continue executing other handlers if one throws', async () => {
      const throwingHandler = jest.fn(() => {
        throw new Error('Handler error')
      })
      const normalHandler = jest.fn()

      emitter.on(EventTypes.COMMUNITY_CREATED, throwingHandler)
      emitter.on(EventTypes.COMMUNITY_CREATED, normalHandler)

      await emitter.emit(EventTypes.COMMUNITY_CREATED, { communityId: 'comm-1' })

      expect(throwingHandler).toHaveBeenCalledTimes(1)
      expect(normalHandler).toHaveBeenCalledTimes(1)
    })
  })

  describe('listenerCount', () => {
    it('should return correct number of listeners', () => {
      const handler1 = jest.fn()
      const handler2 = jest.fn()

      expect(emitter.listenerCount(EventTypes.MODULE_TOGGLED)).toBe(0)

      emitter.on(EventTypes.MODULE_TOGGLED, handler1)
      expect(emitter.listenerCount(EventTypes.MODULE_TOGGLED)).toBe(1)

      emitter.on(EventTypes.MODULE_TOGGLED, handler2)
      expect(emitter.listenerCount(EventTypes.MODULE_TOGGLED)).toBe(2)
    })
  })
})
