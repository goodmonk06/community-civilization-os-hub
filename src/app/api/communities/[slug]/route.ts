/**
 * API Route: /api/communities/[slug]
 * Handles fetching a specific community
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/**
 * GET /api/communities/[slug]
 * Get a specific community by slug
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params

    const community = await prisma.community.findUnique({
      where: { slug },
      include: {
        modules: {
          include: {
            moduleDefinition: true,
          },
        },
        healthSnapshots: {
          orderBy: {
            takenAt: 'desc',
          },
          take: 10,
        },
        _count: {
          select: {
            modules: true,
            healthSnapshots: true,
          },
        },
      },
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

    return NextResponse.json({
      success: true,
      data: community,
    })
  } catch (error) {
    console.error('Error fetching community:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch community',
      },
      { status: 500 }
    )
  }
}
