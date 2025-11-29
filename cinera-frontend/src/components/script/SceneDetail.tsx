'use client'

import { useState } from 'react'
import type { Scene } from '@/types/database'
import { TONE_TAGS, LOGISTICAL_FLAGS } from '@/types/database'

interface SceneDetailProps {
  scene: Scene
  onUpdate: (updates: Partial<Scene>) => Promise<void>
}

export default function SceneDetail({ scene, onUpdate }: SceneDetailProps) {
  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [notes, setNotes] = useState(scene.scout_notes || '')
  const [isSaving, setIsSaving] = useState(false)

  const handleSaveNotes = async () => {
    setIsSaving(true)
    try {
      await onUpdate({ scout_notes: notes })
      setIsEditingNotes(false)
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleTone = async (tone: string) => {
    const currentTones = scene.tone_tags || []
    const newTones = currentTones.includes(tone)
      ? currentTones.filter(t => t !== tone)
      : [...currentTones, tone]
    await onUpdate({ tone_tags: newTones })
  }

  const handleToggleFlag = async (flag: string) => {
    const currentFlags = scene.flags || []
    const newFlags = currentFlags.includes(flag)
      ? currentFlags.filter(f => f !== flag)
      : [...currentFlags, flag]
    await onUpdate({ flags: newFlags })
  }

  const getTimeIcon = () => {
    switch (scene.time_of_day?.toUpperCase()) {
      case 'DAY':
        return (
          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-yellow-500/10 text-yellow-400">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
            </svg>
            <span className="text-sm">{scene.time_of_day}</span>
          </div>
        )
      case 'NIGHT':
        return (
          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-blue-500/10 text-blue-400">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
            </svg>
            <span className="text-sm">{scene.time_of_day}</span>
          </div>
        )
      default:
        return scene.time_of_day ? (
          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-gray-700 text-gray-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm">{scene.time_of_day}</span>
          </div>
        ) : null
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Scene Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-400 mb-1">
            <span>Scene {scene.scene_number}</span>
            {scene.page_start && (
              <>
                <span>•</span>
                <span>Page {scene.page_start}</span>
              </>
            )}
            {scene.page_count && (
              <>
                <span>•</span>
                <span>{scene.page_count} pages</span>
              </>
            )}
          </div>
          <h2 className="text-xl font-semibold text-white">
            {scene.heading_raw}
          </h2>
        </div>
        {getTimeIcon()}
      </div>

      {/* Flags */}
      {scene.flags && scene.flags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {scene.flags.map(flag => (
            <span
              key={flag}
              className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500"
            >
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {flag}
            </span>
          ))}
        </div>
      )}

      {/* Action Summary */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-2">
          Action Summary
        </h3>
        <p className="text-gray-300 text-sm leading-relaxed">
          {scene.action_summary || 'No action summary available'}
        </p>
      </div>

      {/* Characters */}
      {scene.characters && scene.characters.length > 0 && (
        <div className="bg-gray-800 rounded-lg p-4">
          <h3 className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Characters
          </h3>
          <div className="flex flex-wrap gap-2">
            {scene.characters.map(char => (
              <span
                key={char}
                className="px-3 py-1 rounded-lg text-sm bg-gray-700 text-white"
              >
                {char}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Tone & Mood */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-2">
          Tone & Mood
        </h3>
        <div className="flex flex-wrap gap-2">
          {(scene.tone_tags || []).map(tone => (
            <button
              key={tone}
              onClick={() => handleToggleTone(tone)}
              className="px-3 py-1 rounded-full text-sm bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 transition-colors"
            >
              {tone}
            </button>
          ))}
          <div className="relative group">
            <button className="px-3 py-1 rounded-full text-sm text-gray-500 border border-dashed border-gray-600 hover:border-gray-500 transition-colors">
              + Add Tag
            </button>
            {/* Dropdown */}
            <div className="absolute top-full left-0 mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 max-h-48 overflow-y-auto min-w-[160px]">
              {TONE_TAGS.filter(t => !(scene.tone_tags || []).includes(t)).map(tone => (
                <button
                  key={tone}
                  onClick={() => handleToggleTone(tone)}
                  className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors"
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Physical Description */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-2">
          Physical Description
        </h3>
        {scene.physical_description ? (
          <p className="text-gray-300 text-sm leading-relaxed italic">
            &ldquo;{scene.physical_description}&rdquo;
          </p>
        ) : (
          <p className="text-gray-500 text-sm italic">
            No physical description extracted from script
          </p>
        )}
      </div>

      {/* Scout Notes */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
          Scout Notes
        </h3>

        {isEditingNotes ? (
          <div className="space-y-3">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add scouting observations, requirements, or concerns..."
              className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white text-sm resize-none h-24 focus:outline-none focus:border-amber-500 transition-colors"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setNotes(scene.scout_notes || '')
                  setIsEditingNotes(false)
                }}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNotes}
                disabled={isSaving}
                className="px-4 py-2 text-sm bg-amber-500 text-black rounded-lg hover:bg-amber-400 transition-colors disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Notes'}
              </button>
            </div>
          </div>
        ) : (
          <div
            onClick={() => setIsEditingNotes(true)}
            className="cursor-pointer hover:bg-gray-700 rounded-lg p-2 -m-2 transition-colors"
          >
            {scene.scout_notes ? (
              <p className="text-gray-300 text-sm">{scene.scout_notes}</p>
            ) : (
              <p className="text-gray-500 text-sm italic">
                Click to add scouting notes...
              </p>
            )}
          </div>
        )}
      </div>

      {/* Logistical Flags Editor */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-3">
          Logistical Requirements
        </h3>
        <div className="flex flex-wrap gap-2">
          {LOGISTICAL_FLAGS.map(flag => {
            const isActive = (scene.flags || []).includes(flag)
            return (
              <button
                key={flag}
                onClick={() => handleToggleFlag(flag)}
                className={`
                  px-3 py-1 rounded-full text-xs transition-colors
                  ${isActive
                    ? 'bg-amber-500/20 text-amber-500'
                    : 'bg-gray-700 text-gray-500 hover:text-gray-400'
                  }
                `}
              >
                {flag}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
