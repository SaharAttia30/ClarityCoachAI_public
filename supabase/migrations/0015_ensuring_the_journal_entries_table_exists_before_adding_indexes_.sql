CREATE TABLE IF NOT EXISTS public.journal_entries (
  id UUID NOT NULL DEFAULT uuid_generate_v4(),
  entry_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  user_id UUID NOT NULL,
  mood_score INTEGER,
  is_voice_entry BOOLEAN DEFAULT FALSE,
  voice_recording_url TEXT,
  ai_generated_summary TEXT,
  PRIMARY KEY (id),
  FOREIGN KEY (user_id) REFERENCES public.clarity_users (id) ON DELETE CASCADE
);