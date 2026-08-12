ALTER TABLE public.api_usage_logs
ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES public.coaching_sessions(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS journal_entry_id UUID REFERENCES public.journal_entries(id) ON DELETE SET NULL;