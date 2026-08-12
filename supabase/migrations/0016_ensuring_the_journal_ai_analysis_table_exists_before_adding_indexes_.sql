CREATE TABLE IF NOT EXISTS public.journal_ai_analysis (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  journal_entry_id UUID NOT NULL,
  analysis_content JSONB NOT NULL,
  analysis_type TEXT NOT NULL,
  confidence_score NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY (id),
  FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries (id) ON DELETE CASCADE
);