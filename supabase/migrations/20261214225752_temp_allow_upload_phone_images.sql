-- Temporary: let anyone upload to phone-images, to load the first images. Removed by the next migration.
-- Recovered on 2026-12-20 from this version's statement in Supabase's migration history, unchanged.
create policy "temp upload phone-images" on storage.objects for insert to anon with check (bucket_id = 'phone-images');
