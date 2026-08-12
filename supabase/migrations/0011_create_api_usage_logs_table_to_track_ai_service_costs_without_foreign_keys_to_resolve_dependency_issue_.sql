CREATE TABLE public.api_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  service_name TEXT NOT NULL, -- e.g., 'google_genai', 'elevenlabs'
  model_name TEXT, -- e.g., 'gemini-pro', 'eleven_multilingual_v2'
  input_tokens INTEGER,
  output_tokens INTEGER,
  audio_characters INTEGER, -- For ElevenLabs
  audio_duration_seconds NUMERIC, -- For ElevenLabs
  estimated_cost NUMERIC(10, 6) NOT NULL, -- Estimated cost in USD
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL -- Link to user if applicable
  -- Removed foreign key references to coaching_sessions and journal_entries for now
);

ALTER TABLE public.api_usage_logs ENABLE ROW LEVEL SECURITY;

-- Admins can view all logs
CREATE POLICY "Admins can view all API usage logs." ON public.api_usage_logs
  FOR SELECT USING (EXISTS (SELECT 1 FROM public.users_roles ur JOIN public.roles r ON ur.role_id = r.id WHERE ur.user_id = (SELECT id FROM public.clarity_users WHERE user_id = auth.uid()) AND r.name = 'admin'));

-- Users can view their own logs (optional, but good for transparency)
CREATE POLICY "Users can view their own API usage logs." ON public.api_usage_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Only service role can insert logs (via edge functions)
CREATE POLICY "Service role can insert API usage logs." ON public.api_usage_logs
  FOR INSERT TO service_role WITH CHECK (true);