/**
 * CINERA Screenplay Parser
 *
 * Parses screenplay files (PDF, Fountain, FDX) and extracts:
 * - Scene headings with INT/EXT and time of day
 * - Locations grouped by name
 * - Action summaries
 * - Character names
 * - Physical descriptions
 * - Tone/mood analysis
 * - Logistical flags
 */

import { fountain } from 'fountain-js'
import type { ParsedScene, ParsedLocation, ParsedScript, IntExt, LogisticalFlag } from '@/types/database'

// Scene heading patterns
const SCENE_HEADING_PATTERN = /^(INT\.?\/EXT\.?|EXT\.?\/INT\.?|INT\.?|EXT\.?|I\/E\.?)\s+(.+?)(?:\s*[-–—]\s*(DAY|NIGHT|DAWN|DUSK|MORNING|AFTERNOON|EVENING|CONTINUOUS|LATER|SAME|MOMENTS LATER))?$/i

// Character name pattern (ALL CAPS at start of line, followed by dialogue)
const CHARACTER_PATTERN = /^([A-Z][A-Z\s\.\-']+)(?:\s*\([^)]+\))?$/

// Logistical flag keywords
const FLAG_KEYWORDS: Record<LogisticalFlag, string[]> = {
  'Vehicles': ['car', 'truck', 'motorcycle', 'vehicle', 'drives', 'driving', 'parks', 'parking', 'chase', 'crash', 'taxi', 'bus', 'van'],
  'Firearms': ['gun', 'pistol', 'rifle', 'shotgun', 'weapon', 'shoots', 'shooting', 'fires', 'firing', 'holster', 'bullet', 'ammunition'],
  'Stunts': ['falls', 'falling', 'jumps', 'jumping', 'fight', 'fighting', 'punch', 'punches', 'kick', 'kicks', 'crash', 'explosion', 'stunt'],
  'Fire/Pyro': ['fire', 'fires', 'flame', 'flames', 'burns', 'burning', 'smoke', 'explosion', 'candle', 'candles', 'torch'],
  'Water': ['pool', 'lake', 'river', 'ocean', 'sea', 'rain', 'raining', 'underwater', 'swims', 'swimming', 'wet', 'shower', 'bath'],
  'Crowds': ['crowd', 'crowds', 'packed', 'busy', 'hundreds', 'mob', 'protesters', 'audience', 'spectators', 'extras'],
  'Animals': ['dog', 'cat', 'horse', 'bird', 'animal', 'pet', 'creature', 'snake', 'fish'],
  'Minors': ['child', 'children', 'kid', 'kids', 'baby', 'babies', 'teenager', 'teen', 'school', 'boy', 'girl', 'infant', 'toddler'],
  'Nudity/Intimacy': ['nude', 'naked', 'sex', 'kiss', 'kisses', 'kissing', 'intimate', 'undresses', 'undressing', 'bedroom', 'makes love'],
  'Aerial': ['helicopter', 'drone', 'plane', 'airplane', 'aerial', 'flying', 'sky', 'aircraft'],
  'Night Shoot': [], // Detected from time of day
  'Rain/Weather': ['rain', 'raining', 'storm', 'stormy', 'snow', 'snowing', 'wind', 'windy', 'thunder', 'lightning', 'fog', 'foggy'],
  'Special Equipment': ['crane', 'dolly', 'steadicam', 'underwater', 'green screen', 'blue screen'],
}

// Tone keywords for analysis
const TONE_KEYWORDS: Record<string, string[]> = {
  'Tense': ['tension', 'tense', 'nervous', 'anxious', 'worried', 'fear', 'afraid', 'scared'],
  'Suspenseful': ['suspense', 'waiting', 'anticipation', 'dread', 'ominous', 'foreboding'],
  'Intimate': ['intimate', 'close', 'tender', 'gentle', 'soft', 'whisper', 'private'],
  'Romantic': ['romantic', 'love', 'passion', 'heart', 'desire', 'longing'],
  'Chaotic': ['chaos', 'chaotic', 'mayhem', 'pandemonium', 'frenzy', 'wild'],
  'Frantic': ['frantic', 'desperate', 'panicked', 'rushing', 'hurried', 'urgent'],
  'Somber': ['somber', 'solemn', 'grave', 'serious', 'heavy', 'weight'],
  'Melancholic': ['sad', 'melancholy', 'sorrow', 'grief', 'mourning', 'loss', 'tears', 'crying'],
  'Comedic': ['laugh', 'laughing', 'funny', 'humor', 'joke', 'comic', 'amusing'],
  'Light': ['light', 'bright', 'cheerful', 'happy', 'joy', 'playful'],
  'Confrontational': ['confrontation', 'argument', 'yelling', 'shouting', 'angry', 'rage', 'fury', 'fight'],
  'Quiet': ['quiet', 'silence', 'silent', 'still', 'calm', 'peaceful', 'serene'],
  'Reflective': ['reflect', 'think', 'ponder', 'contemplate', 'remember', 'memory', 'past'],
  'Mysterious': ['mystery', 'mysterious', 'strange', 'odd', 'curious', 'unknown', 'secret'],
  'Eerie': ['eerie', 'creepy', 'unsettling', 'disturbing', 'haunting', 'ghostly'],
  'Desperate': ['desperate', 'desperation', 'hopeless', 'last chance', 'no choice'],
  'Triumphant': ['triumph', 'victory', 'win', 'success', 'accomplish', 'achieve'],
}

/**
 * Parse a Fountain-formatted screenplay string
 */
export function parseFountain(content: string): ParsedScript {
  const parsed = fountain.parse(content)
  const scenes: ParsedScene[] = []
  const locationMap = new Map<string, ParsedLocation>()

  let currentScene: Partial<ParsedScene> | null = null
  let sceneNumber = 0
  let currentActionLines: string[] = []
  let currentCharacters = new Set<string>()

  // Process each token from fountain parser
  for (const token of parsed.tokens || []) {
    if (token.type === 'scene_heading') {
      // Save previous scene
      if (currentScene && currentScene.headingRaw) {
        currentScene.actionSummary = currentActionLines.slice(0, 3).join(' ').substring(0, 500)
        currentScene.characters = Array.from(currentCharacters)
        currentScene.fullText = currentActionLines.join('\n')
        scenes.push(currentScene as ParsedScene)

        // Add to location map
        addSceneToLocation(locationMap, currentScene as ParsedScene)
      }

      // Start new scene
      sceneNumber++
      const headingText = token.text || ''
      const parsedHeading = parseSceneHeading(headingText)

      currentScene = {
        sceneNumber,
        headingRaw: headingText,
        location: parsedHeading.location,
        subLocation: parsedHeading.subLocation,
        intExt: parsedHeading.intExt,
        timeOfDay: parsedHeading.timeOfDay,
        pageStart: null,
        actionSummary: '',
        characters: [],
        fullText: '',
      }
      currentActionLines = []
      currentCharacters = new Set()
    } else if (token.type === 'action' && currentScene) {
      currentActionLines.push(token.text || '')
    } else if (token.type === 'character' && currentScene) {
      const charName = (token.text || '').replace(/\s*\([^)]+\)\s*$/, '').trim()
      if (charName && charName.length > 1) {
        currentCharacters.add(charName)
      }
    }
  }

  // Save last scene
  if (currentScene && currentScene.headingRaw) {
    currentScene.actionSummary = currentActionLines.slice(0, 3).join(' ').substring(0, 500)
    currentScene.characters = Array.from(currentCharacters)
    currentScene.fullText = currentActionLines.join('\n')
    scenes.push(currentScene as ParsedScene)
    addSceneToLocation(locationMap, currentScene as ParsedScene)
  }

  // Convert location map to array
  const locations = Array.from(locationMap.values())

  // Determine INT/EXT for each location based on scenes
  for (const location of locations) {
    const intExts = new Set(location.scenes.map(s => s.intExt).filter(Boolean))
    if (intExts.has('INT') && intExts.has('EXT')) {
      location.intExt = 'INT/EXT'
    } else if (intExts.has('INT')) {
      location.intExt = 'INT'
    } else if (intExts.has('EXT')) {
      location.intExt = 'EXT'
    }
  }

  return {
    title: parsed.title?.text || 'Untitled',
    locations,
    totalScenes: scenes.length,
    totalPages: Math.ceil(scenes.length / 1.5), // Rough estimate
  }
}

/**
 * Parse a PDF screenplay (extracts text and parses as screenplay)
 */
export async function parsePDF(arrayBuffer: ArrayBuffer): Promise<ParsedScript> {
  // Dynamic import for pdfjs-dist (only on server/client when needed)
  const pdfjsLib = await import('pdfjs-dist')

  // Set worker source
  pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const textContent: string[] = []

  // Extract text from each page
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const pageText = content.items
      .map((item: { str?: string }) => item.str || '')
      .join(' ')
    textContent.push(pageText)
  }

  // Join all pages and parse
  const fullText = textContent.join('\n')
  return parseRawScreenplay(fullText, pdf.numPages)
}

/**
 * Parse raw screenplay text (from PDF or plain text)
 */
export function parseRawScreenplay(text: string, totalPages?: number): ParsedScript {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  const scenes: ParsedScene[] = []
  const locationMap = new Map<string, ParsedLocation>()

  let currentScene: Partial<ParsedScene> | null = null
  let sceneNumber = 0
  let currentActionLines: string[] = []
  let currentCharacters = new Set<string>()
  let estimatedPage = 1
  let linesSinceLastScene = 0

  for (const line of lines) {
    linesSinceLastScene++

    // Check if line is a scene heading
    const headingMatch = line.match(SCENE_HEADING_PATTERN)

    if (headingMatch) {
      // Save previous scene
      if (currentScene && currentScene.headingRaw) {
        currentScene.actionSummary = currentActionLines.slice(0, 3).join(' ').substring(0, 500)
        currentScene.characters = Array.from(currentCharacters)
        currentScene.fullText = currentActionLines.join('\n')
        scenes.push(currentScene as ParsedScene)
        addSceneToLocation(locationMap, currentScene as ParsedScene)
      }

      // Estimate page number (roughly 55 lines per page)
      estimatedPage = Math.ceil(linesSinceLastScene / 55) + (currentScene?.pageStart || 1)

      // Start new scene
      sceneNumber++
      const parsed = parseSceneHeading(line)

      currentScene = {
        sceneNumber,
        headingRaw: line,
        location: parsed.location,
        subLocation: parsed.subLocation,
        intExt: parsed.intExt,
        timeOfDay: parsed.timeOfDay,
        pageStart: estimatedPage,
        actionSummary: '',
        characters: [],
        fullText: '',
      }
      currentActionLines = []
      currentCharacters = new Set()
      linesSinceLastScene = 0
    } else if (currentScene) {
      // Check for character names
      const charMatch = line.match(CHARACTER_PATTERN)
      if (charMatch && charMatch[1].length > 1 && charMatch[1].length < 30) {
        currentCharacters.add(charMatch[1].trim())
      }

      // Add to action lines if it looks like action/description
      if (!charMatch && line.length > 20 && !line.startsWith('(')) {
        currentActionLines.push(line)
      }
    }
  }

  // Save last scene
  if (currentScene && currentScene.headingRaw) {
    currentScene.actionSummary = currentActionLines.slice(0, 3).join(' ').substring(0, 500)
    currentScene.characters = Array.from(currentCharacters)
    currentScene.fullText = currentActionLines.join('\n')
    scenes.push(currentScene as ParsedScene)
    addSceneToLocation(locationMap, currentScene as ParsedScene)
  }

  // Convert location map to array
  const locations = Array.from(locationMap.values())

  // Determine INT/EXT for each location
  for (const location of locations) {
    const intExts = new Set(location.scenes.map(s => s.intExt).filter(Boolean))
    if (intExts.has('INT') && intExts.has('EXT')) {
      location.intExt = 'INT/EXT'
    } else if (intExts.has('INT')) {
      location.intExt = 'INT'
    } else if (intExts.has('EXT')) {
      location.intExt = 'EXT'
    }
  }

  return {
    title: 'Untitled',
    locations,
    totalScenes: scenes.length,
    totalPages: totalPages || Math.ceil(scenes.length / 1.5),
  }
}

/**
 * Parse a scene heading line
 */
function parseSceneHeading(heading: string): {
  location: string
  subLocation: string | null
  intExt: IntExt | null
  timeOfDay: string | null
} {
  const match = heading.match(SCENE_HEADING_PATTERN)

  if (!match) {
    return {
      location: heading,
      subLocation: null,
      intExt: null,
      timeOfDay: null,
    }
  }

  const intExtRaw = match[1].toUpperCase().replace(/\./g, '')
  let intExt: IntExt | null = null

  if (intExtRaw.includes('INT') && intExtRaw.includes('EXT')) {
    intExt = 'INT/EXT'
  } else if (intExtRaw.includes('INT')) {
    intExt = 'INT'
  } else if (intExtRaw.includes('EXT')) {
    intExt = 'EXT'
  }

  const locationPart = match[2].trim()
  const timeOfDay = match[3]?.toUpperCase() || null

  // Split location into main location and sub-location
  const locationParts = locationPart.split(/\s*[-–—]\s*/)
  const location = locationParts[0].trim()
  const subLocation = locationParts.length > 1 ? locationParts.slice(1).join(' - ').trim() : null

  return {
    location,
    subLocation,
    intExt,
    timeOfDay,
  }
}

/**
 * Add a scene to the location map
 */
function addSceneToLocation(locationMap: Map<string, ParsedLocation>, scene: ParsedScene): void {
  const normalizedName = scene.location.toLowerCase().trim()

  if (!locationMap.has(normalizedName)) {
    locationMap.set(normalizedName, {
      name: scene.location,
      normalizedName,
      intExt: scene.intExt,
      scenes: [],
    })
  }

  locationMap.get(normalizedName)!.scenes.push(scene)
}

/**
 * Detect logistical flags from scene text
 */
export function detectFlags(sceneText: string): LogisticalFlag[] {
  const flags: LogisticalFlag[] = []
  const lowerText = sceneText.toLowerCase()

  for (const [flag, keywords] of Object.entries(FLAG_KEYWORDS)) {
    if (keywords.length === 0) continue // Skip flags without keywords

    for (const keyword of keywords) {
      if (lowerText.includes(keyword)) {
        flags.push(flag as LogisticalFlag)
        break
      }
    }
  }

  return [...new Set(flags)]
}

/**
 * Analyze tone/mood from scene text
 */
export function analyzeTone(sceneText: string): string[] {
  const tones: string[] = []
  const lowerText = sceneText.toLowerCase()

  for (const [tone, keywords] of Object.entries(TONE_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerText.includes(keyword)) {
        tones.push(tone)
        break
      }
    }
  }

  // Limit to top 3 tones
  return tones.slice(0, 3)
}

/**
 * Extract physical description from action lines
 */
export function extractPhysicalDescription(actionLines: string[]): string {
  // Look for descriptive passages about the setting
  const descriptiveLines: string[] = []

  const settingKeywords = [
    'room', 'office', 'house', 'building', 'street', 'wall', 'floor', 'ceiling',
    'window', 'door', 'furniture', 'table', 'chair', 'desk', 'light', 'dark',
    'small', 'large', 'cramped', 'spacious', 'old', 'new', 'modern', 'vintage',
    'dirty', 'clean', 'cluttered', 'sparse', 'decorated', 'bare', 'worn', 'pristine'
  ]

  for (const line of actionLines.slice(0, 5)) {
    const lowerLine = line.toLowerCase()
    const hasSettingKeyword = settingKeywords.some(kw => lowerLine.includes(kw))

    // Look for lines that describe the space rather than action
    if (hasSettingKeyword && !line.match(/^\w+\s+(walks|runs|enters|exits|moves|looks|says)/i)) {
      descriptiveLines.push(line)
    }
  }

  return descriptiveLines.join(' ').substring(0, 1000) || ''
}

/**
 * Main parse function - handles multiple formats
 */
export async function parseScreenplay(file: File): Promise<ParsedScript> {
  const fileName = file.name.toLowerCase()

  if (fileName.endsWith('.fountain')) {
    const text = await file.text()
    return parseFountain(text)
  } else if (fileName.endsWith('.pdf')) {
    const arrayBuffer = await file.arrayBuffer()
    return parsePDF(arrayBuffer)
  } else if (fileName.endsWith('.txt')) {
    const text = await file.text()
    return parseRawScreenplay(text)
  } else {
    throw new Error(`Unsupported file format: ${fileName}`)
  }
}
