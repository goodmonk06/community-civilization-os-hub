/**
 * Community Member Service
 * Handles member management operations
 */

import { prisma } from '../db'
import { CommunityRole, MemberStatus } from '@prisma/client'
import { NotFoundError, ConflictError, ValidationError } from '../errors'
import { logger } from '../logger'
import { eventEmitter, EventTypes } from '../events'
import { incrementCounter } from '../metrics'

export interface CreateMemberInput {
  communityId: string
  email: string
  name?: string
  role?: CommunityRole
  metadata?: Record<string, unknown>
}

export interface UpdateMemberInput {
  name?: string
  role?: CommunityRole
  status?: MemberStatus
  metadata?: Record<string, unknown>
}

export class MemberService {
  /**
   * Add a member to a community
   */
  async addMember(input: CreateMemberInput) {
    logger.info('Adding member to community', {
      communityId: input.communityId,
      email: input.email,
    })

    // Check if community exists
    const community = await prisma.community.findUnique({
      where: { id: input.communityId },
    })

    if (!community) {
      throw new NotFoundError('Community', input.communityId)
    }

    // Check if member already exists
    const existing = await prisma.communityMember.findUnique({
      where: {
        communityId_email: {
          communityId: input.communityId,
          email: input.email,
        },
      },
    })

    if (existing) {
      throw new ConflictError('Member already exists in this community')
    }

    // Create member
    const member = await prisma.communityMember.create({
      data: {
        communityId: input.communityId,
        email: input.email,
        name: input.name,
        role: input.role || CommunityRole.member,
        status: MemberStatus.active,
        metadata: input.metadata || {},
      },
      include: {
        community: true,
      },
    })

    // Emit event
    await eventEmitter.emit(EventTypes.MEMBER_JOINED, {
      communityId: member.communityId,
      memberId: member.id,
      email: member.email,
      role: member.role,
    })

    incrementCounter('community_members_added_total', {
      community_id: input.communityId,
      role: member.role,
    })

    logger.info('Member added successfully', {
      memberId: member.id,
      communityId: member.communityId,
    })

    return member
  }

  /**
   * Get member by ID
   */
  async getMember(memberId: string) {
    const member = await prisma.communityMember.findUnique({
      where: { id: memberId },
      include: {
        community: true,
      },
    })

    if (!member) {
      throw new NotFoundError('Member', memberId)
    }

    return member
  }

  /**
   * List members of a community
   */
  async listMembers(communityId: string, filters?: {
    role?: CommunityRole
    status?: MemberStatus
    limit?: number
    offset?: number
  }) {
    const members = await prisma.communityMember.findMany({
      where: {
        communityId,
        ...(filters?.role && { role: filters.role }),
        ...(filters?.status && { status: filters.status }),
      },
      take: filters?.limit || 100,
      skip: filters?.offset || 0,
      orderBy: {
        joinedAt: 'desc',
      },
    })

    return members
  }

  /**
   * Update member
   */
  async updateMember(memberId: string, input: UpdateMemberInput) {
    logger.info('Updating member', { memberId })

    const existing = await prisma.communityMember.findUnique({
      where: { id: memberId },
    })

    if (!existing) {
      throw new NotFoundError('Member', memberId)
    }

    const roleChanged = input.role && input.role !== existing.role

    const member = await prisma.communityMember.update({
      where: { id: memberId },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.role && { role: input.role }),
        ...(input.status && { status: input.status }),
        ...(input.metadata && { metadata: input.metadata }),
      },
      include: {
        community: true,
      },
    })

    // Emit role change event if applicable
    if (roleChanged) {
      await eventEmitter.emit(EventTypes.MEMBER_ROLE_CHANGED, {
        communityId: member.communityId,
        memberId: member.id,
        previousRole: existing.role,
        newRole: member.role,
      })
    }

    incrementCounter('community_members_updated_total', {
      community_id: member.communityId,
    })

    logger.info('Member updated successfully', { memberId })

    return member
  }

  /**
   * Remove member from community
   */
  async removeMember(memberId: string) {
    logger.info('Removing member', { memberId })

    const member = await prisma.communityMember.findUnique({
      where: { id: memberId },
    })

    if (!member) {
      throw new NotFoundError('Member', memberId)
    }

    await prisma.communityMember.delete({
      where: { id: memberId },
    })

    // Emit event
    await eventEmitter.emit(EventTypes.MEMBER_REMOVED, {
      communityId: member.communityId,
      memberId: member.id,
      email: member.email,
    })

    incrementCounter('community_members_removed_total', {
      community_id: member.communityId,
    })

    logger.info('Member removed successfully', { memberId })
  }

  /**
   * Get member statistics for a community
   */
  async getMemberStats(communityId: string) {
    const [total, byRole, byStatus] = await Promise.all([
      prisma.communityMember.count({
        where: { communityId },
      }),
      prisma.communityMember.groupBy({
        by: ['role'],
        where: { communityId },
        _count: true,
      }),
      prisma.communityMember.groupBy({
        by: ['status'],
        where: { communityId },
        _count: true,
      }),
    ])

    return {
      total,
      byRole: byRole.reduce((acc, item) => {
        acc[item.role] = item._count
        return acc
      }, {} as Record<string, number>),
      byStatus: byStatus.reduce((acc, item) => {
        acc[item.status] = item._count
        return acc
      }, {} as Record<string, number>),
    }
  }
}

export const memberService = new MemberService()
