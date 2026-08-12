-- Indexes for clarity_users table
CREATE INDEX IF NOT EXISTS idx_clarity_users_email ON public.clarity_users (email);
CREATE INDEX IF NOT EXISTS idx_clarity_users_stripe_customer_id ON public.clarity_users (stripe_customer_id);

-- Indexes for coaching_sessions table
CREATE INDEX IF NOT EXISTS idx_coaching_sessions_user_id ON public.coaching_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_coaching_sessions_started_at ON public.coaching_sessions (started_at DESC);
CREATE INDEX IF NOT EXISTS idx_coaching_sessions_session_type ON public.coaching_sessions (session_type);
CREATE INDEX IF NOT EXISTS idx_coaching_sessions_ai_tone_used ON public.coaching_sessions (ai_tone_used);

-- Indexes for journal_entries table
CREATE INDEX IF NOT EXISTS idx_journal_entries_user_id ON public.journal_entries (user_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_created_at ON public.journal_entries (created_at DESC);

-- Indexes for user_goals table
CREATE INDEX IF NOT EXISTS idx_user_goals_user_id ON public.user_goals (user_id);
CREATE INDEX IF NOT EXISTS idx_user_goals_created_at ON public.user_goals (created_at DESC);

-- Indexes for clarity_affiliates table
CREATE INDEX IF NOT EXISTS idx_clarity_affiliates_email ON public.clarity_affiliates (email);
CREATE INDEX IF NOT EXISTS idx_clarity_affiliates_referral_code ON public.clarity_affiliates (referral_code);
CREATE INDEX IF NOT EXISTS idx_clarity_affiliates_status ON public.clarity_affiliates (status);

-- Indexes for clarity_referrals table
CREATE INDEX IF NOT EXISTS idx_clarity_referrals_affiliate_id ON public.clarity_referrals (affiliate_id);
CREATE INDEX IF NOT EXISTS idx_clarity_referrals_referred_user_id ON public.clarity_referrals (referred_user_id);
CREATE INDEX IF NOT EXISTS idx_clarity_referrals_created_at ON public.clarity_referrals (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clarity_referrals_paid_at ON public.clarity_referrals (paid_at);

-- Indexes for api_usage_logs table
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_user_id ON public.api_usage_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_created_at ON public.api_usage_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_service_name ON public.api_usage_logs (service_name);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_session_id ON public.api_usage_logs (session_id);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_journal_entry_id ON public.api_usage_logs (journal_entry_id);

-- Indexes for twilio_sessions table
CREATE INDEX IF NOT EXISTS idx_twilio_sessions_call_sid ON public.twilio_sessions (call_sid);
CREATE INDEX IF NOT EXISTS idx_twilio_sessions_user_id ON public.twilio_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_twilio_sessions_started_at ON public.twilio_sessions (started_at DESC);

-- Indexes for users_roles table
CREATE INDEX IF NOT EXISTS idx_users_roles_user_id ON public.users_roles (user_id);
CREATE INDEX IF NOT EXISTS idx_users_roles_role_id ON public.users_roles (role_id);