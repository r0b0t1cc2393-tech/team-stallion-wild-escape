-- Wild Escape photos bucket: public bucket direct URLs, service-role write.
-- No broad SELECT policy: clients cannot list files, public URLs still work.
-- Upload 20 unique species/habitat/hero webp files to bucket wild-escape-photos.
insert into storage.buckets (id, name, public)
values ('wild-escape-photos', 'wild-escape-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "public read wild escape photos" on storage.objects;

drop policy if exists "service role manage wild escape photos" on storage.objects;
create policy "service role manage wild escape photos"
  on storage.objects for all to service_role
  using (bucket_id = 'wild-escape-photos')
  with check (bucket_id = 'wild-escape-photos');
