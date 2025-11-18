import Link from 'next/link'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

async function getCommunities() {
  const communities = await prisma.community.findMany({
    include: {
      modules: {
        where: {
          status: 'enabled',
        },
      },
      healthSnapshots: {
        orderBy: {
          takenAt: 'desc',
        },
        take: 1,
      },
      _count: {
        select: {
          modules: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  return communities
}

export default async function DashboardPage() {
  const communities = await getCommunities()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">
            Community Civilization OS Hub
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Central control tower for distributed community systems
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Total Communities</div>
            <div className="mt-2 text-3xl font-bold text-gray-900">{communities.length}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Active Modules</div>
            <div className="mt-2 text-3xl font-bold text-primary-600">
              {communities.reduce((sum, c) => sum + c.modules.length, 0)}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Avg Health Score</div>
            <div className="mt-2 text-3xl font-bold text-green-600">
              {communities.length > 0
                ? Math.round(
                    communities.reduce((sum, c) => {
                      const latestSnapshot = c.healthSnapshots[0]
                      const score = latestSnapshot?.metricsJson
                        ? (latestSnapshot.metricsJson as any).overallHealthScore || 0
                        : 0
                      return sum + score
                    }, 0) / communities.length
                  )
                : 0}
              %
            </div>
          </div>
        </div>

        {/* Communities List */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Communities</h2>
          </div>
          <div className="divide-y divide-gray-200">
            {communities.length === 0 ? (
              <div className="px-6 py-12 text-center text-gray-500">
                No communities found. Run the seed script to populate data.
              </div>
            ) : (
              communities.map((community) => {
                const latestSnapshot = community.healthSnapshots[0]
                const healthScore = latestSnapshot?.metricsJson
                  ? (latestSnapshot.metricsJson as any).overallHealthScore || 0
                  : 0

                return (
                  <Link
                    key={community.id}
                    href={`/dashboard/communities/${community.slug}`}
                    className="block px-6 py-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {community.name}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">{community.description}</p>
                        <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                          <span>Slug: {community.slug}</span>
                          <span>•</span>
                          <span>{community.modules.length} enabled modules</span>
                          <span>•</span>
                          <span>
                            Created {new Date(community.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4 flex items-center gap-4">
                        {/* Health Score Badge */}
                        <div className="text-center">
                          <div className="text-xs text-gray-500 mb-1">Health</div>
                          <div
                            className={`text-2xl font-bold ${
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
                        <svg
                          className="w-5 h-5 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
