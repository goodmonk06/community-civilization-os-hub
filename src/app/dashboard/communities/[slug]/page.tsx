import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import ModuleCard from '@/components/ModuleCard'
import HealthMetricsChart from '@/components/HealthMetricsChart'

export const dynamic = 'force-dynamic'

async function getCommunity(slug: string) {
  const community = await prisma.community.findUnique({
    where: { slug },
    include: {
      modules: {
        include: {
          moduleDefinition: true,
        },
        orderBy: {
          moduleDefinition: {
            name: 'asc',
          },
        },
      },
      healthSnapshots: {
        orderBy: {
          takenAt: 'desc',
        },
        take: 10,
      },
    },
  })

  return community
}

export default async function CommunityDetailPage({
  params,
}: {
  params: { slug: string }
}) {
  const community = await getCommunity(params.slug)

  if (!community) {
    notFound()
  }

  const enabledModules = community.modules.filter((m) => m.status === 'enabled')
  const latestSnapshot = community.healthSnapshots[0]
  const healthScore = latestSnapshot?.metricsJson
    ? (latestSnapshot.metricsJson as any).overallHealthScore || 0
    : 0

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4 mb-4">
            <Link
              href="/dashboard"
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Back to Dashboard
            </Link>
          </div>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{community.name}</h1>
              <p className="mt-2 text-sm text-gray-600">{community.description}</p>
              <div className="mt-2 text-xs text-gray-500">
                Slug: <code className="bg-gray-100 px-2 py-1 rounded">{community.slug}</code>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500 mb-1">Overall Health</div>
              <div
                className={`text-4xl font-bold ${
                  healthScore >= 90
                    ? 'text-green-600'
                    : healthScore >= 70
                    ? 'text-yellow-600'
                    : 'text-red-600'
                }`}
              >
                {Math.round(healthScore)}%
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Total Modules</div>
            <div className="mt-2 text-3xl font-bold text-gray-900">
              {community.modules.length}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Enabled</div>
            <div className="mt-2 text-3xl font-bold text-green-600">
              {enabledModules.length}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Disabled</div>
            <div className="mt-2 text-3xl font-bold text-gray-400">
              {community.modules.length - enabledModules.length}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Health Snapshots</div>
            <div className="mt-2 text-3xl font-bold text-primary-600">
              {community.healthSnapshots.length}
            </div>
          </div>
        </div>

        {/* Health Metrics */}
        {community.healthSnapshots.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Health History</h2>
            <HealthMetricsChart snapshots={community.healthSnapshots} />
          </div>
        )}

        {/* Modules */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Modules</h2>
          </div>
          <div className="p-6">
            {community.modules.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                No modules configured for this community.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {community.modules.map((communityModule) => (
                  <ModuleCard
                    key={communityModule.id}
                    communitySlug={community.slug}
                    communityModule={communityModule}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
