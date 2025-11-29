'use client'

import { useState, useEffect, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'
import type {
  Script,
  ScriptLocation,
  Scene,
  ScriptLocationWithScenes,
} from '@/types/database'

interface UseScriptOptions {
  includeScenes?: boolean
}

interface UseScriptReturn {
  script: Script | null
  locations: ScriptLocationWithScenes[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  updateScene: (sceneId: string, updates: Partial<Scene>) => Promise<void>
  updateLocation: (locationId: string, updates: Partial<ScriptLocation>) => Promise<void>
}

export function useScript(scriptId: string | null, options: UseScriptOptions = {}): UseScriptReturn {
  const { includeScenes = true } = options
  const [script, setScript] = useState<Script | null>(null)
  const [locations, setLocations] = useState<ScriptLocationWithScenes[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = getSupabaseClient()

  const fetchScript = useCallback(async () => {
    if (!scriptId) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Fetch script
      const { data: scriptData, error: scriptError } = await supabase
        .from('scripts')
        .select('*')
        .eq('id', scriptId)
        .single()

      if (scriptError) throw scriptError
      setScript(scriptData)

      // Fetch locations with scenes
      if (includeScenes) {
        const { data: locationsData, error: locationsError } = await supabase
          .from('script_locations')
          .select(`
            *,
            scenes (*)
          `)
          .eq('script_id', scriptId)
          .order('sort_order')

        if (locationsError) throw locationsError

        // Sort scenes within each location
        const sortedLocations = (locationsData || []).map(loc => ({
          ...loc,
          scenes: (loc.scenes || []).sort((a: Scene, b: Scene) => a.sort_order - b.sort_order)
        }))

        setLocations(sortedLocations)
      } else {
        const { data: locationsData, error: locationsError } = await supabase
          .from('script_locations')
          .select('*')
          .eq('script_id', scriptId)
          .order('sort_order')

        if (locationsError) throw locationsError
        setLocations((locationsData || []).map(loc => ({ ...loc, scenes: [] })))
      }

    } catch (err) {
      console.error('Error fetching script:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch script')
    } finally {
      setLoading(false)
    }
  }, [scriptId, includeScenes, supabase])

  useEffect(() => {
    fetchScript()
  }, [fetchScript])

  const updateScene = useCallback(async (sceneId: string, updates: Partial<Scene>) => {
    const { error } = await supabase
      .from('scenes')
      .update(updates)
      .eq('id', sceneId)

    if (error) {
      throw error
    }

    // Update local state
    setLocations(prev => prev.map(loc => ({
      ...loc,
      scenes: loc.scenes.map(scene =>
        scene.id === sceneId ? { ...scene, ...updates } : scene
      )
    })))
  }, [supabase])

  const updateLocation = useCallback(async (locationId: string, updates: Partial<ScriptLocation>) => {
    const { error } = await supabase
      .from('script_locations')
      .update(updates)
      .eq('id', locationId)

    if (error) {
      throw error
    }

    // Update local state
    setLocations(prev => prev.map(loc =>
      loc.id === locationId ? { ...loc, ...updates } : loc
    ))
  }, [supabase])

  return {
    script,
    locations,
    loading,
    error,
    refetch: fetchScript,
    updateScene,
    updateLocation,
  }
}

// Hook for fetching all scripts in a project
export function useProjectScripts(projectId: string | null) {
  const [scripts, setScripts] = useState<Script[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = getSupabaseClient()

  const fetchScripts = useCallback(async () => {
    if (!projectId) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('scripts')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError
      setScripts(data || [])
    } catch (err) {
      console.error('Error fetching scripts:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch scripts')
    } finally {
      setLoading(false)
    }
  }, [projectId, supabase])

  useEffect(() => {
    fetchScripts()
  }, [fetchScripts])

  return { scripts, loading, error, refetch: fetchScripts }
}

// Hook for parsing and uploading a new script
export function useScriptUpload() {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const uploadScript = useCallback(async (
    projectId: string,
    file: File,
    title?: string,
    version?: string
  ) => {
    setUploading(true)
    setProgress(0)
    setError(null)

    try {
      setProgress(10)

      const formData = new FormData()
      formData.append('file', file)
      formData.append('projectId', projectId)
      if (title) formData.append('title', title)
      if (version) formData.append('version', version)

      setProgress(30)

      const response = await fetch('/api/scripts/parse', {
        method: 'POST',
        body: formData,
      })

      setProgress(80)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to parse script')
      }

      const result = await response.json()
      setProgress(100)

      return result
    } catch (err) {
      console.error('Upload error:', err)
      const message = err instanceof Error ? err.message : 'Failed to upload script'
      setError(message)
      throw err
    } finally {
      setUploading(false)
    }
  }, [])

  return { uploadScript, uploading, progress, error }
}
