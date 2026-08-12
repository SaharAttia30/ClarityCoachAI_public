ALTER TABLE public.clarity_users
ALTER COLUMN display_name DROP NOT NULL,
ALTER COLUMN full_name DROP NOT NULL;