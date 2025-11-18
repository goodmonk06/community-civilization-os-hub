/**
 * API Route: /api/communities/[slug]/events
 * Handles module event operations
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { eventService } from '@/lib/services'
import { formatErrorResponse, getStatusCode } from '@/lib/errors'
import { logger } from '@/lib/logger'

/**
 * GET /api/communities/[slug]/events
 * List events for a community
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
    const eventType = searchParams.get('eventType') || undefined
    const severity = searchParams.get('severity') as any
    const moduleDefinitionId = searchParams.get('moduleId') || undefined
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    const fromTimestamp = searchParams.get('from')
      ? new Date(searchParams.get('from')!)
      : undefined
    const toTimestamp = searchParams.get('to')
      ? new Date(searchParams.get('to')!)
      : undefined

    const events = await eventService.listEvents(community.id, {
      eventType,
      severity,
      moduleDefinitionId,
      fromTimestamp,
      toTimestamp,
      limit,
      offset,
    })

    // Get statistics
    const stats = await eventService.getEventStats(community.id,
      fromTimestamp && toTimestamp
        ? { from: fromTimestamp, to: toTimestamp }
        : undefined
    )

    return NextResponse.json({
      success: true,
      data: {
        events,
        stats,
      },
    })
  } catch (error) {
    logger.error('Error fetching community events', error as Error)
    const errorResponse = formatErrorResponse(error)
    return NextResponse.json(errorResponse, { status: getStatusCode(error) })
  }
}
