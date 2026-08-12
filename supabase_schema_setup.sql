-- Create Enums
CREATE TYPE public.affiliate_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.ai_voice_gender AS ENUM ('male', 'female', 'neutral');
CREATE TYPE public.ai_voice_tone AS ENUM ('therapist', 'friend', 'spiritual');
CREATE TYPE public.session_type AS ENUM ('chat', 'video', 'voice');
CREATE TYPE public.subscription_plan AS ENUM ('starter_10', 'growth_20');

-- Create Tables
CREATE TABLE public.clarity_users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    email text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    display_name text,
    full_name text,
    ai_voice_gender public.ai_voice_gender DEFAULT 'neutral'::public.ai_voice_gender,
    ai_voice_tone public.ai_voice_tone DEFAULT 'therapist'::public.ai_voice_tone,
    current_plan public.subscription_plan,
    hours_remaining integer,
    onboarding_completed boolean DEFAULT false,
    has_dedicated_line boolean DEFAULT false
);
ALTER TABLE public.clarity_users ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX clarity_users_user_id_key ON public.clarity_users USING btree (user_id);
ALTER TABLE public.clarity_users ADD CONSTRAINT clarity_users_pkey PRIMARY KEY (id);

CREATE TABLE public.coaching_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    session_type public.session_type NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    ended_at timestamp with time zone,
    mood_before integer,
    mood_after integer,
    conversation_summary text,
    duration_minutes integer,
    ai_tone_used public.ai_voice_tone
);
ALTER TABLE public.coaching_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_sessions ADD CONSTRAINT coaching_sessions_pkey PRIMARY KEY (id);

CREATE TABLE public.clarity_affiliates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    website_or_social text,
    promotion_method text,
    status public.affiliate_status DEFAULT 'pending'::public.affiliate_status,
    approved_at timestamp with time zone,
    commission_rate numeric,
    referral_code text UNIQUE
);
ALTER TABLE public.clarity_affiliates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clarity_affiliates ADD CONSTRAINT clarity_affiliates_pkey PRIMARY KEY (id);

CREATE TABLE public.clarity_referrals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    affiliate_id uuid REFERENCES public.clarity_affiliates(id) ON DELETE CASCADE NOT NULL,
    referred_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    commission_amount numeric,
    paid_at timestamp with time zone
);
ALTER TABLE public.clarity_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clarity_referrals ADD CONSTRAINT clarity_referrals_pkey PRIMARY KEY (id);

CREATE TABLE public.clarity_subscriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    plan_type public.subscription_plan NOT NULL,
    hours_included integer NOT NULL,
    hours_used integer DEFAULT 0,
    status text,
    stripe_subscription_id text,
    next_billing_date timestamp with time zone,
    cancelled_at timestamp with time zone
);
ALTER TABLE public.clarity_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clarity_subscriptions ADD CONSTRAINT clarity_subscriptions_pkey PRIMARY KEY (id);

CREATE TABLE public.user_goals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    goal_title text NOT NULL,
    goal_description text,
    target_date timestamp with time zone,
    progress_percentage integer DEFAULT 0,
    completed_at timestamp with time zone
);
ALTER TABLE public.user_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_goals ADD CONSTRAINT user_goals_pkey PRIMARY KEY (id);

CREATE TABLE public.journal_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    entry_text text,
    is_voice_entry boolean DEFAULT false,
    voice_recording_url text,
    mood_score integer,
    ai_generated_summary text
);
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ADD CONSTRAINT journal_entries_pkey PRIMARY KEY (id);

CREATE TABLE public.journal_ai_analysis (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    journal_entry_id uuid REFERENCES public.journal_entries(id) ON DELETE CASCADE NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    analysis_type text NOT NULL,
    analysis_content jsonb NOT NULL,
    confidence_score numeric
);
ALTER TABLE public.journal_ai_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_ai_analysis ADD CONSTRAINT journal_ai_analysis_pkey PRIMARY KEY (id);

CREATE TABLE public.media_uploads (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    upload_date timestamp with time zone DEFAULT now() NOT NULL,
    file_url text NOT NULL,
    file_type text NOT NULL,
    session_id uuid REFERENCES public.coaching_sessions(id) ON DELETE SET NULL,
    ai_analysis text
);
ALTER TABLE public.media_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_uploads ADD CONSTRAINT media_uploads_pkey PRIMARY KEY (id);

-- Additional tables for admin/business features
CREATE TABLE public.business_settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    business_name text,
    business_category text,
    owner_name text,
    location text,
    hours text,
    personality_style text,
    custom_personality text,
    call_handling_settings jsonb,
    faq_data jsonb
);
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ADD CONSTRAINT business_settings_pkey PRIMARY KEY (id);

CREATE TABLE public.call_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    caller_number text NOT NULL,
    duration integer,
    status text,
    transcript text,
    recording_url text,
    voice_used text,
    flagged boolean DEFAULT false
);
ALTER TABLE public.call_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_logs ADD CONSTRAINT call_logs_pkey PRIMARY KEY (id);

CREATE TABLE public.roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    name text NOT NULL UNIQUE
);
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ADD CONSTRAINT roles_pkey PRIMARY KEY (id);

CREATE TABLE public.users_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role_id uuid REFERENCES public.roles(id) ON DELETE CASCADE NOT NULL
);
ALTER TABLE public.users_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users_roles ADD CONSTRAINT users_roles_pkey PRIMARY KEY (id);
CREATE UNIQUE INDEX users_roles_user_id_role_id_key ON public.users_roles USING btree (user_id, role_id);

-- RLS Policies for user-specific tables
-- clarity_users
CREATE POLICY "Users can view their own clarity_user profile." ON public.clarity_users FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own clarity_user profile." ON public.clarity_users FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own clarity_user profile." ON public.clarity_users FOR UPDATE USING (auth.uid() = user_id);

-- coaching_sessions
CREATE POLICY "Users can view their own coaching sessions." ON public.coaching_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own coaching sessions." ON public.coaching_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own coaching sessions." ON public.coaching_sessions FOR UPDATE USING (auth.uid() = user_id);

-- clarity_affiliates (Admin/Public facing form)
CREATE POLICY "Allow public insert for affiliate applications." ON public.clarity_affiliates FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view all affiliate applications." ON public.clarity_affiliates FOR SELECT USING (EXISTS (SELECT 1 FROM public.users_roles ur JOIN public.roles r ON ur.role_id = r.id WHERE ur.user_id = auth.uid() AND r.name = 'admin'));

-- clarity_referrals (Admin/System managed)
CREATE POLICY "Admins can view all referrals." ON public.clarity_referrals FOR SELECT USING (EXISTS (SELECT 1 FROM public.users_roles ur JOIN public.roles r ON ur.role_id = r.id WHERE ur.user_id = auth.uid() AND r.name = 'admin'));

-- clarity_subscriptions
CREATE POLICY "Users can view their own subscriptions." ON public.clarity_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own subscriptions." ON public.clarity_subscriptions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own subscriptions." ON public.clarity_subscriptions FOR UPDATE USING (auth.uid() = user_id);

-- user_goals
CREATE POLICY "Users can view their own goals." ON public.user_goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own goals." ON public.user_goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own goals." ON public.user_goals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own goals." ON public.user_goals FOR DELETE USING (auth.uid() = user_id);

-- journal_entries
CREATE POLICY "Users can view their own journal entries." ON public.journal_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own journal entries." ON public.journal_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own journal entries." ON public.journal_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own journal entries." ON public.journal_entries FOR DELETE USING (auth.uid() = user_id);

-- journal_ai_analysis
CREATE POLICY "Users can view AI analysis of their journal entries." ON public.journal_ai_analysis FOR SELECT USING (EXISTS (SELECT 1 FROM public.journal_entries je WHERE je.id = journal_entry_id AND je.user_id = auth.uid()));

-- media_uploads
CREATE POLICY "Users can view their own media uploads." ON public.media_uploads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own media uploads." ON public.media_uploads FOR INSERT WITH CHECK (auth.uid() = user_id);

-- business_settings (Admin/Specific user)
CREATE POLICY "Admins can view all business settings." ON public.business_settings FOR SELECT USING (EXISTS (SELECT 1 FROM public.users_roles ur JOIN public.roles r ON ur.role_id = r.id WHERE ur.user_id = auth.uid() AND r.name = 'admin'));
CREATE POLICY "Users can view their own business settings." ON public.business_settings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own business settings." ON public.business_settings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own business settings." ON public.business_settings FOR UPDATE USING (auth.uid() = user_id);

-- call_logs (Admin/Specific user)
CREATE POLICY "Admins can view all call logs." ON public.call_logs FOR SELECT USING (EXISTS (SELECT 1 FROM public.users_roles ur JOIN public.roles r ON ur.role_id = r.id WHERE ur.user_id = auth.uid() AND r.name = 'admin'));
CREATE POLICY "Users can view their own call logs." ON public.call_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own call logs." ON public.call_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own call logs." ON public.call_logs FOR UPDATE USING (auth.uid() = user_id);

-- roles (Admin only)
CREATE POLICY "Admins can view roles." ON public.roles FOR SELECT USING (EXISTS (SELECT 1 FROM public.users_roles ur JOIN public.roles r ON ur.role_id = r.id WHERE ur.user_id = auth.uid() AND r.name = 'admin'));

-- users_roles (Admin only)
CREATE POLICY "Admins can view user roles." ON public.users_roles FOR SELECT USING (EXISTS (SELECT 1 FROM public.users_roles ur JOIN public.roles r ON ur.role_id = r.id WHERE ur.user_id = auth.uid() AND r.name = 'admin'));

-- Function to handle new user sign-ups (trigger)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.clarity_users (user_id, email, display_name, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function after a new user is created in auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Initial roles for admin dashboard access
INSERT INTO public.roles (name) VALUES ('admin') ON CONFLICT (name) DO NOTHING;