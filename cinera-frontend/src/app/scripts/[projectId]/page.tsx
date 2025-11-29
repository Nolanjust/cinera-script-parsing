'use client'

import { useState, useEffect, use } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'
import { useProjectScripts, useScript } from '@/hooks/useScript'
import Link from 'next/link'
import type { Project, Script, Scene } from '@/types/database'
import ScriptUploader from '@/components/script/ScriptUploader'
import LocationTree from '@/components/script/LocationTree'
import SceneDetail from '@/components/script/SceneDetail'
import ScoutingOptions from '@/components/script/ScoutingOptions'

type TabType = 'scenes' | 'scouting' | 'documents'

export default function ProjectScriptPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params)
  const [project, setProject] = useState<Project | null>(null)
  const [selectedScriptId, setSelectedScriptId] = useState<string | null>(null)
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null)
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabType>('scenes')
  const [showUploader, setShowUploader] = useState(false)

  const supabase = getSupabaseClient()
  const { scripts, loading: scriptsLoading, refetch: refetchScripts } = useProjectScripts(projectId)
  const { script, locations, loading: scriptLoading, updateScene } = useScript(selectedScriptId)

  // Fetch project details
  useEffect(() => {
    const fetchProject = async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single()

      if (!error && data) {
        setProject(data)
      }
    }
    fetchProject()
  }, [projectId, supabase])

  // Auto-select first script
  useEffect(() => {
    if (scripts.length > 0 && !selectedScriptId) {
      setSelectedScriptId(scripts[0].id)
    }
  }, [scripts, selectedScriptId])

  // Auto-select first location
  useEffect(() => {
    if (locations.length > 0 && !selectedLocationId) {
      setSelectedLocationId(locations[0].id)
    }
  }, [locations, selectedLocationId])

  const handleUploadSuccess = () => {
    setShowUploader(false)
    refetchScripts()
  }

  const handleSelectLocation = (locationId: string) => {
    setSelectedLocationId(locationId)
    setSelectedSceneId(null)
  }

  const handleSelectScene = (sceneId: string, locationId: string) => {
    setSelectedLocationId(locationId)
    setSelectedSceneId(sceneId)
  }

  const selectedLocation = locations.find(l => l.id === selectedLocationId)
  const selectedScene = selectedLocation?.scenes.find(s => s.id === selectedSceneId)

  const handleUpdateScene = async (updates: Partial<Scene>) => {
    if (selectedSceneId) {
      await updateScene(selectedSceneId, updates)
    }
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-gray-400">Loading project...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 flex-shrink-0">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/scripts" className="text-gray-500 hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white">{project.name}</h1>
              <p className="text-gray-500 text-sm">Script Management</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Script Selector */}
            {scripts.length > 0 && (
              <select
                value={selectedScriptId || ''}
                onChange={(e) => setSelectedScriptId(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500"
              >
                {scripts.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.title} {s.version ? `(${s.version})` : ''}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setShowUploader(true)}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-black rounded-lg font-medium hover:bg-amber-400 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Upload Script
            </button>
          </div>
        </div>
      </header>

      {/* Upload Modal */}
      {showUploader && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <div className="bg-gray-900 rounded-xl p-8 max-w-2xl w-full mx-4 relative">
            <button
              onClick={() => setShowUploader(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <h2 className="text-xl font-bold text-white mb-6">Upload Screenplay</h2>
            <ScriptUploader
              projectId={projectId}
              onSuccess={handleUploadSuccess}
              onError={(err) => console.error(err)}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      {scripts.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-20 h-20 mx-auto rounded-full bg-gray-900 flex items-center justify-center mb-6">
              <svg className="w-10 h-10 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No scripts uploaded</h3>
            <p className="text-gray-500 mb-6">Upload your first screenplay to get started</p>
            <button
              onClick={() => setShowUploader(true)}
              className="px-6 py-3 bg-amber-500 text-black rounded-lg font-medium hover:bg-amber-400 transition-colors"
            >
              Upload Screenplay
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar - Location Tree */}
          <div className="w-80 border-r border-gray-800 overflow-y-auto">
            <LocationTree
              locations={locations}
              selectedLocationId={selectedLocationId}
              selectedSceneId={selectedSceneId}
              onSelectLocation={handleSelectLocation}
              onSelectScene={handleSelectScene}
            />
          </div>

          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto">
            {/* Tabs */}
            <div className="border-b border-gray-800 px-6">
              <div className="flex gap-6">
                {(['scenes', 'scouting', 'documents'] as TabType[]).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-4 text-sm font-medium border-b-2 transition-colors capitalize ${
                      activeTab === tab
                        ? 'border-amber-500 text-white'
                        : 'border-transparent text-gray-500 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-6">
              {activeTab === 'scenes' && (
                <>
                  {selectedScene ? (
                    <SceneDetail
                      scene={selectedScene}
                      onUpdate={handleUpdateScene}
                    />
                  ) : selectedLocation ? (
                    <div className="space-y-6">
                      <div>
                        <h2 className="text-xl font-semibold text-white mb-1">
                          {selectedLocation.name}
                        </h2>
                        <p className="text-gray-500">
                          {selectedLocation.int_ext} • {selectedLocation.scene_count} scenes
                        </p>
                      </div>
                      <div className="grid gap-4">
                        {selectedLocation.scenes.map(scene => (
                          <button
                            key={scene.id}
                            onClick={() => setSelectedSceneId(scene.id)}
                            className="text-left bg-gray-900 border border-gray-800 rounded-lg p-4 hover:border-gray-700 transition-colors"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm text-gray-500">Scene {scene.scene_number}</span>
                              {scene.time_of_day && (
                                <span className="text-xs text-gray-500">{scene.time_of_day}</span>
                              )}
                            </div>
                            <p className="text-white font-medium">{scene.heading_raw}</p>
                            {scene.action_summary && (
                              <p className="text-gray-500 text-sm mt-1 line-clamp-2">
                                {scene.action_summary}
                              </p>
                            )}
                            {scene.flags && scene.flags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {scene.flags.map(flag => (
                                  <span
                                    key={flag}
                                    className="px-2 py-0.5 text-xs bg-amber-500/10 text-amber-500 rounded"
                                  >
                                    {flag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-gray-500 py-12">
                      Select a location from the sidebar
                    </div>
                  )}
                </>
              )}

              {activeTab === 'scouting' && selectedLocation && (
                <ScoutingOptions
                  scriptLocationId={selectedLocation.id}
                  locationName={selectedLocation.name}
                  scenes={selectedLocation.scenes}
                />
              )}

              {activeTab === 'documents' && (
                <div className="text-center text-gray-500 py-12">
                  Document management coming soon
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
