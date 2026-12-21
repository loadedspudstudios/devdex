-- 0009_storage_buckets.sql
-- Private bucket; paths are '{studio_id}/{uuid}.{ext}'. The app serves signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 20971520, array['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

create function storage_studio_id(object_name text) returns uuid
language plpgsql immutable as $$
begin
  return ((storage.foldername(object_name))[1])::uuid;
exception when others then
  return null;
end $$;

create policy media_read on storage.objects for select
  using (bucket_id = 'media' and is_studio_member(storage_studio_id(name)));
create policy media_write on storage.objects for insert
  with check (bucket_id = 'media' and is_studio_member(storage_studio_id(name), 'editor'));
create policy media_update on storage.objects for update
  using (bucket_id = 'media' and is_studio_member(storage_studio_id(name), 'editor'));
create policy media_delete on storage.objects for delete
  using (bucket_id = 'media' and is_studio_member(storage_studio_id(name), 'editor'));
