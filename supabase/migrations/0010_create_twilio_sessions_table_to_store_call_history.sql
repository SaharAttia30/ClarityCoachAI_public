CREATE TABLE public.twilio_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.clarity_users(user_id) ON DELETE CASCADE,
  call_sid TEXT UNIQUE NOT NULL,
  conversation_history JSONB DEFAULT '[]'::jsonb,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE,
  mood_before INTEGER,
  mood_after INTEGER,
  summary TEXT,
  ai_voice_gender TEXT,
  ai_voice_tone TEXT
);

ALTER TABLE public.twilio_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own twilio sessions." ON public.twilio_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own twilio sessions." ON public.twilio_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own twilio sessions." ON public.twilio_sessions
  FOR UPDATE USING (auth.uid() = user_id);