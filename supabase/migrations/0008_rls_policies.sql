-- 0008_rls_policies.sql
-- Viewers read; editors write; owners manage the studio and its members.

-- Every studio-scoped business table gets the same four policies.
do $$
declare t text;
begin
  foreach t in array array[
    'games', 'media_assets', 'game_media', 'dev_logs', 'dev_log_media',
    'connections', 'destinations', 'publishing_profiles', 'publishing_profile_destinations',
    'publishing_queue', 'publishing_results', 'templates'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select using (is_studio_member(studio_id))', t || '_select', t);
    execute format('create policy %I on %I for insert with check (is_studio_member(studio_id, ''editor''))', t || '_insert', t);
    execute format('create policy %I on %I for update using (is_studio_member(studio_id, ''editor'')) with check (is_studio_member(studio_id, ''editor''))', t || '_update', t);
    execute format('create policy %I on %I for delete using (is_studio_member(studio_id, ''editor''))', t || '_delete', t);
  end loop;
end $$;

-- Studios: members read, owners update and delete. New studios are created by the
-- signup trigger or by an authenticated user who becomes the owner.
alter table studios enable row level security;
create policy studios_select on studios for select using (is_studio_member(id));
create policy studios_insert on studios for insert with check (owner_id = auth.uid());
create policy studios_update on studios for update using (is_studio_member(id, 'owner')) with check (is_studio_member(id, 'owner'));
create policy studios_delete on studios for delete using (is_studio_member(id, 'owner'));

-- Members: anyone in the studio sees the roster; owners manage it.
alter table studio_members enable row level security;
create policy studio_members_select on studio_members for select using (is_studio_member(studio_id));
create policy studio_members_insert on studio_members for insert with check (
  is_studio_member(studio_id, 'owner')
  or (user_id = auth.uid() and exists (select 1 from studios s where s.id = studio_id and s.owner_id = auth.uid()))
);
create policy studio_members_update on studio_members for update using (is_studio_member(studio_id, 'owner'));
create policy studio_members_delete on studio_members for delete using (is_studio_member(studio_id, 'owner'));

-- Profiles: a user sees and edits only their own, and may only point at a studio they belong to.
alter table profiles enable row level security;
create policy profiles_select on profiles for select using (id = auth.uid());
create policy profiles_update on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and (active_studio_id is null or is_studio_member(active_studio_id)));

-- Credentials: RLS on and no policies at all. Only the service role can read or write.
alter table connection_secrets enable row level security;
revoke all on connection_secrets from anon, authenticated;

-- Platforms: public catalogue, read-only.
alter table platforms enable row level security;
create policy platforms_read on platforms for select using (true);

-- Themes: built-ins readable by everyone signed in; studio themes follow membership.
alter table themes enable row level security;
create policy themes_select on themes for select using (studio_id is null or is_studio_member(studio_id));
create policy themes_insert on themes for insert with check (studio_id is not null and is_studio_member(studio_id, 'editor'));
create policy themes_update on themes for update using (studio_id is not null and is_studio_member(studio_id, 'editor'));
create policy themes_delete on themes for delete using (studio_id is not null and is_studio_member(studio_id, 'editor'));

-- The anonymous role never needs table access; everything requires sign-in.
revoke all on all tables in schema public from anon;
grant select on platforms to anon;
