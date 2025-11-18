/**
 * API Route: /api/communities/[slug]/members
 * Handles community member operations
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { memberService } from '@/lib/services'
import { formatErrorResponse, getStatusCode } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { z } from 'zod'

// Validation schema
const createMemberSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  role: z.enum(['owner', 'admin', 'moderator', 'member', 'guest']).optional(),
  metadata: z.record(z.unknown()).optional(),
})

/**
 * GET /api/communities/[slug]/members
 * List members of a community
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params
    const { searchParams } = request.nextUrl

    // Find community
    const community = await prisma.community.findUnique({
      where: { slug },
    })

    if (!community) {
      return NextResponse.json(
        {
          success: false,
          error: 'Community not found',
        },
        { status: 404 }
      )
    }

    // Parse filters
    const role = searchParams.get('role') as any
    const status = searchParams.get('status') as any
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    const members = await memberService.listMembers(community.id, {
      role,
      status,
      limit,
      offset,
    })

    return NextResponse.json({
      success: true,
      data: members,
    })
  } catch (error) {
    logger.error('Error fetching community members', error as Error)
    const errorResponse = formatErrorResponse(error)
    return NextResponse.json(errorResponse, { status: getStatusCode(error) })
  }
}

/**
 * POST /api/communities/[slug]/members
 * Add a member to the community
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params
    const body = await request.json()

    // Validate input
    const validationResult = createMemberSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          details: validationResult.error.issues,
        },
        { status: 400 }
      )
    }

    // Find community
    const community = await prisma.community.findUnique({
      where: { slug },
    })

    if (!community) {
      return NextResponse.json(
        {
          success: false,
          error: 'Community not found',
        },
        { status: 404 }
      )
    }

    const member = await memberService.addMember({
      communityId: community.id,
      ...validationResult.data,
    })

    return NextResponse.json(
      {
        success: true,
        data: member,
      },
      { status: 201 }
    )
  } catch (error) {
    logger.error('Error adding community member', error as Error)
    const errorResponse = formatErrorResponse(error)
    return NextResponse.json(errorResponse, { status: getStatusCode(error) })
  }
}
