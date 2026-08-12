
-- Creates a **new** table for custom user data, not using existing ones
create table public.app_users (
  id uuid not null references auth.users (id) on delete cascade, -- links to auth.users
  display_name text, -- can add more fields as needed
  created_at timestamptz not null default now(),
  primary key (id)
);

-- (Optional but recommended) Enable Row Level Security for future security policy
alter table public.app_users enable row level security;

