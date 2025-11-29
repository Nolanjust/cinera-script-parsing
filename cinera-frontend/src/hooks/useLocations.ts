'use client'

import { useState, useEffect, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'
import type {
  ScoutingOption,
  ScoutingOptionWithPhotos,
  LocationPhoto,
  ScoutingOptionInsert,
  LocationPhotoInsert
} from '@/types/database'

// ============================================
// Scouting Options Hook
// ============================================

interface UseScoutingOptionsReturn {
  options: ScoutingOptionWithPhotos[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  createOption: (data: Omit<ScoutingOptionInsert, 'script_location_id'>) => Promise<ScoutingOption>
  updateOption: (optionId: string, updates: Partial<ScoutingOption>) => Promise<void>
  deleteOption: (optionId: string) => Promise<void>
  setPrimaryOption: (optionId: string) => Promise<void>
}

export function useScoutingOptions(scriptLocationId: string | null): UseScoutingOptionsReturn {
  const [options, setOptions] = useState<ScoutingOptionWithPhotos[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = getSupabaseClient()

  const fetchOptions = useCallback(async () => {
    if (!scriptLocationId) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('scouting_options')
        .select(`
          *,
          location_photos (*)
        `)
        .eq('script_location_id', scriptLocationId)
        .order('is_primary', { ascending: false })
        .order('created_at')

      if (fetchError) throw fetchError

      // Sort photos within each option
      const sortedOptions = (data || []).map(opt => ({
        ...opt,
        location_photos: (opt.location_photos || []).sort(
          (a: LocationPhoto, b: LocationPhoto) => a.sort_order - b.sort_order
        )
      }))

      setOptions(sortedOptions)
    } catch (err) {
      console.error('Error fetching scouting options:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch options')
    } finally {
      setLoading(false)
    }
  }, [scriptLocationId, supabase])

  useEffect(() => {
    fetchOptions()
  }, [fetchOptions])

  const createOption = useCallback(async (
    data: Omit<ScoutingOptionInsert, 'script_location_id'>
  ): Promise<ScoutingOption> => {
    if (!scriptLocationId) throw new Error('No location selected')

    // Generate option label (A, B, C, etc.)
    const nextLabel = String.fromCharCode(65 + options.length) // A=65

    const { data: { user } } = await supabase.auth.getUser()

    const insertData: ScoutingOptionInsert = {
      ...data,
      script_location_id: scriptLocationId,
      option_label: nextLabel,
      created_by: user?.id || null,
    }

    const { data: newOption, error } = await supabase
      .from('scouting_options')
      .insert(insertData)
      .select()
      .single()

    if (error) throw error

    setOptions(prev => [...prev, { ...newOption, location_photos: [] }])
    return newOption
  }, [scriptLocationId, options.length, supabase])

  const updateOption = useCallback(async (optionId: string, updates: Partial<ScoutingOption>) => {
    const { error } = await supabase
      .from('scouting_options')
      .update(updates)
      .eq('id', optionId)

    if (error) throw error

    setOptions(prev => prev.map(opt =>
      opt.id === optionId ? { ...opt, ...updates } : opt
    ))
  }, [supabase])

  const deleteOption = useCallback(async (optionId: string) => {
    const { error } = await supabase
      .from('scouting_options')
      .delete()
      .eq('id', optionId)

    if (error) throw error

    setOptions(prev => prev.filter(opt => opt.id !== optionId))
  }, [supabase])

  const setPrimaryOption = useCallback(async (optionId: string) => {
    if (!scriptLocationId) return

    // Clear all primary flags for this location
    await supabase
      .from('scouting_options')
      .update({ is_primary: false })
      .eq('script_location_id', scriptLocationId)

    // Set the selected option as primary
    await supabase
      .from('scouting_options')
      .update({ is_primary: true })
      .eq('id', optionId)

    setOptions(prev => prev.map(opt => ({
      ...opt,
      is_primary: opt.id === optionId
    })))
  }, [scriptLocationId, supabase])

  return {
    options,
    loading,
    error,
    refetch: fetchOptions,
    createOption,
    updateOption,
    deleteOption,
    setPrimaryOption,
  }
}

// ============================================
// Location Photos Hook
// ============================================

interface UseLocationPhotosReturn {
  photos: LocationPhoto[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  uploadPhoto: (file: File, metadata?: Partial<LocationPhotoInsert>) => Promise<LocationPhoto>
  updatePhoto: (photoId: string, updates: Partial<LocationPhoto>) => Promise<void>
  deletePhoto: (photoId: string) => Promise<void>
  reorderPhotos: (photoIds: string[]) => Promise<void>
}

export function useLocationPhotos(scoutingOptionId: string | null): UseLocationPhotosReturn {
  const [photos, setPhotos] = useState<LocationPhoto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = getSupabaseClient()

  const fetchPhotos = useCallback(async () => {
    if (!scoutingOptionId) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('location_photos')
        .select('*')
        .eq('scouting_option_id', scoutingOptionId)
        .order('sort_order')

      if (fetchError) throw fetchError
      setPhotos(data || [])
    } catch (err) {
      console.error('Error fetching photos:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch photos')
    } finally {
      setLoading(false)
    }
  }, [scoutingOptionId, supabase])

  useEffect(() => {
    fetchPhotos()
  }, [fetchPhotos])

  const uploadPhoto = useCallback(async (
    file: File,
    metadata?: Partial<LocationPhotoInsert>
  ): Promise<LocationPhoto> => {
    if (!scoutingOptionId) throw new Error('No scouting option selected')

    // Upload to Cloudinary
    const cloudinaryUrl = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
    if (!cloudinaryUrl) throw new Error('Cloudinary not configured')

    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'cinera_locations')
    formData.append('folder', `cinera/locations/${scoutingOptionId}`)

    const cloudinaryResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudinaryUrl}/image/upload`,
      { method: 'POST', body: formData }
    )

    if (!cloudinaryResponse.ok) {
      throw new Error('Failed to upload to Cloudinary')
    }

    const cloudinaryData = await cloudinaryResponse.json()

    // Get user
    const { data: { user } } = await supabase.auth.getUser()

    // Create database record
    const photoData: LocationPhotoInsert = {
      scouting_option_id: scoutingOptionId,
      cloudinary_public_id: cloudinaryData.public_id,
      cloudinary_url: cloudinaryData.secure_url,
      thumbnail_url: cloudinaryData.secure_url.replace('/upload/', '/upload/c_thumb,w_300,h_200/'),
      file_name: file.name,
      width: cloudinaryData.width,
      height: cloudinaryData.height,
      format: cloudinaryData.format,
      bytes: cloudinaryData.bytes,
      sort_order: photos.length,
      uploaded_by: user?.id || null,
      ...metadata,
    }

    const { data: newPhoto, error } = await supabase
      .from('location_photos')
      .insert(photoData)
      .select()
      .single()

    if (error) throw error

    setPhotos(prev => [...prev, newPhoto])
    return newPhoto
  }, [scoutingOptionId, photos.length, supabase])

  const updatePhoto = useCallback(async (photoId: string, updates: Partial<LocationPhoto>) => {
    const { error } = await supabase
      .from('location_photos')
      .update(updates)
      .eq('id', photoId)

    if (error) throw error

    setPhotos(prev => prev.map(photo =>
      photo.id === photoId ? { ...photo, ...updates } : photo
    ))
  }, [supabase])

  const deletePhoto = useCallback(async (photoId: string) => {
    // Delete from database
    const { error } = await supabase
      .from('location_photos')
      .delete()
      .eq('id', photoId)

    if (error) throw error

    setPhotos(prev => prev.filter(p => p.id !== photoId))
  }, [supabase])

  const reorderPhotos = useCallback(async (photoIds: string[]) => {
    // Update sort_order for each photo
    const updates = photoIds.map((id, index) =>
      supabase
        .from('location_photos')
        .update({ sort_order: index })
        .eq('id', id)
    )

    await Promise.all(updates)

    // Reorder local state
    setPhotos(prev => {
      const photoMap = new Map(prev.map(p => [p.id, p]))
      return photoIds.map((id, index) => ({
        ...photoMap.get(id)!,
        sort_order: index
      }))
    })
  }, [supabase])

  return {
    photos,
    loading,
    error,
    refetch: fetchPhotos,
    uploadPhoto,
    updatePhoto,
    deletePhoto,
    reorderPhotos,
  }
}
