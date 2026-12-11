-- Chạy một lần trong Supabase > SQL Editor
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media','media',true,52428800,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','audio/mpeg','audio/mp4','audio/wav','audio/ogg'])
on conflict (id) do nothing;

create policy "media admin select" on storage.objects for select to authenticated
using (bucket_id='media' and exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));

create policy "media admin insert" on storage.objects for insert to authenticated
with check (bucket_id='media' and exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));

create policy "media admin delete" on storage.objects for delete to authenticated
using (bucket_id='media' and exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
