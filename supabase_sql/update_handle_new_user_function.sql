-- Function to handle new user sign-ups (trigger)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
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
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure the trigger is correctly set up to call this function on new user inserts
-- This will only create the trigger if it doesn't exist, or ensure it points to the updated function.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();