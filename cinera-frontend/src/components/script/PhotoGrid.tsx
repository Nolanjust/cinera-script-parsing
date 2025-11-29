'use client'

import { useState } from 'react'
import type { LocationPhoto, Scene } from '@/types/database'

interface PhotoGridProps {
  photos: LocationPhoto[]
  scenes: Scene[]
  maxDisplay?: number
  onPhotoClick?: (photo: LocationPhoto) => void
}

export default function PhotoGrid({ photos, scenes, maxDisplay = 6, onPhotoClick }: PhotoGridProps) {
  const [showAll, setShowAll] = useState(false)

  const displayPhotos = showAll ? photos : photos.slice(0, maxDisplay)
  const remainingCount = photos.length - maxDisplay

  const getSceneLabel = (sceneId: string) => {
    const scene = scenes.find(s => s.id === sceneId)
    if (!scene) return null
    return `#${scene.scene_number}`
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {displayPhotos.map((photo) => (
          <div
            key={photo.id}
            className="relative group aspect-[4/3] rounded-lg overflow-hidden bg-gray-800 cursor-pointer"
            onClick={() => onPhotoClick?.(photo)}
          >
            <img
              src={photo.thumbnail_url || photo.cloudinary_url}
              alt={photo.caption || photo.file_name || 'Location photo'}
              className="w-full h-full object-cover"
            />

            {/* Hover Overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
              </svg>
            </div>

            {/* Scene Tags */}
            {photo.scene_tags && photo.scene_tags.length > 0 && (
              <div className="absolute bottom-1 left-1 flex gap-1">
                {photo.scene_tags.slice(0, 2).map(sceneId => {
                  const label = getSceneLabel(sceneId)
                  if (!label) return null
                  return (
                    <span
                      key={sceneId}
                      className="px-1.5 py-0.5 text-xs bg-black/80 rounded text-white"
                    >
                      {label}
                    </span>
                  )
                })}
                {photo.scene_tags.length > 2 && (
                  <span className="px-1.5 py-0.5 text-xs bg-black/80 rounded text-white">
                    +{photo.scene_tags.length - 2}
                  </span>
                )}
              </div>
            )}

            {/* Category Badge */}
            {photo.category && (
              <div className="absolute top-1 right-1">
                <span className="px-1.5 py-0.5 text-xs bg-amber-500/80 rounded text-black capitalize">
                  {photo.category}
                </span>
              </div>
            )}
          </div>
        ))}

        {/* Show More Button */}
        {!showAll && remainingCount > 0 && (
          <button
            onClick={() => setShowAll(true)}
            className="aspect-[4/3] rounded-lg bg-gray-800 flex flex-col items-center justify-center hover:bg-gray-700 transition-colors"
          >
            <span className="text-lg font-bold text-white">+{remainingCount}</span>
            <span className="text-xs text-gray-500">more</span>
          </button>
        )}
      </div>

      {/* Show Less */}
      {showAll && photos.length > maxDisplay && (
        <button
          onClick={() => setShowAll(false)}
          className="text-sm text-gray-500 hover:text-white transition-colors"
        >
          Show less
        </button>
      )}
    </div>
  )
}

// Expanded photo view for lightbox
interface PhotoDetailProps {
  photo: LocationPhoto
  scenes: Scene[]
  onClose: () => void
  onNext?: () => void
  onPrev?: () => void
}

export function PhotoDetail({ photo, scenes, onClose, onNext, onPrev }: PhotoDetailProps) {
  const getSceneInfo = (sceneId: string) => {
    return scenes.find(s => s.id === sceneId)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex">
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 text-gray-500 hover:text-white transition-colors z-10"
      >
        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Navigation */}
      {onPrev && (
        <button
          onClick={onPrev}
          className="absolute left-4 top-1/2 -translate-y-1/2 p-2 text-gray-500 hover:text-white transition-colors"
        >
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {onNext && (
        <button
          onClick={onNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-gray-500 hover:text-white transition-colors"
        >
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* Image */}
      <div className="flex-1 flex items-center justify-center p-8">
        <img
          src={photo.cloudinary_url}
          alt={photo.caption || photo.file_name || 'Location photo'}
          className="max-w-full max-h-full object-contain rounded-lg"
        />
      </div>

      {/* Sidebar */}
      <div className="w-80 bg-gray-900 border-l border-gray-800 p-6 overflow-y-auto">
        {/* Caption */}
        {photo.caption && (
          <div className="mb-6">
            <h3 className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-2">
              Caption
            </h3>
            <p className="text-white text-sm">{photo.caption}</p>
          </div>
        )}

        {/* Metadata */}
        <div className="mb-6">
          <h3 className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-2">
            Details
          </h3>
          <div className="space-y-2 text-sm">
            {photo.file_name && (
              <div className="flex justify-between">
                <span className="text-gray-500">Filename</span>
                <span className="text-white truncate ml-2">{photo.file_name}</span>
              </div>
            )}
            {photo.width && photo.height && (
              <div className="flex justify-between">
                <span className="text-gray-500">Dimensions</span>
                <span className="text-white">{photo.width} × {photo.height}</span>
              </div>
            )}
            {photo.category && (
              <div className="flex justify-between">
                <span className="text-gray-500">Category</span>
                <span className="text-white capitalize">{photo.category}</span>
              </div>
            )}
          </div>
        </div>

        {/* Scene Tags */}
        {photo.scene_tags && photo.scene_tags.length > 0 && (
          <div className="mb-6">
            <h3 className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-2">
              Tagged Scenes
            </h3>
            <div className="space-y-2">
              {photo.scene_tags.map(sceneId => {
                const scene = getSceneInfo(sceneId)
                if (!scene) return null
                return (
                  <div key={sceneId} className="bg-gray-800 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-gray-500">#{scene.scene_number}</span>
                      <span className="text-sm text-white font-medium">{scene.sub_location || scene.int_ext}</span>
                    </div>
                    {scene.physical_description && (
                      <p className="text-xs text-gray-400 italic line-clamp-2">
                        &ldquo;{scene.physical_description}&rdquo;
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Location */}
        {(photo.latitude && photo.longitude) && (
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-2">
              Location
            </h3>
            <p className="text-sm text-white">
              {photo.latitude.toFixed(6)}, {photo.longitude.toFixed(6)}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
