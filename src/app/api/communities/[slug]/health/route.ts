/**
 * API Route: /api/communities/[slug]/health
 * Handles fetching aggregated health metrics for a community
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getModuleClient } from '@/lib/modules'

/**
 * GET /api/communities/[slug]/health
 * Get aggregated health metrics for a community
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params

    // Find the community
    const community = await prisma.community.findUnique({
      where: { slug },
      include: {
        modules: {
          where: {
            status: 'enabled',
          },
          include: {
            moduleDefinition: true,
          },
        },
        healthSnapshots: {
          orderBy: {
            takenAt: 'desc',
          },
          take: 1,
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

    // Fetch health from all enabled modules
    const moduleHealthPromises = community.modules.map(async (communityModule) => {
      const client = getModuleClient(communityModule.moduleDefinition.key)

      if (!client) {
        return {
          moduleKey: communityModule.moduleDefinition.key,
          moduleName: communityModule.moduleDefinition.name,
          status: 'unknown' as const,
          error: 'Client not available',
        }
      }

      try {
        const health = await client.getHealth(community.id)
        return {
          moduleKey: communityModule.moduleDefinition.key,
          moduleName: communityModule.moduleDefinition.name,
          ...health,
        }
      } catch (error) {
        return {
          moduleKey: communityModule.moduleDefinition.key,
          moduleName: communityModule.moduleDefinition.name,
          status: 'down' as const,
          error: error instanceof Error ? error.message : 'Unknown error',
        }
      }
    })

    const moduleHealths = await Promise.all(moduleHealthPromises)

    // Calculate overall health score
    const healthyCount = moduleHealths.filter(h => h.status === 'healthy').length
    const totalCount = moduleHealths.length
    const overallHealthScore = totalCount > 0 ? (healthyCount / totalCount) * 100 : 100

    // Optionally save this snapshot
    const saveSnapshot = request.nextUrl.searchParams.get('save') === 'true'
    if (saveSnapshot) {
      await prisma.healthSnapshot.create({
        data: {
          communityId: community.id,
          source: 'external',
          metricsJson: {
            overallHealthScore,
            moduleHealths,
            timestamp: new Date().toISOString(),
          },
        },
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        communityId: community.id,
        communitySlug: community.slug,
        communityName: community.name,
        overallHealthScore,
        moduleHealths,
        enabledModulesCount: community.modules.length,
        timestamp: new Date().toISOString(),
        latestSnapshot: community.healthSnapshots[0] || null,
      },
    })
  } catch (error) {
    console.error('Error fetching community health:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch community health',
      },
      { status: 500 }
    )
  }
}
