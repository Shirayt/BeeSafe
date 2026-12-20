-- Removes the temporary upload policy of the previous migration, which ends anonymous uploads to the bucket.
-- Recovered on 2026-12-20 from this version's statement in Supabase's migration history, unchanged.
drop policy if exists "temp upload phone-images" on storage.objects;
