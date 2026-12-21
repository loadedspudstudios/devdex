-- 0002_tenancy.sql: studios, members, profiles, helpers, new-user trigger
create table studios (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique,
  owner_id uuid not null references auth.users(id),
  settings jsonb not null default '{}'::jsonb,   -- notification e-mail, default profile
  created_at timestamptz not null default now()
);

create table studio_members (
  studio_id uuid not null references studios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role studio_role not null default 'editor',
  created_at timestamptz not null default now(),
  primary key (studio_id, user_id)
);
create index studio_members_user_idx on studio_members (user_id);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  active_studio_id uuid references studios(id) on delete set null,
  preferences jsonb not null default '{}'::jsonb,  -- theme, sounds, scanlines
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on profiles
  for each row execute function set_updated_at();

-- Membership check used by every RLS policy. security definer avoids RLS recursion.
create function is_studio_member(sid uuid, min_role studio_role default 'viewer')
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from studio_members m
    where m.studio_id = sid and m.user_id = auth.uid()
      and case min_role
            when 'viewer' then true
            when 'editor' then m.role in ('owner', 'editor')
            else m.role = 'owner'
          end
  );
$$;

-- New user: personal studio + owner membership + profile.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  insert into studios (name, slug, owner_id)
  values ('My Studio', 'studio-' || substr(new.id::text, 1, 8), new.id)
  returning id into sid;
  insert into studio_members (studio_id, user_id, role) values (sid, new.id, 'owner');
  insert into profiles (id, display_name, active_studio_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', new.email),
    sid
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();
