-- Insert 'admin' role if it doesn't exist
INSERT INTO public.roles (name)
VALUES ('admin')
ON CONFLICT (name) DO NOTHING;

-- Assign 'admin' role to sara.cochavi@yahoo.com
INSERT INTO public.users_roles (user_id, role_id)
SELECT
  au.id AS user_id, -- Corrected: Use auth.users.id directly
  r.id AS role_id
FROM
  auth.users AS au
JOIN
  public.roles AS r ON r.name = 'admin'
WHERE
  au.email = 'sara.cochavi@yahoo.com'
ON CONFLICT (user_id, role_id) DO NOTHING;