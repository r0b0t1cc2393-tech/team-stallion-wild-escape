-- Wild Escape photos bucket: public read, service-role write.
-- Run in Supabase SQL Editor, then upload client/public/assets/img-*.webp
-- (17 files) to bucket wild-escape-photos via Storage UI or API.
insert into storage.buckets (id, name, public)
values ('wild-escape-photos', 'wild-escape-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "public read wild escape photos" on storage.objects;
create policy "public read wild escape photos"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'wild-escape-photos');

drop policy if exists "service role manage wild escape photos" on storage.objects;
create policy "service role manage wild escape photos"
  on storage.objects for all to service_role
  using (bucket_id = 'wild-escape-photos')
  with check (bucket_id = 'wild-escape-photos');
