-- The public bucket for the phone game's images (2 MB, SVG, PNG, JPEG and WebP).
-- Recovered on 2026-12-20 from this version's statement in Supabase's migration history, unchanged.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('phone-images', 'phone-images', true, 2097152, array['image/svg+xml','image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;
