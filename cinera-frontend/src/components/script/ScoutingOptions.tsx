'use client'

import { useState } from 'react'
import { useScoutingOptions } from '@/hooks/useLocations'
import type { ScoutingOption, ScoutingOptionWithPhotos, OptionType, Scene } from '@/types/database'
import PhotoGrid from './PhotoGrid'
import PhotoUploader from './PhotoUploader'

interface ScoutingOptionsProps {
  scriptLocationId: string
  locationName: string
  scenes: Scene[]
}

export default function ScoutingOptions({ scriptLocationId, locationName, scenes }: ScoutingOptionsProps) {
  const {
    options,
    loading,
    createOption,
    deleteOption,
    setPrimaryOption,
    refetch,
  } = useScoutingOptions(scriptLocationId)

  const [showNewOption, setShowNewOption] = useState(false)
  const [newOptionName, setNewOptionName] = useState('')
  const [newOptionAddress, setNewOptionAddress] = useState('')
  const [newOptionType, setNewOptionType] = useState<OptionType>('practical')
  const [isCreating, setIsCreating] = useState(false)
  const [expandedOption, setExpandedOption] = useState<string | null>(null)
  const [uploadingTo, setUploadingTo] = useState<string | null>(null)

  const handleCreateOption = async () => {
    if (!newOptionName.trim()) return

    setIsCreating(true)
    try {
      const option = await createOption({
        name: newOptionName.trim(),
        address: newOptionAddress.trim() || null,
        option_type: newOptionType,
        status: 'new',
        is_primary: options.length === 0, // First option is primary by default
        latitude: null,
        longitude: null,
        option_label: null,
        scene_coverage: null,
        covers_all_scenes: false,
        match_score: null,
        scout_notes: null,
        contact_info: null,
      })
      setShowNewOption(false)
      setNewOptionName('')
      setNewOptionAddress('')
      setNewOptionType('practical')
      setExpandedOption(option.id)
    } catch (err) {
      console.error('Failed to create option:', err)
    } finally {
      setIsCreating(false)
    }
  }

  const getOptionTypeLabel = (type: OptionType) => {
    switch (type) {
      case 'practical': return 'Practical'
      case 'build': return 'Build'
      case 'hybrid': return 'Hybrid'
      case 'virtual': return 'Virtual'
      default: return type
    }
  }

  const getOptionTypeColor = (type: OptionType) => {
    switch (type) {
      case 'practical': return 'text-white'
      case 'build': return 'text-purple-400'
      case 'hybrid': return 'text-blue-400'
      case 'virtual': return 'text-cyan-400'
      default: return 'text-white'
    }
  }

  const getStatusBadge = (option: ScoutingOption) => {
    if (option.is_primary) {
      return (
        <span className="px-2 py-0.5 rounded text-xs bg-amber-500/10 text-amber-500">
          PRIMARY
        </span>
      )
    }
    return null
  }

  const getCoverageText = (option: ScoutingOption) => {
    const coveredCount = option.scene_coverage?.length || 0
    const totalScenes = scenes.length

    if (option.covers_all_scenes || coveredCount >= totalScenes) {
      return (
        <span className="text-xs text-green-400 flex items-center gap-1">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          All scenes
        </span>
      )
    }

    return (
      <span className="text-xs text-gray-500">
        {coveredCount} of {totalScenes} scenes
      </span>
    )
  }

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading options...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">
            Scouting Options
          </h2>
          <p className="text-sm text-gray-500">
            {options.length} option{options.length !== 1 ? 's' : ''} • {options.reduce((sum, o) => sum + (o.location_photos?.length || 0), 0)} photos total
          </p>
        </div>
        <button
          onClick={() => setShowNewOption(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-dashed border-gray-600 text-gray-400 hover:text-white hover:border-gray-500 transition-all text-sm"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
          </svg>
          Add New Option
        </button>
      </div>

      {/* New Option Form */}
      {showNewOption && (
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
                Location Name
              </label>
              <input
                type="text"
                value={newOptionName}
                onChange={(e) => setNewOptionName(e.target.value)}
                placeholder="e.g., Old City Hall - Room 204"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
                Address
              </label>
              <input
                type="text"
                value={newOptionAddress}
                onChange={(e) => setNewOptionAddress(e.target.value)}
                placeholder="e.g., 300 7th Ave SE"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
              Option Type
            </label>
            <div className="flex gap-2">
              {(['practical', 'build', 'hybrid', 'virtual'] as OptionType[]).map(type => (
                <button
                  key={type}
                  onClick={() => setNewOptionType(type)}
                  className={`
                    px-4 py-2 rounded-lg text-sm transition-colors
                    ${newOptionType === type
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500'
                      : 'bg-gray-900 border border-gray-700 text-gray-400 hover:text-white'
                    }
                  `}
                >
                  {getOptionTypeLabel(type)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => {
                setShowNewOption(false)
                setNewOptionName('')
                setNewOptionAddress('')
              }}
              className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateOption}
              disabled={!newOptionName.trim() || isCreating}
              className="px-4 py-2 text-sm bg-amber-500 text-black rounded-lg hover:bg-amber-400 transition-colors disabled:opacity-50"
            >
              {isCreating ? 'Creating...' : 'Create Option'}
            </button>
          </div>
        </div>
      )}

      {/* Options List */}
      {options.length === 0 && !showNewOption ? (
        <div className="bg-gray-800 border border-dashed border-gray-700 rounded-lg p-12 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-gray-700 flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-gray-500 mb-4">No scouting options yet</p>
          <button
            onClick={() => setShowNewOption(true)}
            className="px-6 py-3 bg-amber-500 text-black rounded-lg text-sm font-medium hover:bg-amber-400 transition-colors"
          >
            Add First Option
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {options.map((option, index) => (
            <div
              key={option.id}
              className={`
                border rounded-lg overflow-hidden transition-all
                ${option.is_primary
                  ? 'border-amber-500 bg-amber-500/5'
                  : 'border-gray-700 hover:border-gray-600'
                }
              `}
            >
              {/* Option Header */}
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`
                      w-10 h-10 rounded-full flex items-center justify-center font-bold
                      ${option.is_primary ? 'bg-amber-500 text-black' : 'bg-gray-700 text-white'}
                    `}>
                      {option.option_label || String.fromCharCode(65 + index)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-white">{option.name}</h3>
                        {getStatusBadge(option)}
                        {option.option_type !== 'practical' && (
                          <span className={`px-2 py-0.5 rounded text-xs bg-current/10 ${getOptionTypeColor(option.option_type)}`}>
                            {getOptionTypeLabel(option.option_type).toUpperCase()}
                          </span>
                        )}
                      </div>
                      {option.address && (
                        <p className="text-sm text-gray-500">{option.address}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setUploadingTo(uploadingTo === option.id ? null : option.id)}
                      className="p-2 rounded-lg text-gray-500 hover:text-white hover:bg-gray-700 transition-all"
                      title="Upload Photos"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setExpandedOption(expandedOption === option.id ? null : option.id)}
                      className="p-2 rounded-lg text-gray-500 hover:text-white hover:bg-gray-700 transition-all"
                    >
                      <svg className={`w-5 h-5 transition-transform ${expandedOption === option.id ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Scene Coverage & Photo Count */}
                <div className="flex items-center gap-4 mt-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">Covers:</span>
                    {getCoverageText(option)}
                  </div>
                  <span className="text-xs text-gray-600">•</span>
                  <span className="text-xs text-gray-500">
                    {option.location_photos?.length || 0} photos
                  </span>
                  {option.match_score && (
                    <>
                      <span className="text-xs text-gray-600">•</span>
                      <div className="flex items-center gap-1">
                        <div className="h-1.5 w-16 bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500"
                            style={{ width: `${option.match_score}%` }}
                          />
                        </div>
                        <span className="text-xs text-amber-500">{option.match_score}%</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Photo Uploader */}
              {uploadingTo === option.id && (
                <div className="px-5 pb-5 border-t border-gray-700 pt-4">
                  <PhotoUploader
                    scoutingOptionId={option.id}
                    scenes={scenes}
                    onUploadComplete={() => {
                      setUploadingTo(null)
                      refetch()
                    }}
                  />
                </div>
              )}

              {/* Expanded Content */}
              {expandedOption === option.id && (
                <div className="border-t border-gray-700">
                  {/* Photo Grid */}
                  {option.location_photos && option.location_photos.length > 0 && (
                    <div className="p-5">
                      <PhotoGrid
                        photos={option.location_photos}
                        scenes={scenes}
                        onPhotoClick={(photo) => {
                          console.log('Photo clicked:', photo)
                        }}
                      />
                    </div>
                  )}

                  {/* Scout Notes */}
                  {option.scout_notes && (
                    <div className="px-5 pb-5">
                      <div className="bg-gray-900 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                          Scout Notes
                        </div>
                        <p className="text-sm text-gray-300">{option.scout_notes}</p>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="px-5 pb-5 flex items-center gap-2">
                    {!option.is_primary && (
                      <button
                        onClick={() => setPrimaryOption(option.id)}
                        className="px-4 py-2 text-sm bg-amber-500 text-black rounded-lg hover:bg-amber-400 transition-colors"
                      >
                        Set as Primary
                      </button>
                    )}
                    <button
                      onClick={() => deleteOption(option.id)}
                      className="px-4 py-2 text-sm text-red-400 border border-red-400/30 rounded-lg hover:bg-red-400/10 transition-colors"
                    >
                      Delete Option
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
