'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface ModuleCardProps {
  communitySlug: string
  communityModule: {
    id: string
    status: string
    configJson: any
    moduleDefinition: {
      key: string
      name: string
      description: string | null
      category: string
      docsUrl: string | null
    }
  }
}

export default function ModuleCard({ communitySlug, communityModule }: ModuleCardProps) {
  const router = useRouter()
  const [isToggling, setIsToggling] = useState(false)
  const isEnabled = communityModule.status === 'enabled'

  const handleToggle = async () => {
    setIsToggling(true)
    try {
      const response = await fetch(
        `/api/communities/${communitySlug}/modules/${communityModule.moduleDefinition.key}/toggle`,
        {
          method: 'POST',
        }
      )

      if (response.ok) {
        router.refresh()
      } else {
        const data = await response.json()
        alert(`Failed to toggle module: ${data.error}`)
      }
    } catch (error) {
      console.error('Error toggling module:', error)
      alert('Failed to toggle module')
    } finally {
      setIsToggling(false)
    }
  }

  const categoryColors: Record<string, string> = {
    engagement: 'bg-purple-100 text-purple-800',
    communication: 'bg-blue-100 text-blue-800',
    knowledge: 'bg-green-100 text-green-800',
    'member-experience': 'bg-pink-100 text-pink-800',
    operations: 'bg-orange-100 text-orange-800',
  }

  const categoryColor =
    categoryColors[communityModule.moduleDefinition.category] || 'bg-gray-100 text-gray-800'

  return (
    <div
      className={`border-2 rounded-lg p-6 transition-all ${
        isEnabled
          ? 'border-primary-500 bg-primary-50'
          : 'border-gray-200 bg-white opacity-75'
      }`}
    >
      {/* Category Badge */}
      <div className="flex items-start justify-between mb-3">
        <span className={`text-xs font-medium px-2 py-1 rounded ${categoryColor}`}>
          {communityModule.moduleDefinition.category}
        </span>
        <div
          className={`w-3 h-3 rounded-full ${isEnabled ? 'bg-green-500' : 'bg-gray-300'}`}
          title={isEnabled ? 'Enabled' : 'Disabled'}
        />
      </div>

      {/* Module Name */}
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        {communityModule.moduleDefinition.name}
      </h3>

      {/* Description */}
      <p className="text-sm text-gray-600 mb-4 line-clamp-3">
        {communityModule.moduleDefinition.description || 'No description available'}
      </p>

      {/* Actions */}
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
        <button
          onClick={handleToggle}
          disabled={isToggling}
          className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
            isEnabled
              ? 'bg-red-100 text-red-700 hover:bg-red-200'
              : 'bg-primary-600 text-white hover:bg-primary-700'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isToggling ? 'Toggling...' : isEnabled ? 'Disable' : 'Enable'}
        </button>

        {communityModule.moduleDefinition.docsUrl && (
          <a
            href={communityModule.moduleDefinition.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary-600 hover:text-primary-700"
          >
            Docs →
          </a>
        )}
      </div>

      {/* Config Preview */}
      {communityModule.configJson && Object.keys(communityModule.configJson).length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <details className="text-xs">
            <summary className="cursor-pointer text-gray-500 hover:text-gray-700">
              Configuration
            </summary>
            <pre className="mt-2 p-2 bg-gray-100 rounded overflow-x-auto">
              {JSON.stringify(communityModule.configJson, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </div>
  )
}
