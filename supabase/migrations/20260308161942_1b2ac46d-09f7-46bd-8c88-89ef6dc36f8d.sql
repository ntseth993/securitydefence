
-- Persons watchlist table
CREATE TABLE public.persons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  full_name TEXT NOT NULL,
  national_id TEXT,
  age INTEGER,
  gender TEXT,
  nationality TEXT,
  address TEXT,
  criminal_record TEXT,
  is_flagged BOOLEAN NOT NULL DEFAULT false,
  photo_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Detection events table
CREATE TABLE public.detections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  person_id UUID REFERENCES public.persons(id) ON DELETE SET NULL,
  camera_id TEXT NOT NULL,
  camera_name TEXT NOT NULL,
  camera_location TEXT NOT NULL,
  detection_type TEXT NOT NULL DEFAULT 'person',
  label TEXT,
  confidence REAL NOT NULL DEFAULT 0,
  bbox_x REAL,
  bbox_y REAL,
  bbox_w REAL,
  bbox_h REAL,
  plate_number TEXT,
  vehicle_type TEXT,
  vehicle_color TEXT,
  is_flagged BOOLEAN NOT NULL DEFAULT false,
  matched BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- AI analysis results table
CREATE TABLE public.ai_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  detection_id UUID REFERENCES public.detections(id) ON DELETE CASCADE NOT NULL,
  analysis_text TEXT NOT NULL,
  model_used TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_analyses ENABLE ROW LEVEL SECURITY;

-- RLS policies for persons
CREATE POLICY "Users can view their own persons" ON public.persons FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own persons" ON public.persons FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own persons" ON public.persons FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own persons" ON public.persons FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS policies for detections
CREATE POLICY "Users can view their own detections" ON public.detections FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own detections" ON public.detections FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- RLS policies for ai_analyses
CREATE POLICY "Users can view their own analyses" ON public.ai_analyses FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own analyses" ON public.ai_analyses FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX idx_detections_camera ON public.detections(camera_id);
CREATE INDEX idx_detections_person ON public.detections(person_id);
CREATE INDEX idx_detections_created ON public.detections(created_at DESC);
CREATE INDEX idx_persons_flagged ON public.persons(is_flagged) WHERE is_flagged = true;
CREATE INDEX idx_persons_national_id ON public.persons(national_id);
