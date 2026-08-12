-- Insert 'user' role if it doesn't exist
INSERT INTO public.roles (name)
VALUES ('user')
ON CONFLICT (name) DO NOTHING;

-- Recreate the handle_new_user function to also assign the 'user' role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  user_role_id UUID;
BEGIN
  -- Insert into clarity_users
  INSERT INTO public.clarity_users (
    user_id,
    email,
    display_name,
    full_name,
    created_at,
    updated_at,
    onboarding_completed,
    hours_remaining,
    current_plan,
    ai_voice_gender,
    ai_voice_tone,
    has_dedicated_line
  )
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'display_name',
    NEW.raw_user_meta_data->>'full_name',
    NOW(),
    NOW(),
    FALSE, -- Default onboarding_completed to FALSE
    10,    -- Default hours_remaining to 10
    'starter_10', -- Default current_plan to 'starter_10'
    'neutral', -- Default ai_voice_gender
    'therapist', -- Default ai_voice_tone
    FALSE -- Default has_dedicated_line
  );

  -- Get the ID of the 'user' role
  SELECT id INTO user_role_id FROM public.roles WHERE name = 'user';

  -- Insert into users_roles to assign the 'user' role to the new user
  INSERT INTO public.users_roles (user_id, role_id)
  VALUES ((SELECT id FROM public.clarity_users WHERE user_id = NEW.id), user_role_id);

  RETURN NEW;
END;
$$;