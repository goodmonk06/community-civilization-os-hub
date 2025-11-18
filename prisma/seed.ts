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

  console.log('\n✅ Database seed completed successfully!')
  console.log('\nSummary:')
  console.log(`  - ${moduleDefinitions.length} module definitions`)
  console.log('  - 3 communities')
  console.log('  - Multiple community-module associations')
  console.log('  - Health snapshots for monitoring')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
