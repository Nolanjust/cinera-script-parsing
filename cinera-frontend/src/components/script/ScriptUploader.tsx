'use client'

import { useState, useCallback } from 'react'
import { useScriptUpload } from '@/hooks/useScript'

interface ScriptUploaderProps {
  projectId: string
  onSuccess?: (result: unknown) => void
  onError?: (error: Error) => void
}

export default function ScriptUploader({ projectId, onSuccess, onError }: ScriptUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [version, setVersion] = useState('')

  const { uploadScript, uploading, progress, error } = useScriptUpload()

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

    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile && isValidFile(droppedFile)) {
      setFile(droppedFile)
      // Auto-fill title from filename
      if (!title) {
        setTitle(droppedFile.name.replace(/\.[^/.]+$/, ''))
      }
    }
  }, [title])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile && isValidFile(selectedFile)) {
      setFile(selectedFile)
      if (!title) {
        setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''))
      }
    }
  }, [title])

  const isValidFile = (file: File) => {
    const validExtensions = ['.pdf', '.fountain', '.txt', '.fdx']
    return validExtensions.some(ext => file.name.toLowerCase().endsWith(ext))
  }

  const handleSubmit = async () => {
    if (!file) return

    try {
      const result = await uploadScript(projectId, file, title || undefined, version || undefined)
      onSuccess?.(result)
      // Reset form
      setFile(null)
      setTitle('')
      setVersion('')
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error('Upload failed'))
    }
  }

  const handleClear = () => {
    setFile(null)
    setTitle('')
    setVersion('')
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Drop Zone */}
      {!file && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-300
            ${isDragging
              ? 'border-amber-500 bg-amber-500/5'
              : 'border-gray-600 hover:border-gray-500'
            }
          `}
        >
          <input
            type="file"
            accept=".pdf,.fountain,.txt,.fdx"
            onChange={handleFileSelect}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />

          <div className="space-y-4">
            {/* Icon */}
            <div className="w-16 h-16 mx-auto rounded-full bg-gray-800 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>

            <div>
              <p className="text-white font-medium">
                Drop your screenplay here
              </p>
              <p className="text-gray-400 text-sm mt-1">
                or click to browse
              </p>
            </div>

            <p className="text-gray-500 text-xs">
              Supports PDF, Fountain, FDX, and plain text
            </p>
          </div>
        </div>
      )}

      {/* File Selected State */}
      {file && (
        <div className="space-y-6">
          {/* File Info */}
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <svg className="w-6 h-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate">{file.name}</p>
                <p className="text-gray-400 text-sm">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
              <button
                onClick={handleClear}
                className="p-2 text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Metadata Inputs */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 text-xs uppercase tracking-wider mb-2">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Script title"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-gray-400 text-xs uppercase tracking-wider mb-2">
                Version
              </label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="e.g., Rev. Blue - Nov 15"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>
          </div>

          {/* Progress Bar */}
          {uploading && (
            <div className="space-y-2">
              <div className="h-1 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-gray-400 text-sm text-center">
                {progress < 30 && 'Uploading...'}
                {progress >= 30 && progress < 80 && 'Parsing screenplay...'}
                {progress >= 80 && 'Saving results...'}
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={uploading}
            className={`
              w-full py-4 rounded-lg font-medium tracking-wide transition-all duration-300
              ${uploading
                ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                : 'bg-amber-500 text-black hover:bg-amber-400'
              }
            `}
          >
            {uploading ? 'Processing...' : 'Parse Screenplay'}
          </button>
        </div>
      )}
    </div>
  )
}
