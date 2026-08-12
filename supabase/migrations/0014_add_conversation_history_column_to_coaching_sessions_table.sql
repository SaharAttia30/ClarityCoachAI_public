ALTER TABLE public.coaching_sessions
ADD COLUMN conversation_history JSONB DEFAULT '[]'::jsonb;