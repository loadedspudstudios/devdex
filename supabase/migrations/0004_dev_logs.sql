-- 0004_dev_logs.sql
create table dev_logs (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  title text not null check (char_length(title) <= 120),
  body_json jsonb not null default '{}'::jsonb,   -- Tiptap document
  body_text text not null default '',             -- plain text for search and X
  status dev_log_status not null default 'draft',
  version_tag text,                               -- e.g. v0.4.2
  template_id uuid,
  author_id uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as
    (to_tsvector('english', coalesce(title, '') || ' ' || body_text)) stored
);
create index dev_logs_game_idx on dev_logs (game_id, created_at desc);
create index dev_logs_studio_idx on dev_logs (studio_id, created_at desc);
create index dev_logs_search_idx on dev_logs using gin (search);
create trigger dev_logs_updated_at before update on dev_logs
  for each row execute function set_updated_at();

create table dev_log_media (
  dev_log_id uuid not null references dev_logs(id) on delete cascade,
  asset_id uuid not null references media_assets(id) on delete cascade,
  studio_id uuid not null references studios(id) on delete cascade,
  position integer not null default 0,
  primary key (dev_log_id, asset_id)
);
