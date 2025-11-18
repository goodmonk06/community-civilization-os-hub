/**
 * Tests for Member Service
 */

import { memberService } from '@/lib/services'
import { prisma } from '@/lib/db'
import { NotFoundError, ConflictError } from '@/lib/errors'

// Mock Prisma
jest.mock('@/lib/db', () => ({
  prisma: {
    community: {
      findUnique: jest.fn(),
    },
    communityMember: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
  },
}))

// Mock event emitter
jest.mock('@/lib/events', () => ({
  eventEmitter: {
    emit: jest.fn(),
  },
  EventTypes: {
    MEMBER_JOINED: 'member.joined',
    MEMBER_ROLE_CHANGED: 'member.role.changed',
    MEMBER_REMOVED: 'member.removed',
  },
}))

// Mock metrics
jest.mock('@/lib/metrics', () => ({
  incrementCounter: jest.fn(),
}))

describe('MemberService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('addMember', () => {
    it('should add a member to a community', async () => {
      const community = { id: 'comm-1', slug: 'test-community' }
      const memberData = {
        communityId: 'comm-1',
        email: 'test@example.com',
        name: 'Test User',
      }

      ;(prisma.community.findUnique as jest.Mock).mockResolvedValue(community)
      ;(prisma.communityMember.findUnique as jest.Mock).mockResolvedValue(null)
      ;(prisma.communityMember.create as jest.Mock).mockResolvedValue({
        id: 'member-1',
        ...memberData,
        role: 'member',
        status: 'active',
        community,
      })

      const result = await memberService.addMember(memberData)

      expect(result).toBeDefined()
      expect(result.email).toBe(memberData.email)
      expect(prisma.communityMember.create).toHaveBeenCalled()
    })

    it('should throw NotFoundError if community does not exist', async () => {
      ;(prisma.community.findUnique as jest.Mock).mockResolvedValue(null)

      await expect(
        memberService.addMember({
          communityId: 'invalid',
          email: 'test@example.com',
        })
      ).rejects.toThrow(NotFoundError)
    })

    it('should throw ConflictError if member already exists', async () => {
      const community = { id: 'comm-1', slug: 'test-community' }
      const existingMember = { id: 'member-1', email: 'test@example.com' }

      ;(prisma.community.findUnique as jest.Mock).mockResolvedValue(community)
      ;(prisma.communityMember.findUnique as jest.Mock).mockResolvedValue(existingMember)

      await expect(
        memberService.addMember({
          communityId: 'comm-1',
          email: 'test@example.com',
        })
      ).rejects.toThrow(ConflictError)
    })
  })

  describe('listMembers', () => {
    it('should list members with filters', async () => {
      const members = [
        { id: 'member-1', email: 'user1@example.com', role: 'admin' },
        { id: 'member-2', email: 'user2@example.com', role: 'member' },
      ]

      ;(prisma.communityMember.findMany as jest.Mock).mockResolvedValue(members)

      const result = await memberService.listMembers('comm-1', {
        role: 'admin',
        limit: 10,
      })

      expect(result).toHaveLength(2)
      expect(prisma.communityMember.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            communityId: 'comm-1',
            role: 'admin',
          }),
        })
      )
    })
  })

  describe('updateMember', () => {
    it('should update member details', async () => {
      const existing = { id: 'member-1', role: 'member', communityId: 'comm-1' }
      const updated = { ...existing, name: 'Updated Name' }

      ;(prisma.communityMember.findUnique as jest.Mock).mockResolvedValue(existing)
      ;(prisma.communityMember.update as jest.Mock).mockResolvedValue(updated)

      const result = await memberService.updateMember('member-1', {
        name: 'Updated Name',
      })

      expect(result.name).toBe('Updated Name')
      expect(prisma.communityMember.update).toHaveBeenCalled()
    })
  })

  describe('getMemberStats', () => {
    it('should return member statistics', async () => {
      ;(prisma.communityMember.count as jest.Mock).mockResolvedValue(10)
      ;(prisma.communityMember.groupBy as jest.Mock)
        .mockResolvedValueOnce([
          { role: 'admin', _count: 2 },
          { role: 'member', _count: 8 },
        ])
        .mockResolvedValueOnce([{ status: 'active', _count: 10 }])

      const stats = await memberService.getMemberStats('comm-1')

      expect(stats.total).toBe(10)
      expect(stats.byRole).toHaveProperty('admin')
      expect(stats.byRole).toHaveProperty('member')
      expect(stats.byStatus).toHaveProperty('active')
    })
  })
})
