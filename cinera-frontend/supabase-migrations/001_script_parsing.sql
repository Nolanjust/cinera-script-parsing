-- CINERA Script Parsing Database Schema
-- Migration: 001_script_parsing.sql
-- Description: Core tables for script upload, parsing, and location scouting

-- ============================================================================
-- PROJECTS TABLE
-- Stores film project information
-- ============================================================================

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'completed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_projects_user ON projects(user_id);
CREATE INDEX idx_projects_status ON projects(status);

-- ============================================================================
-- SCRIPTS TABLE
-- Stores parsed script files and metadata
-- ============================================================================

CREATE TABLE IF NOT EXISTS scripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  version TEXT,
  file_url TEXT,
  file_name TEXT,
  total_pages INTEGER,
  total_scenes INTEGER,
  total_locations INTEGER,
  parsed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_scripts_project ON scripts(project_id);

-- ============================================================================
-- SCRIPT LOCATIONS TABLE
-- Unique locations derived from script parsing
-- ============================================================================

CREATE TABLE IF NOT EXISTS script_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  script_id UUID NOT NULL REFERENCES scripts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  int_ext TEXT CHECK (int_ext IN ('INT', 'EXT', 'INT/EXT')),
  scene_count INTEGER DEFAULT 0,
  page_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'scouting' CHECK (status IN ('scouting', 'shortlisted', 'confirmed', 'permitted', 'wrapped')),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_script_locations_script ON script_locations(script_id);
CREATE INDEX idx_script_locations_status ON script_locations(status);

-- ============================================================================
-- SCENES TABLE
-- Parsed scenes from scripts with stable GUIDs
-- ============================================================================

CREATE TABLE IF NOT EXISTS scenes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  script_id UUID NOT NULL REFERENCES scripts(id) ON DELETE CASCADE,
  script_location_id UUID NOT NULL REFERENCES script_locations(id) ON DELETE CASCADE,
  scene_number INTEGER NOT NULL,
  heading_raw TEXT NOT NULL,
  sub_location TEXT,
  int_ext TEXT CHECK (int_ext IN ('INT', 'EXT', 'INT/EXT')),
  time_of_day TEXT,
  page_start INTEGER,
  page_end INTEGER,
  page_count TEXT,
  action_summary TEXT,
  characters TEXT[],
  tone_tags TEXT[],
  physical_description TEXT,
  flags TEXT[],
  scout_notes TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_scenes_script ON scenes(script_id);
CREATE INDEX idx_scenes_location ON scenes(script_location_id);
CREATE INDEX idx_scenes_flags ON scenes USING GIN(flags);

-- ============================================================================
-- SCOUTING OPTIONS TABLE
-- Real-world location options for script locations
-- ============================================================================

CREATE TABLE IF NOT EXISTS scouting_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  script_location_id UUID NOT NULL REFERENCES script_locations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  option_type TEXT DEFAULT 'practical' CHECK (option_type IN ('practical', 'build', 'hybrid', 'virtual')),
  option_label TEXT,
  scene_coverage UUID[],
  covers_all_scenes BOOLEAN DEFAULT false,
  match_score INTEGER,
  is_primary BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'visited', 'shortlisted', 'rejected', 'confirmed')),
  scout_notes TEXT,
  contact_info TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_scouting_options_location ON scouting_options(script_location_id);
CREATE INDEX idx_scouting_options_status ON scouting_options(status);
CREATE INDEX idx_scouting_options_primary ON scouting_options(is_primary) WHERE is_primary = true;

-- ============================================================================
-- LOCATION PHOTOS TABLE
-- Photos for scouting options
-- ============================================================================

CREATE TABLE IF NOT EXISTS location_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scouting_option_id UUID NOT NULL REFERENCES scouting_options(id) ON DELETE CASCADE,
  cloudinary_public_id TEXT NOT NULL,
  cloudinary_url TEXT NOT NULL,
  thumbnail_url TEXT,
  file_name TEXT,
  width INTEGER,
  height INTEGER,
  format TEXT,
  bytes INTEGER,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  captured_at TIMESTAMP WITH TIME ZONE,
  caption TEXT,
  category TEXT CHECK (category IN ('exterior', 'interior', 'detail', 'aerial', 'street', 'other')),
  scene_tags UUID[],
  sort_order INTEGER DEFAULT 0,
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_location_photos_option ON location_photos(scouting_option_id);
CREATE INDEX idx_location_photos_category ON location_photos(category);

-- ============================================================================
-- LOCATION DOCUMENTS TABLE
-- Documents for locations (permits, agreements, etc.)
-- ============================================================================

CREATE TABLE IF NOT EXISTS location_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  script_location_id UUID NOT NULL REFERENCES script_locations(id) ON DELETE CASCADE,
  scouting_option_id UUID REFERENCES scouting_options(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  document_type TEXT CHECK (document_type IN ('agreement', 'insurance', 'permit', 'tech_scout', 'notification', 'other')),
  cloudinary_public_id TEXT,
  cloudinary_url TEXT,
  file_name TEXT,
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_location_documents_location ON location_documents(script_location_id);
CREATE INDEX idx_location_documents_option ON location_documents(scouting_option_id);

-- ============================================================================
-- LOCATION NOTES TABLE
-- Notes and comments for locations
-- ============================================================================

CREATE TABLE IF NOT EXISTS location_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  script_location_id UUID NOT NULL REFERENCES script_locations(id) ON DELETE CASCADE,
  scouting_option_id UUID REFERENCES scouting_options(id) ON DELETE SET NULL,
  scene_id UUID REFERENCES scenes(id) ON DELETE SET NULL,
  parent_note_id UUID REFERENCES location_notes(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_location_notes_location ON location_notes(script_location_id);
CREATE INDEX idx_location_notes_option ON location_notes(scouting_option_id);

-- ============================================================================
-- UPDATED TIMESTAMP TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER projects_updated_at BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER scripts_updated_at BEFORE UPDATE ON scripts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER script_locations_updated_at BEFORE UPDATE ON script_locations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER scenes_updated_at BEFORE UPDATE ON scenes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER scouting_options_updated_at BEFORE UPDATE ON scouting_options
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER location_notes_updated_at BEFORE UPDATE ON location_notes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE script_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE scenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE scouting_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_notes ENABLE ROW LEVEL SECURITY;

-- Projects: Users can manage their own projects
CREATE POLICY projects_user_access ON projects
  FOR ALL USING (user_id = auth.uid());

-- Scripts: Users can manage scripts in their projects
CREATE POLICY scripts_user_access ON scripts
  FOR ALL USING (
    project_id IN (SELECT id FROM projects WHERE user_id = auth.uid())
  );

-- Script Locations: Users can manage locations in their scripts
CREATE POLICY script_locations_user_access ON script_locations
  FOR ALL USING (
    script_id IN (
      SELECT s.id FROM scripts s
      JOIN projects p ON s.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- Scenes: Users can manage scenes in their scripts
CREATE POLICY scenes_user_access ON scenes
  FOR ALL USING (
    script_id IN (
      SELECT s.id FROM scripts s
      JOIN projects p ON s.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- Scouting Options: Users can manage options for their locations
CREATE POLICY scouting_options_user_access ON scouting_options
  FOR ALL USING (
    script_location_id IN (
      SELECT sl.id FROM script_locations sl
      JOIN scripts s ON sl.script_id = s.id
      JOIN projects p ON s.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- Location Photos: Users can manage photos for their scouting options
CREATE POLICY location_photos_user_access ON location_photos
  FOR ALL USING (
    scouting_option_id IN (
      SELECT so.id FROM scouting_options so
      JOIN script_locations sl ON so.script_location_id = sl.id
      JOIN scripts s ON sl.script_id = s.id
      JOIN projects p ON s.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- Location Documents: Users can manage documents for their locations
CREATE POLICY location_documents_user_access ON location_documents
  FOR ALL USING (
    script_location_id IN (
      SELECT sl.id FROM script_locations sl
      JOIN scripts s ON sl.script_id = s.id
      JOIN projects p ON s.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- Location Notes: Users can manage notes for their locations
CREATE POLICY location_notes_user_access ON location_notes
  FOR ALL USING (
    script_location_id IN (
      SELECT sl.id FROM script_locations sl
      JOIN scripts s ON sl.script_id = s.id
      JOIN projects p ON s.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE projects IS 'Film production projects';
COMMENT ON TABLE scripts IS 'Uploaded and parsed screenplays';
COMMENT ON TABLE script_locations IS 'Unique locations extracted from scripts';
COMMENT ON TABLE scenes IS 'Individual scenes with stable GUIDs that survive renumbering';
COMMENT ON TABLE scouting_options IS 'Real-world location options for script locations';
COMMENT ON TABLE location_photos IS 'Photos uploaded during location scouting';
COMMENT ON TABLE location_documents IS 'Documents related to locations (permits, agreements, etc.)';
COMMENT ON TABLE location_notes IS 'Notes and comments for locations';

COMMENT ON COLUMN scenes.flags IS 'Production flags: Vehicles, Firearms, Stunts, Fire/Pyro, Water, Crowds, Animals, Minors, Nudity/Intimacy, Aerial, Night Shoot, Rain/Weather, Special Equipment';
COMMENT ON COLUMN scenes.tone_tags IS 'Scene mood/atmosphere: Tense, Suspenseful, Intimate, Romantic, Chaotic, etc.';
COMMENT ON COLUMN scouting_options.option_type IS 'practical = real location, build = constructed set, hybrid = mix, virtual = virtual production';
