-- 0007_templates_themes.sql
create table templates (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  title_pattern text not null default '',     -- e.g. '{{game.title}} {{version}} update'
  body_json jsonb not null default '{}'::jsonb,
  default_profile_id uuid references publishing_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger templates_updated_at before update on templates
  for each row execute function set_updated_at();

alter table dev_logs add constraint dev_logs_template_fk
  foreign key (template_id) references templates(id) on delete set null;

create table themes (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid references studios(id) on delete cascade,   -- null = built-in
  key text,                                                  -- built-ins: 'field-red', ...
  name text not null,
  tokens jsonb not null,
  created_at timestamptz not null default now(),
  unique (studio_id, name)
);
create unique index themes_builtin_key_idx on themes (key) where studio_id is null;
