
-- Enable RLS
ALTER TABLE public.coaching_sessions ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own sessions
CREATE POLICY "Users can select their own sessions"
  ON public.coaching_sessions
  FOR SELECT
  USING (user_id = auth.uid());

-- Allow users to insert their own sessions
CREATE POLICY "Users can insert their own sessions"
  ON public.coaching_sessions
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Allow users to update their own sessions
CREATE POLICY "Users can update their own sessions"
  ON public.coaching_sessions
  FOR UPDATE
  USING (user_id = auth.uid());

-- Allow users to delete their own sessions
CREATE POLICY "Users can delete their own sessions"
  ON public.coaching_sessions
  FOR DELETE
  USING (user_id = auth.uid());
