CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE PLPGSQL SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  _full_name TEXT;
  _first_name TEXT;
  _last_name TEXT;
BEGIN
  _full_name := NEW.raw_user_meta_data->>'full_name';

  -- Split full_name into first_name and last_name
  IF _full_name IS NOT NULL THEN
    _first_name := split_part(_full_name, ' ', 1);
    _last_name := NULLIF(trim(substring(_full_name from length(_first_name) + 1)), '');
  END IF;

  -- Insert into public.profiles
  INSERT INTO public.profiles (id, first_name, last_name, email)
  VALUES (
    NEW.id,
    _first_name,
    _last_name,
    NEW.email
  );

  -- Insert into public.user_subscriptions
  INSERT INTO public.user_subscriptions (user_id, plan_name, minutes_remaining)
  VALUES (NEW.id, 'Free Trial', 100);

  -- Insert into public.business_settings
  INSERT INTO public.business_settings (user_id)
  VALUES (NEW.id);

  -- Insert into public.users_roles
  INSERT INTO public.users_roles (user_id, role_id)
  VALUES (NEW.id, (SELECT id FROM public.roles WHERE name = 'user'));

  -- Insert into public.clarity_users
  INSERT INTO public.clarity_users (user_id, email, current_plan, hours_remaining, has_dedicated_line)
  VALUES (NEW.id, NEW.email, 'starter_10', 10, FALSE);

RETURN NEW;
END;
$$;