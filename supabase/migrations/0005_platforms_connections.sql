-- 0005_platforms_connections.sql
create table platforms (
  key text primary key,                       -- 'discord','webhook','reddit','x','linkedin','facebook'
  name text not null,
  auth_type text not null check (auth_type in ('webhook_url', 'oauth2', 'api_key')),
  char_limit integer,
  max_images integer,
  supports_scheduling boolean not null default false,
  enabled boolean not null default true
);

create table connections (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  platform_key text not null references platforms(key),
  display_name text not null,
  account_handle text,                        -- masked hint such as '…/abcd' or 'u/loadedspud'
  status text not null default 'active' check (status in ('active', 'expired', 'revoked', 'error')),
  scopes text[],
  expires_at timestamptz,
  last_checked_at timestamptz,
  last_error text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index connections_studio_idx on connections (studio_id);

create table connection_secrets (             -- no client policies: service role only
  connection_id uuid primary key references connections(id) on delete cascade,
  ciphertext bytea not null,
  iv bytea not null,
  auth_tag bytea not null,
  key_version smallint not null default 1,
  updated_at timestamptz not null default now()
);

create table destinations (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  connection_id uuid not null references connections(id) on delete cascade,
  label text not null,                        -- 'Hexbound Discord #devlog', 'r/IndieDev'
  target jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create index destinations_studio_idx on destinations (studio_id);
