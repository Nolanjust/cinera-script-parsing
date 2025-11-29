import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  parseScreenplay,
  detectFlags,
  analyzeTone,
  extractPhysicalDescription
} from '@/lib/parsers/screenplay'
import type {
  ScriptInsert,
  ScriptLocationInsert,
  SceneInsert,
  ParsedScript
} from '@/types/database'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Check auth
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const projectId = formData.get('projectId') as string
    const title = formData.get('title') as string | null
    const version = formData.get('version') as string | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!projectId) {
      return NextResponse.json({ error: 'No project ID provided' }, { status: 400 })
    }

    // Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id')
      .eq('id', projectId)
      .eq('user_id', user.id)
      .single()

    if (projectError || !project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    // Parse the screenplay
    let parsed: ParsedScript
    try {
      parsed = await parseScreenplay(file)
    } catch (parseError) {
      console.error('Parse error:', parseError)
      return NextResponse.json({
        error: 'Failed to parse screenplay',
        details: parseError instanceof Error ? parseError.message : 'Unknown error'
      }, { status: 400 })
    }

    // Create script record
    const scriptData: ScriptInsert = {
      project_id: projectId,
      title: title || parsed.title || file.name.replace(/\.[^/.]+$/, ''),
      version: version || null,
      file_url: null,
      file_name: file.name,
      total_pages: parsed.totalPages,
      parsed_at: new Date().toISOString(),
    }

    const { data: script, error: scriptError } = await supabase
      .from('scripts')
      .insert(scriptData)
      .select()
      .single()

    if (scriptError) {
      console.error('Script insert error:', scriptError)
      return NextResponse.json({ error: 'Failed to save script' }, { status: 500 })
    }

    // Create locations and scenes
    const locationResults = []
    const sceneResults = []

    for (let locIndex = 0; locIndex < parsed.locations.length; locIndex++) {
      const loc = parsed.locations[locIndex]

      // Create location
      const locationData: ScriptLocationInsert = {
        script_id: script.id,
        name: loc.name,
        normalized_name: loc.normalizedName,
        int_ext: loc.intExt,
        page_count: loc.scenes.reduce((sum) => sum + 1, 0), // Simplified
        status: 'scouting',
        sort_order: locIndex,
      }

      const { data: location, error: locError } = await supabase
        .from('script_locations')
        .insert(locationData)
        .select()
        .single()

      if (locError) {
        console.error('Location insert error:', locError)
        continue
      }

      locationResults.push(location)

      // Create scenes for this location
      for (let sceneIndex = 0; sceneIndex < loc.scenes.length; sceneIndex++) {
        const scene = loc.scenes[sceneIndex]

        // Analyze scene content
        const flags = detectFlags(scene.fullText)
        const tones = analyzeTone(scene.fullText)
        const physicalDesc = extractPhysicalDescription(scene.fullText.split('\n'))

        // Add night shoot flag if applicable
        if (scene.timeOfDay === 'NIGHT' && !flags.includes('Night Shoot')) {
          flags.push('Night Shoot')
        }

        const sceneData: SceneInsert = {
          script_id: script.id,
          script_location_id: location.id,
          scene_number: scene.sceneNumber,
          heading_raw: scene.headingRaw,
          sub_location: scene.subLocation,
          int_ext: scene.intExt,
          time_of_day: scene.timeOfDay,
          page_start: scene.pageStart,
          page_end: null,
          page_count: null,
          action_summary: scene.actionSummary,
          characters: scene.characters,
          tone_tags: tones,
          physical_description: physicalDesc || null,
          flags: flags.length > 0 ? flags : null,
          scout_notes: null,
          sort_order: sceneIndex,
        }

        const { data: sceneRecord, error: sceneError } = await supabase
          .from('scenes')
          .insert(sceneData)
          .select()
          .single()

        if (sceneError) {
          console.error('Scene insert error:', sceneError)
          continue
        }

        sceneResults.push(sceneRecord)
      }
    }

    // Update script with final counts
    await supabase
      .from('scripts')
      .update({
        total_scenes: sceneResults.length,
        total_locations: locationResults.length,
      })
      .eq('id', script.id)

    return NextResponse.json({
      success: true,
      script: {
        ...script,
        total_scenes: sceneResults.length,
        total_locations: locationResults.length,
      },
      locations: locationResults,
      scenes: sceneResults,
    })

  } catch (error) {
    console.error('Script parse error:', error)
    return NextResponse.json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
