-- 0003_games_media.sql
create table media_assets (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  storage_path text not null unique,         -- '{studio_id}/{uuid}.{ext}'
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/gif', 'image/webp')),
  bytes integer not null check (bytes > 0 and bytes <= 20971520),
  width integer,
  height integer,
  alt_text text,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index media_assets_studio_idx on media_assets (studio_id, created_at desc);

create table games (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  tagline text,
  description text,
  status game_status not null default 'prototype',
  splash_asset_id uuid references media_assets(id) on delete set null,
  accent_color text check (accent_color is null or accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  dex_number integer,                        -- shown as #001 on the dex screen
  sort_order integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, dex_number)
);
create index games_studio_idx on games (studio_id, sort_order);
create trigger games_updated_at before update on games
  for each row execute function set_updated_at();

-- Assign the next dex number and sort order in the studio when none is given.
create function assign_game_numbers() returns trigger
language plpgsql as $$
begin
  if new.dex_number is null then
    select coalesce(max(dex_number), 0) + 1 into new.dex_number from games where studio_id = new.studio_id;
  end if;
  if new.sort_order = 0 then
    select coalesce(max(sort_order), 0) + 1 into new.sort_order from games where studio_id = new.studio_id;
  end if;
  return new;
end $$;
create trigger games_assign_numbers before insert on games
  for each row execute function assign_game_numbers();

create table game_media (
  game_id uuid not null references games(id) on delete cascade,
  asset_id uuid not null references media_assets(id) on delete cascade,
  studio_id uuid not null references studios(id) on delete cascade,
  role text not null check (role in ('splash', 'logo', 'screenshot', 'other')),
  primary key (game_id, asset_id)
);
