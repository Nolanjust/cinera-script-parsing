'use client'

import { useState, useCallback } from 'react'
import { useLocationPhotos } from '@/hooks/useLocations'
import type { Scene, PhotoCategory } from '@/types/database'

interface PhotoUploaderProps {
  scoutingOptionId: string
  scenes: Scene[]
  onUploadComplete?: () => void
}

interface PendingUpload {
  file: File
  preview: string
  caption: string
  category: PhotoCategory | null
  sceneTags: string[]
  uploading: boolean
  error: string | null
  progress: number
}

export default function PhotoUploader({ scoutingOptionId, scenes, onUploadComplete }: PhotoUploaderProps) {
  const { uploadPhoto } = useLocationPhotos(scoutingOptionId)
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([])
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files).filter(f =>
      f.type.startsWith('image/')
    )

    addFiles(files)
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    addFiles(files)
  }, [])

  const addFiles = (files: File[]) => {
    const newUploads: PendingUpload[] = files.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      caption: '',
      category: null,
      sceneTags: [],
      uploading: false,
      error: null,
      progress: 0,
    }))

    setPendingUploads(prev => [...prev, ...newUploads])
  }

  const updatePendingUpload = (index: number, updates: Partial<PendingUpload>) => {
    setPendingUploads(prev => prev.map((upload, i) =>
      i === index ? { ...upload, ...updates } : upload
    ))
  }

  const removePendingUpload = (index: number) => {
    setPendingUploads(prev => {
      const upload = prev[index]
      URL.revokeObjectURL(upload.preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const toggleSceneTag = (index: number, sceneId: string) => {
    setPendingUploads(prev => prev.map((upload, i) => {
      if (i !== index) return upload
      const sceneTags = upload.sceneTags.includes(sceneId)
        ? upload.sceneTags.filter(id => id !== sceneId)
        : [...upload.sceneTags, sceneId]
      return { ...upload, sceneTags }
    }))
  }

  const uploadSingle = async (index: number) => {
    const upload = pendingUploads[index]
    if (upload.uploading) return

    updatePendingUpload(index, { uploading: true, error: null, progress: 0 })

    try {
      await uploadPhoto(upload.file, {
        caption: upload.caption || null,
        category: upload.category,
        scene_tags: upload.sceneTags.length > 0 ? upload.sceneTags : null,
      })

      // Remove from pending on success
      removePendingUpload(index)
    } catch (err) {
      updatePendingUpload(index, {
        uploading: false,
        error: err instanceof Error ? err.message : 'Upload failed',
      })
    }
  }

  const uploadAll = async () => {
    for (let i = 0; i < pendingUploads.length; i++) {
      if (!pendingUploads[i].uploading && !pendingUploads[i].error) {
        await uploadSingle(i)
      }
    }
    onUploadComplete?.()
  }

  const categories: { value: PhotoCategory; label: string }[] = [
    { value: 'exterior', label: 'Exterior' },
    { value: 'interior', label: 'Interior' },
    { value: 'detail', label: 'Detail' },
    { value: 'aerial', label: 'Aerial' },
    { value: 'street', label: 'Street' },
    { value: 'other', label: 'Other' },
  ]

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center transition-all duration-300
          ${isDragging
            ? 'border-amber-500 bg-amber-500/5'
            : 'border-gray-600 hover:border-gray-500'
          }
        `}
      >
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileSelect}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        <div className="flex items-center justify-center gap-3">
          <svg className="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="text-gray-400">
            Drop photos here or click to browse
          </span>
        </div>
      </div>

      {/* Pending Uploads */}
      {pendingUploads.length > 0 && (
        <div className="space-y-4">
          {pendingUploads.map((upload, index) => (
            <div
              key={`${upload.file.name}-${index}`}
              className="bg-gray-900 border border-gray-700 rounded-lg p-4"
            >
              <div className="flex gap-4">
                {/* Preview */}
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-gray-800 flex-shrink-0">
                  <img
                    src={upload.preview}
                    alt={upload.file.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Details */}
                <div className="flex-1 space-y-3">
                  {/* Filename & Remove */}
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-white font-medium truncate max-w-xs">
                        {upload.file.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(upload.file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      onClick={() => removePendingUpload(index)}
                      className="p-1 text-gray-500 hover:text-white transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  {/* Caption */}
                  <input
                    type="text"
                    value={upload.caption}
                    onChange={(e) => updatePendingUpload(index, { caption: e.target.value })}
                    placeholder="Add caption (optional)"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />

                  {/* Category */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">Category:</span>
                    <div className="flex gap-1 flex-wrap">
                      {categories.map(cat => (
                        <button
                          key={cat.value}
                          onClick={() => updatePendingUpload(index, {
                            category: upload.category === cat.value ? null : cat.value
                          })}
                          className={`
                            px-2 py-0.5 rounded text-xs transition-colors
                            ${upload.category === cat.value
                              ? 'bg-amber-500/20 text-amber-500'
                              : 'bg-gray-800 text-gray-500 hover:text-white'
                            }
                          `}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Scene Tags */}
                  <div>
                    <span className="text-xs text-gray-500 block mb-1">Tag to scenes:</span>
                    <div className="flex gap-1 flex-wrap">
                      {scenes.map(scene => (
                        <button
                          key={scene.id}
                          onClick={() => toggleSceneTag(index, scene.id)}
                          className={`
                            px-2 py-0.5 rounded text-xs transition-colors
                            ${upload.sceneTags.includes(scene.id)
                              ? 'bg-amber-500 text-black'
                              : 'bg-gray-800 text-gray-500 hover:text-white'
                            }
                          `}
                        >
                          #{scene.scene_number} {scene.sub_location || ''}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Error */}
                  {upload.error && (
                    <p className="text-xs text-red-400">{upload.error}</p>
                  )}

                  {/* Upload Progress */}
                  {upload.uploading && (
                    <div className="h-1 bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 animate-pulse" style={{ width: '60%' }} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Upload All Button */}
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setPendingUploads([])}
              className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
            >
              Clear All
            </button>
            <button
              onClick={uploadAll}
              disabled={pendingUploads.some(u => u.uploading)}
              className="px-6 py-2 text-sm bg-amber-500 text-black rounded-lg hover:bg-amber-400 transition-colors disabled:opacity-50"
            >
              Upload {pendingUploads.length} Photo{pendingUploads.length !== 1 ? 's' : ''}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
