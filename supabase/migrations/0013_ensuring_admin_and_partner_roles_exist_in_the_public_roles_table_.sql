INSERT INTO public.roles (name)
VALUES ('admin'), ('partner')
ON CONFLICT (name) DO NOTHING;