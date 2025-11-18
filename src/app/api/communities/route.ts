/**
 * API Route: /api/communities
 * Handles listing and creating communities
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

// Validation schema for creating a community
const createCommunitySchema = z.object({
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(100),
  description: z.string().optional(),
})

/**
 * GET /api/communities
 * List all communities
 */
export async function GET() {
  try {
    const communities = await prisma.community.findMany({
      include: {
        modules: {
          include: {
            moduleDefinition: true,
          },
        },
        _count: {
          select: {
            modules: true,
            healthSnapshots: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Calculate enabled modules count for each community
    const enrichedCommunities = communities.map(community => ({
      ...community,
      enabledModulesCount: community.modules.filter(m => m.status === 'enabled').length,
    }))

    return NextResponse.json({
      success: true,
      data: enrichedCommunities,
    })
  } catch (error) {
    console.error('Error fetching communities:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch communities',
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/communities
 * Create a new community
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const validationResult = createCommunitySchema.safeParse(body)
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

    const { slug, name, description } = validationResult.data

    // Check if slug already exists
    const existing = await prisma.community.findUnique({
      where: { slug },
    })

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: 'A community with this slug already exists',
        },
        { status: 409 }
      )
    }

    // Create the community
    const community = await prisma.community.create({
      data: {
        slug,
        name,
        description,
      },
    })

    return NextResponse.json(
      {
        success: true,
        data: community,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating community:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to create community',
      },
      { status: 500 }
    )
  }
}
