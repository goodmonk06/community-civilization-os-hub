/**
 * API Route: /api/communities/[slug]/modules/[moduleKey]/toggle
 * Handles toggling module status for a community
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { ModuleStatus } from '@prisma/client'

/**
 * POST /api/communities/[slug]/modules/[moduleKey]/toggle
 * Toggle a module's status for a community
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string; moduleKey: string } }
) {
  try {
    const { slug, moduleKey } = params

    // Find the community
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

    // Find the module definition
    const moduleDefinition = await prisma.moduleDefinition.findUnique({
      where: { key: moduleKey },
    })

    if (!moduleDefinition) {
      return NextResponse.json(
        {
          success: false,
          error: 'Module not found',
        },
        { status: 404 }
      )
    }

    // Find or create the community module
    const existingModule = await prisma.communityModule.findUnique({
      where: {
        communityId_moduleDefinitionId: {
          communityId: community.id,
          moduleDefinitionId: moduleDefinition.id,
        },
      },
    })

    let updatedModule

    if (existingModule) {
      // Toggle the status
      const newStatus: ModuleStatus =
        existingModule.status === 'enabled' ? 'disabled' : 'enabled'

      updatedModule = await prisma.communityModule.update({
        where: { id: existingModule.id },
        data: { status: newStatus },
        include: {
          moduleDefinition: true,
        },
      })
    } else {
      // Create with enabled status
      updatedModule = await prisma.communityModule.create({
        data: {
          communityId: community.id,
          moduleDefinitionId: moduleDefinition.id,
          status: 'enabled',
        },
        include: {
          moduleDefinition: true,
        },
      })
    }

    return NextResponse.json({
      success: true,
      data: updatedModule,
      message: `Module ${updatedModule.status === 'enabled' ? 'enabled' : 'disabled'} successfully`,
    })
  } catch (error) {
    console.error('Error toggling module:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to toggle module',
      },
      { status: 500 }
    )
  }
}
