/**
 * API Route: /api/communities/[slug]/modules
 * Handles listing modules for a community
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/**
 * GET /api/communities/[slug]/modules
 * List all modules for a community
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params

    // First, find the community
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

    // Get all module definitions with their status for this community
    const modules = await prisma.communityModule.findMany({
      where: {
        communityId: community.id,
      },
      include: {
        moduleDefinition: true,
      },
      orderBy: {
        moduleDefinition: {
          name: 'asc',
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: modules,
    })
  } catch (error) {
    console.error('Error fetching community modules:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch community modules',
      },
      { status: 500 }
    )
  }
}
