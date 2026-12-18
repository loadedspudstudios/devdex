-- 0006_publishing.sql
create table publishing_profiles (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  name text not null,
  game_id uuid references games(id) on delete set null,
  created_at timestamptz not null default now()
);

create table publishing_profile_destinations (
  profile_id uuid not null references publishing_profiles(id) on delete cascade,
  destination_id uuid not null references destinations(id) on delete cascade,
  studio_id uuid not null references studios(id) on delete cascade,
  primary key (profile_id, destination_id)
);

create table publishing_queue (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  dev_log_id uuid not null references dev_logs(id) on delete cascade,
  status job_status not null default 'pending',
  scheduled_for timestamptz,                 -- null = publish when triggered
  requested_by uuid references auth.users(id) on delete set null,
  idempotency_key text not null unique,
  triggered_at timestamptz,                  -- set when the publish event was sent
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index publishing_queue_studio_idx on publishing_queue (studio_id, created_at desc);

create table publishing_results (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  queue_id uuid not null references publishing_queue(id) on delete cascade,
  destination_id uuid not null references destinations(id) on delete cascade,
  status result_status not null default 'pending',
  attempts integer not null default 0,
  rendered_payload jsonb,                    -- exactly what was sent, secrets stripped
  external_id text,
  external_url text,
  error_code text check (error_code is null or error_code in
    ('auth_expired', 'rate_limited', 'validation', 'platform_down', 'unknown')),
  error_message text,
  last_attempt_at timestamptz,
  unique (queue_id, destination_id)
);
create index publishing_results_queue_idx on publishing_results (queue_id);
