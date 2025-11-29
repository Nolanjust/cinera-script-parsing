// Database types for CINERA Script Parsing
// These match the Supabase schema in supabase-migrations/001_script_parsing.sql

export type ProjectStatus = 'active' | 'archived' | 'completed';
export type IntExt = 'INT' | 'EXT' | 'INT/EXT';
export type LocationStatus = 'scouting' | 'shortlisted' | 'confirmed' | 'permitted' | 'wrapped';
export type OptionType = 'practical' | 'build' | 'hybrid' | 'virtual';
export type OptionStatus = 'new' | 'visited' | 'shortlisted' | 'rejected' | 'confirmed';
export type PhotoCategory = 'exterior' | 'interior' | 'detail' | 'aerial' | 'street' | 'other';
export type DocumentType = 'agreement' | 'insurance' | 'permit' | 'tech_scout' | 'notification' | 'other';

// Tone tags for scenes
export const TONE_TAGS = [
  'Tense',
  'Suspenseful',
  'Intimate',
  'Romantic',
  'Chaotic',
  'Frantic',
  'Somber',
  'Melancholic',
  'Comedic',
  'Light',
  'Confrontational',
  'Quiet',
  'Reflective',
  'Triumphant',
  'Cathartic',
  'Mysterious',
  'Eerie',
  'Nostalgic',
  'Wistful',
  'Hopeful',
  'Optimistic',
  'Desperate',
  'Urgent',
] as const;

export type ToneTag = typeof TONE_TAGS[number];

// Logistical flags
export const LOGISTICAL_FLAGS = [
  'Vehicles',
  'Firearms',
  'Stunts',
  'Fire/Pyro',
  'Water',
  'Crowds',
  'Animals',
  'Minors',
  'Nudity/Intimacy',
  'Aerial',
  'Night Shoot',
  'Rain/Weather',
  'Special Equipment',
] as const;

export type LogisticalFlag = typeof LOGISTICAL_FLAGS[number];

// Time of day options
export const TIME_OF_DAY = [
  'DAY',
  'NIGHT',
  'DAWN',
  'DUSK',
  'MORNING',
  'AFTERNOON',
  'EVENING',
  'CONTINUOUS',
  'LATER',
  'SAME',
  'MOMENTS LATER',
] as const;

export type TimeOfDay = typeof TIME_OF_DAY[number];

// ============================================
// Database Row Types
// ============================================

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface Script {
  id: string;
  project_id: string;
  title: string;
  version: string | null;
  file_url: string | null;
  file_name: string | null;
  total_pages: number | null;
  total_scenes: number | null;
  total_locations: number | null;
  parsed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScriptLocation {
  id: string;
  script_id: string;
  name: string;
  normalized_name: string;
  int_ext: IntExt | null;
  scene_count: number;
  page_count: number;
  status: LocationStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Scene {
  id: string;
  script_id: string;
  script_location_id: string;
  scene_number: number;
  heading_raw: string;
  sub_location: string | null;
  int_ext: IntExt | null;
  time_of_day: string | null;
  page_start: number | null;
  page_end: number | null;
  page_count: string | null;
  action_summary: string | null;
  characters: string[] | null;
  tone_tags: string[] | null;
  physical_description: string | null;
  flags: string[] | null;
  scout_notes: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ScoutingOption {
  id: string;
  script_location_id: string;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  option_type: OptionType;
  option_label: string | null;
  scene_coverage: string[] | null;
  covers_all_scenes: boolean;
  match_score: number | null;
  is_primary: boolean;
  status: OptionStatus;
  scout_notes: string | null;
  contact_info: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LocationPhoto {
  id: string;
  scouting_option_id: string;
  cloudinary_public_id: string;
  cloudinary_url: string;
  thumbnail_url: string | null;
  file_name: string | null;
  width: number | null;
  height: number | null;
  format: string | null;
  bytes: number | null;
  latitude: number | null;
  longitude: number | null;
  captured_at: string | null;
  caption: string | null;
  category: PhotoCategory | null;
  scene_tags: string[] | null;
  sort_order: number;
  uploaded_by: string | null;
  created_at: string;
}

export interface LocationDocument {
  id: string;
  script_location_id: string;
  scouting_option_id: string | null;
  name: string;
  document_type: DocumentType | null;
  cloudinary_public_id: string | null;
  cloudinary_url: string | null;
  file_name: string | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface LocationNote {
  id: string;
  script_location_id: string;
  scouting_option_id: string | null;
  scene_id: string | null;
  parent_note_id: string | null;
  content: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================
// Extended Types (with relations)
// ============================================

export interface ScriptWithLocations extends Script {
  script_locations: ScriptLocationWithScenes[];
}

export interface ScriptLocationWithScenes extends ScriptLocation {
  scenes: Scene[];
  scouting_options?: ScoutingOptionWithPhotos[];
}

export interface ScoutingOptionWithPhotos extends ScoutingOption {
  location_photos: LocationPhoto[];
}

export interface SceneWithLocation extends Scene {
  script_location: ScriptLocation;
}

// ============================================
// Insert Types (for creating new records)
// ============================================

export type ProjectInsert = Omit<Project, 'id' | 'created_at' | 'updated_at'>;
export type ScriptInsert = Omit<Script, 'id' | 'created_at' | 'updated_at' | 'total_scenes' | 'total_locations'>;
export type ScriptLocationInsert = Omit<ScriptLocation, 'id' | 'created_at' | 'updated_at' | 'scene_count'>;
export type SceneInsert = Omit<Scene, 'id' | 'created_at' | 'updated_at'>;
export type ScoutingOptionInsert = Omit<ScoutingOption, 'id' | 'created_at' | 'updated_at'>;
export type LocationPhotoInsert = Omit<LocationPhoto, 'id' | 'created_at'>;
export type LocationDocumentInsert = Omit<LocationDocument, 'id' | 'created_at'>;
export type LocationNoteInsert = Omit<LocationNote, 'id' | 'created_at' | 'updated_at'>;

// ============================================
// Parsed Script Types (from parser)
// ============================================

export interface ParsedScene {
  sceneNumber: number;
  headingRaw: string;
  location: string;
  subLocation: string | null;
  intExt: IntExt | null;
  timeOfDay: string | null;
  pageStart: number | null;
  actionSummary: string;
  characters: string[];
  fullText: string;
}

export interface ParsedLocation {
  name: string;
  normalizedName: string;
  intExt: IntExt | null;
  scenes: ParsedScene[];
}

export interface ParsedScript {
  title: string;
  locations: ParsedLocation[];
  totalScenes: number;
  totalPages: number;
}

// ============================================
// API Request/Response Types
// ============================================

export interface ParseScriptRequest {
  projectId: string;
  file: File;
  title?: string;
  version?: string;
}

export interface ParseScriptResponse {
  script: Script;
  locations: ScriptLocation[];
  scenes: Scene[];
}

export interface UpdateSceneRequest {
  tonesTags?: string[];
  physicalDescription?: string;
  scoutNotes?: string;
  flags?: string[];
}

export interface CreateScoutingOptionRequest {
  scriptLocationId: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  optionType?: OptionType;
  scoutNotes?: string;
}

export interface UploadPhotoRequest {
  scoutingOptionId: string;
  file: File;
  caption?: string;
  category?: PhotoCategory;
  sceneTags?: string[];
}
