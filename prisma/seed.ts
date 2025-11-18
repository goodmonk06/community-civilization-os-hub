/**
 * Database seed script
 * Populates the database with sample communities, modules, and health snapshots
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Clear existing data (in development)
  console.log('Clearing existing data...')
  await prisma.healthSnapshot.deleteMany()
  await prisma.communityModule.deleteMany()
  await prisma.moduleDefinition.deleteMany()
  await prisma.community.deleteMany()

  // ============================================================================
  // 1. Create Module Definitions
  // ============================================================================
  console.log('Creating module definitions...')

  const moduleDefinitions = await Promise.all([
    prisma.moduleDefinition.create({
      data: {
        key: 'gamification-loyalty-engine',
        name: 'Gamification & Loyalty Engine',
        description:
          'Manages points, quests, achievements, and reward systems to drive member engagement',
        category: 'engagement',
        docsUrl: 'https://docs.example.com/modules/gamification',
      },
    }),
    prisma.moduleDefinition.create({
      data: {
        key: 'unified-notification-hub',
        name: 'Unified Notification Hub',
        description:
          'Multi-channel notification delivery system supporting email, SMS, push, and in-app messages',
        category: 'communication',
        docsUrl: 'https://docs.example.com/modules/notifications',
      },
    }),
    prisma.moduleDefinition.create({
      data: {
        key: 'org-knowledge-graph-hub',
        name: 'Organization Knowledge Graph Hub',
        description:
          'Semantic knowledge management system that maps relationships and insights across the organization',
        category: 'knowledge',
        docsUrl: 'https://docs.example.com/modules/knowledge-graph',
      },
    }),
    prisma.moduleDefinition.create({
      data: {
        key: 'member-soul-profile-registry',
        name: 'Member Soul Profile Registry',
        description:
          'Deep member profiling system capturing values, dimensions, and spiritual growth metrics',
        category: 'member-experience',
        docsUrl: 'https://docs.example.com/modules/soul-profiles',
      },
    }),
    prisma.moduleDefinition.create({
      data: {
        key: 'retreat-planner-engine',
        name: 'Retreat Planner Engine',
        description:
          'End-to-end retreat planning and logistics management system',
        category: 'operations',
        docsUrl: 'https://docs.example.com/modules/retreat-planner',
      },
    }),
    prisma.moduleDefinition.create({
      data: {
        key: 'ai-mentor-network',
        name: 'AI Mentor Network',
        description:
          'Personalized AI coaching and mentorship system for member development',
        category: 'member-experience',
        docsUrl: 'https://docs.example.com/modules/ai-mentors',
      },
    }),
  ])

  console.log(`✓ Created ${moduleDefinitions.length} module definitions`)

  // ============================================================================
  // 2. Create Communities
  // ============================================================================
  console.log('Creating communities...')

  const innerCircle = await prisma.community.create({
    data: {
      slug: 'inner-circle-alpha',
      name: 'Inner Circle Alpha',
      description:
        'Elite spiritual community focused on consciousness expansion and transformative leadership',
    },
  })

  const spiritualEmpire = await prisma.community.create({
    data: {
      slug: 'spiritual-empire-beta',
      name: 'Spiritual Empire Beta',
      description:
        'Global network of awakened souls building regenerative systems and conscious businesses',
    },
  })

  const cosmiccollective = await prisma.community.create({
    data: {
      slug: 'cosmic-collective',
      name: 'Cosmic Collective',
      description:
        'Experimental community exploring the intersection of technology, spirituality, and collective intelligence',
    },
  })

  console.log(`✓ Created 3 communities`)

  // ============================================================================
  // 3. Link Modules to Communities
  // ============================================================================
  console.log('Linking modules to communities...')

  // Inner Circle Alpha - Full stack enabled
  await Promise.all([
    prisma.communityModule.create({
      data: {
        communityId: innerCircle.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'gamification-loyalty-engine')!.id,
        status: 'enabled',
        configJson: {
          pointsMultiplier: 1.5,
          questsDifficulty: 'advanced',
        },
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: innerCircle.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'unified-notification-hub')!.id,
        status: 'enabled',
        configJson: {
          channels: ['email', 'sms', 'push'],
          timezone: 'America/Los_Angeles',
        },
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: innerCircle.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'org-knowledge-graph-hub')!.id,
        status: 'enabled',
        configJson: {
          ontologyVersion: '2.0',
        },
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: innerCircle.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'member-soul-profile-registry')!.id,
        status: 'enabled',
        configJson: {
          dimensionsEnabled: ['consciousness', 'purpose', 'embodiment'],
        },
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: innerCircle.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'ai-mentor-network')!.id,
        status: 'enabled',
      },
    }),
  ])

  // Spiritual Empire Beta - Mix of enabled/disabled
  await Promise.all([
    prisma.communityModule.create({
      data: {
        communityId: spiritualEmpire.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'gamification-loyalty-engine')!.id,
        status: 'enabled',
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: spiritualEmpire.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'unified-notification-hub')!.id,
        status: 'enabled',
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: spiritualEmpire.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'retreat-planner-engine')!.id,
        status: 'enabled',
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: spiritualEmpire.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'org-knowledge-graph-hub')!.id,
        status: 'disabled',
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: spiritualEmpire.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'member-soul-profile-registry')!.id,
        status: 'disabled',
      },
    }),
  ])

  // Cosmic Collective - Minimal setup
  await Promise.all([
    prisma.communityModule.create({
      data: {
        communityId: cosmiccollective.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'unified-notification-hub')!.id,
        status: 'enabled',
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: cosmiccollective.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'ai-mentor-network')!.id,
        status: 'enabled',
      },
    }),
    prisma.communityModule.create({
      data: {
        communityId: cosmiccollective.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'gamification-loyalty-engine')!.id,
        status: 'disabled',
      },
    }),
  ])

  console.log('✓ Linked modules to communities')

  // ============================================================================
  // 4. Create Health Snapshots
  // ============================================================================
  console.log('Creating health snapshots...')

  const now = new Date()
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

  await Promise.all([
    // Inner Circle - recent healthy snapshot
    prisma.healthSnapshot.create({
      data: {
        communityId: innerCircle.id,
        source: 'stub',
        takenAt: oneHourAgo,
        metricsJson: {
          overallHealthScore: 94.5,
          totalModules: 5,
          healthyModules: 5,
          degradedModules: 0,
          downModules: 0,
        },
      },
    }),
    prisma.healthSnapshot.create({
      data: {
        communityId: innerCircle.id,
        source: 'stub',
        takenAt: oneDayAgo,
        metricsJson: {
          overallHealthScore: 92.1,
          totalModules: 5,
          healthyModules: 4,
          degradedModules: 1,
          downModules: 0,
        },
      },
    }),
    // Spiritual Empire - mixed health
    prisma.healthSnapshot.create({
      data: {
        communityId: spiritualEmpire.id,
        source: 'stub',
        takenAt: oneHourAgo,
        metricsJson: {
          overallHealthScore: 88.3,
          totalModules: 3,
          healthyModules: 2,
          degradedModules: 1,
          downModules: 0,
        },
      },
    }),
    // Cosmic Collective - newer, less data
    prisma.healthSnapshot.create({
      data: {
        communityId: cosmiccollective.id,
        source: 'stub',
        takenAt: oneHourAgo,
        metricsJson: {
          overallHealthScore: 96.7,
          totalModules: 2,
          healthyModules: 2,
          degradedModules: 0,
          downModules: 0,
        },
      },
    }),
  ])

  console.log('✓ Created health snapshots')

  // ============================================================================
  // 5. Create Community Members
  // ============================================================================
  console.log('Creating community members...')

  const members = await Promise.all([
    // Inner Circle members
    prisma.communityMember.create({
      data: {
        communityId: innerCircle.id,
        email: 'alice@example.com',
        name: 'Alice Chen',
        role: 'owner',
        status: 'active',
        metadata: {
          bio: 'Founder and lead facilitator',
          timezone: 'America/Los_Angeles',
        },
      },
    }),
    prisma.communityMember.create({
      data: {
        communityId: innerCircle.id,
        email: 'bob@example.com',
        name: 'Bob Martinez',
        role: 'admin',
        status: 'active',
        metadata: {
          specialization: 'Community operations',
        },
      },
    }),
    prisma.communityMember.create({
      data: {
        communityId: innerCircle.id,
        email: 'charlie@example.com',
        name: 'Charlie Kim',
        role: 'moderator',
        status: 'active',
      },
    }),
    prisma.communityMember.create({
      data: {
        communityId: innerCircle.id,
        email: 'diana@example.com',
        name: 'Diana Okafor',
        role: 'member',
        status: 'active',
      },
    }),

    // Spiritual Empire members
    prisma.communityMember.create({
      data: {
        communityId: spiritualEmpire.id,
        email: 'eve@example.com',
        name: 'Eve Anderson',
        role: 'owner',
        status: 'active',
      },
    }),
    prisma.communityMember.create({
      data: {
        communityId: spiritualEmpire.id,
        email: 'frank@example.com',
        name: 'Frank Zhang',
        role: 'member',
        status: 'active',
      },
    }),

    // Cosmic Collective members
    prisma.communityMember.create({
      data: {
        communityId: cosmiccollective.id,
        email: 'grace@example.com',
        name: 'Grace Williams',
        role: 'owner',
        status: 'active',
      },
    }),
    prisma.communityMember.create({
      data: {
        communityId: cosmiccollective.id,
        email: 'henry@example.com',
        name: 'Henry Davis',
        role: 'member',
        status: 'invited',
      },
    }),
  ])

  console.log(`✓ Created ${members.length} community members`)

  // ============================================================================
  // 6. Create Module Events
  // ============================================================================
  console.log('Creating module events...')

  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)

  await Promise.all([
    prisma.moduleEvent.create({
      data: {
        communityId: innerCircle.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'gamification-loyalty-engine')!.id,
        eventType: 'module.enabled',
        eventData: {
          action: 'Module was enabled by administrator',
          configUpdated: true,
        },
        severity: 'info',
        source: 'system',
        timestamp: threeDaysAgo,
      },
    }),
    prisma.moduleEvent.create({
      data: {
        communityId: innerCircle.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'gamification-loyalty-engine')!.id,
        eventType: 'health.degraded',
        eventData: {
          previousHealth: 'healthy',
          currentHealth: 'degraded',
          reason: 'Response time exceeded threshold',
        },
        severity: 'warning',
        source: 'health-monitor',
        timestamp: twoDaysAgo,
      },
    }),
    prisma.moduleEvent.create({
      data: {
        communityId: spiritualEmpire.id,
        eventType: 'community.config.updated',
        eventData: {
          field: 'notification_preferences',
          value: { email: true, sms: false },
        },
        severity: 'info',
        source: 'api',
        timestamp: oneHourAgo,
      },
    }),
    prisma.moduleEvent.create({
      data: {
        communityId: cosmiccollective.id,
        moduleDefinitionId: moduleDefinitions.find(m => m.key === 'ai-mentor-network')!.id,
        eventType: 'module.health.recovered',
        eventData: {
          previousHealth: 'degraded',
          currentHealth: 'healthy',
          downtime: '45 minutes',
        },
        severity: 'info',
        source: 'health-monitor',
        timestamp: now,
      },
    }),
  ])

  console.log('✓ Created module events')

  // ============================================================================
  // 7. Create Integration Webhooks
  // ============================================================================
  console.log('Creating integration webhooks...')

  const webhooks = await Promise.all([
    prisma.integrationWebhook.create({
      data: {
        communityId: innerCircle.id,
        name: 'Slack Notifications',
        url: 'https://hooks.slack.com/services/EXAMPLE',
        secret: 'webhook-secret-123',
        events: ['module.enabled', 'module.disabled', 'health.degraded'],
        status: 'active',
        headers: {
          'X-Custom-Header': 'value',
        },
        retryConfig: {
          maxAttempts: 3,
          backoffMs: 1000,
        },
      },
    }),
    prisma.integrationWebhook.create({
      data: {
        communityId: spiritualEmpire.id,
        name: 'Analytics Pipeline',
        url: 'https://api.analytics.example.com/webhooks',
        events: ['member.joined', 'member.removed'],
        status: 'active',
      },
    }),
    prisma.integrationWebhook.create({
      data: {
        communityId: innerCircle.id,
        name: 'Disabled Webhook',
        url: 'https://example.com/old-webhook',
        events: ['*'],
        status: 'disabled',
      },
    }),
  ])

  console.log(`✓ Created ${webhooks.length} webhooks`)

  // ============================================================================
  // 8. Create Webhook Deliveries
  // ============================================================================
  console.log('Creating webhook deliveries...')

  await Promise.all([
    prisma.webhookDelivery.create({
      data: {
        webhookId: webhooks[0].id,
        eventType: 'module.enabled',
        payload: {
          communityId: innerCircle.id,
          moduleKey: 'gamification-loyalty-engine',
          timestamp: threeDaysAgo.toISOString(),
        },
        responseStatus: 200,
        responseBody: 'OK',
        attempt: 1,
        success: true,
        deliveredAt: threeDaysAgo,
      },
    }),
    prisma.webhookDelivery.create({
      data: {
        webhookId: webhooks[0].id,
        eventType: 'health.degraded',
        payload: {
          communityId: innerCircle.id,
          moduleKey: 'gamification-loyalty-engine',
          timestamp: twoDaysAgo.toISOString(),
        },
        responseStatus: 200,
        responseBody: 'OK',
        attempt: 1,
        success: true,
        deliveredAt: twoDaysAgo,
      },
    }),
    prisma.webhookDelivery.create({
      data: {
        webhookId: webhooks[1].id,
        eventType: 'member.joined',
        payload: {
          communityId: spiritualEmpire.id,
          memberId: members[4].id,
          timestamp: oneHourAgo.toISOString(),
        },
        responseStatus: 500,
        responseBody: 'Internal Server Error',
        attempt: 1,
        success: false,
        deliveredAt: oneHourAgo,
      },
    }),
  ])

  console.log('✓ Created webhook deliveries')

  // ============================================================================
  // 9. Create System Configurations
  // ============================================================================
  console.log('Creating system configurations...')

  await Promise.all([
    prisma.systemConfig.create({
      data: {
        key: 'global.maintenance_mode',
        value: { enabled: false },
        description: 'Global maintenance mode flag',
        scope: 'global',
        isSecret: false,
      },
    }),
    prisma.systemConfig.create({
      data: {
        key: 'global.max_members_per_community',
        value: { limit: 10000 },
        description: 'Maximum members allowed per community',
        scope: 'global',
        isSecret: false,
      },
    }),
    prisma.systemConfig.create({
      data: {
        key: 'community.branding',
        value: {
          primaryColor: '#0ea5e9',
          logoUrl: 'https://example.com/logo.png',
        },
        description: 'Community-specific branding configuration',
        scope: 'community',
        communityId: innerCircle.id,
        isSecret: false,
      },
    }),
    prisma.systemConfig.create({
      data: {
        key: 'integration.api_key',
        value: { key: 'sk_test_123456789' },
        description: 'External API key for integrations',
        scope: 'global',
        isSecret: true,
      },
    }),
  ])

  console.log('✓ Created system configurations')

  // ============================================================================
  // 10. Create Audit Logs
  // ============================================================================
  console.log('Creating audit logs...')

  await Promise.all([
    prisma.auditLog.create({
      data: {
        communityId: innerCircle.id,
        memberId: members[0].id,
        action: 'community.created',
        entityType: 'Community',
        entityId: innerCircle.id,
        changes: {
          name: innerCircle.name,
          slug: innerCircle.slug,
        },
        metadata: {
          userAgent: 'Mozilla/5.0',
          source: 'web',
        },
        ipAddress: '192.168.1.1',
        timestamp: threeDaysAgo,
      },
    }),
    prisma.auditLog.create({
      data: {
        communityId: innerCircle.id,
        memberId: members[1].id,
        action: 'module.toggled',
        entityType: 'CommunityModule',
        entityId: 'module-123',
        changes: {
          status: { from: 'disabled', to: 'enabled' },
        },
        ipAddress: '192.168.1.2',
        timestamp: twoDaysAgo,
      },
    }),
    prisma.auditLog.create({
      data: {
        communityId: innerCircle.id,
        memberId: members[0].id,
        action: 'member.added',
        entityType: 'CommunityMember',
        entityId: members[3].id,
        changes: {
          email: 'diana@example.com',
          role: 'member',
        },
        timestamp: oneHourAgo,
      },
    }),
  ])

  console.log('✓ Created audit logs')

  console.log('\n✅ Database seed completed successfully!')
  console.log('\nSummary:')
  console.log(`  - ${moduleDefinitions.length} module definitions`)
  console.log('  - 3 communities')
  console.log(`  - ${members.length} community members`)
  console.log('  - Multiple community-module associations')
  console.log('  - Health snapshots for monitoring')
  console.log('  - Module events')
  console.log(`  - ${webhooks.length} integration webhooks`)
  console.log('  - Webhook delivery attempts')
  console.log('  - System configurations')
  console.log('  - Audit logs')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
