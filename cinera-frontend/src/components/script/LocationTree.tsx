'use client'

import { useState } from 'react'
import type { ScriptLocationWithScenes, Scene, LocationStatus } from '@/types/database'

interface LocationTreeProps {
  locations: ScriptLocationWithScenes[]
  selectedLocationId: string | null
  selectedSceneId: string | null
  onSelectLocation: (locationId: string) => void
  onSelectScene: (sceneId: string, locationId: string) => void
}

export default function LocationTree({
  locations,
  selectedLocationId,
  selectedSceneId,
  onSelectLocation,
  onSelectScene,
}: LocationTreeProps) {
  const [expandedLocations, setExpandedLocations] = useState<Set<string>>(
    new Set(selectedLocationId ? [selectedLocationId] : [])
  )

  const toggleExpand = (locationId: string) => {
    setExpandedLocations(prev => {
      const next = new Set(prev)
      if (next.has(locationId)) {
        next.delete(locationId)
      } else {
        next.add(locationId)
      }
      return next
    })
  }

  const handleLocationClick = (locationId: string) => {
    toggleExpand(locationId)
    onSelectLocation(locationId)
  }

  const getStatusColor = (status: LocationStatus) => {
    switch (status) {
      case 'confirmed':
      case 'permitted':
        return 'text-green-400'
      case 'shortlisted':
        return 'text-amber-500'
      case 'scouting':
        return 'text-amber-500/60'
      default:
        return 'text-gray-500'
    }
  }

  const getTimeIcon = (timeOfDay: string | null) => {
    switch (timeOfDay?.toUpperCase()) {
      case 'DAY':
        return (
          <svg className="w-3 h-3 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
          </svg>
        )
      case 'NIGHT':
        return (
          <svg className="w-3 h-3 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
            <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
          </svg>
        )
      case 'DAWN':
      case 'DUSK':
        return (
          <svg className="w-3 h-3 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
          </svg>
        )
      default:
        return (
          <svg className="w-3 h-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )
    }
  }

  const hasFlags = (scene: Scene) => {
    return scene.flags && scene.flags.length > 0
  }

  return (
    <div className="h-full flex flex-col bg-gray-900">
      {/* Header */}
      <div className="p-4 border-b border-gray-800">
        <h3 className="text-xs font-medium uppercase tracking-wider text-gray-400">
          Script Locations
        </h3>
      </div>

      {/* Location List */}
      <div className="flex-1 overflow-y-auto p-2">
        {locations.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            No locations found
          </div>
        ) : (
          <div className="space-y-1">
            {locations.map(location => {
              const isExpanded = expandedLocations.has(location.id)
              const isSelected = selectedLocationId === location.id

              return (
                <div key={location.id}>
                  {/* Location Header */}
                  <button
                    onClick={() => handleLocationClick(location.id)}
                    className={`
                      w-full flex items-center gap-2 p-3 rounded-lg text-left transition-all duration-200
                      ${isSelected
                        ? 'bg-amber-500/10'
                        : 'hover:bg-gray-800'
                      }
                    `}
                  >
                    {/* Expand Icon */}
                    <svg
                      className={`w-3 h-3 text-gray-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                    </svg>

                    {/* Location Icon */}
                    <svg className={`w-4 h-4 ${getStatusColor(location.status)}`} fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>

                    {/* Location Info */}
                    <div className="flex-1 min-w-0">
                      <div className="text-white text-sm font-medium truncate">
                        {location.name}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>{location.int_ext}</span>
                        <span>•</span>
                        <span>{location.scene_count} scenes</span>
                      </div>
                    </div>

                    {/* Linked indicator */}
                    {location.status === 'confirmed' && (
                      <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>

                  {/* Expanded Scenes */}
                  {isExpanded && location.scenes.length > 0 && (
                    <div className="ml-6 border-l border-gray-800 pl-3 py-1">
                      {location.scenes.map(scene => {
                        const isSceneSelected = selectedSceneId === scene.id

                        return (
                          <button
                            key={scene.id}
                            onClick={() => onSelectScene(scene.id, location.id)}
                            className={`
                              w-full flex items-center gap-2 p-2 rounded-lg text-left text-xs transition-all duration-200
                              ${isSceneSelected
                                ? 'bg-amber-500/20'
                                : 'hover:bg-gray-800'
                              }
                            `}
                          >
                            <span className="text-gray-500 w-6">
                              #{scene.scene_number}
                            </span>
                            {getTimeIcon(scene.time_of_day)}
                            <span className="flex-1 text-gray-300 truncate">
                              {scene.sub_location || scene.int_ext}
                            </span>
                            {hasFlags(scene) && (
                              <svg className="w-3 h-3 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                              </svg>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
