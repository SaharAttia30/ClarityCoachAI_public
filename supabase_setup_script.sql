BEGIN;

-- Set search path to public to ensure correct schema is targeted
SET search_path = public;

-- Create the roles table
CREATE TABLE IF NOT EXISTS public.roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Enable Row Level Security for the roles table
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

-- Policy: Public can view roles
CREATE POLICY "Public can view roles" ON public.roles FOR SELECT USING (true);

-- Policy: Service role can insert roles
CREATE POLICY "Service role can insert roles" ON public.roles FOR INSERT WITH CHECK (true);

-- Policy: Service role can update roles
CREATE POLICY "Service role can update roles" ON public.roles FOR UPDATE USING (true);

-- Policy: Service role can delete roles
CREATE POLICY "Service role can delete roles" ON public.roles FOR DELETE USING (true);

-- Insert default roles
INSERT INTO public.roles (name) VALUES ('user'), ('admin') ON CONFLICT (name) DO NOTHING;

-- Create the users_roles table
CREATE TABLE IF NOT EXISTS public.users_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, role_id) -- Ensure a user can only have a specific role once
);

-- Enable Row Level Security for the users_roles table
ALTER TABLE public.users_roles ENABLE ROW LEVEL SECURITY;

-- Policy: Public can view users_roles (for checking user roles in client-side logic)
CREATE POLICY "Public can view users_roles" ON public.users_roles FOR SELECT USING (true);

-- Policy: Service role can insert users_roles
CREATE POLICY "Service role can insert users_roles" ON public.users_roles FOR INSERT WITH CHECK (true);

-- Policy: Service role can update users_roles
CREATE POLICY "Service role can update users_roles" ON public.users_roles FOR UPDATE USING (true);

-- Policy: Service role can delete users_roles
CREATE POLICY "Service role can delete users_roles" ON public.users_roles FOR DELETE USING (true);

-- Drop the existing trigger if it exists to avoid conflicts
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Re-create the function to insert profile and assign default role when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE PLPGSQL SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name, email, company)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name',
    NEW.email,
    NEW.raw_user_meta_data->>'company'
  );

  INSERT INTO public.user_subscriptions (user_id, plan_name, minutes_remaining)
  VALUES (NEW.id, 'Free Trial', 100);

  INSERT INTO public.business_settings (user_id)
  VALUES (NEW.id);

  INSERT INTO public.users_roles (user_id, role_id)
  VALUES (NEW.id, (SELECT id FROM public.roles WHERE name = 'user'));

  INSERT INTO public.clarity_users (user_id, email, current_plan, hours_remaining, has_dedicated_line)
  VALUES (NEW.id, NEW.email, 'starter_10', 10, FALSE);

RETURN NEW;
END;
$$;

-- Trigger the function on user creation
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

COMMIT;