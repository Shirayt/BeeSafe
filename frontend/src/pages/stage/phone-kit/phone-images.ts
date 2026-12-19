import noaProfile from '../../../assets/phone-investigation/noa-profile.webp';

/* The photos on Noa's phone are in the public `phone-images` bucket of the team's Supabase project. The bucket can only be read, by anyone, so its address is not a
   secret. Without a network the stage runs without them */
const PHONE_IMAGES_URL = 'https://uzqhvcmexrfgzkeggygg.supabase.co/storage/v1/object/public/phone-images/';

/* The gallery's photos, bundled with the game: `bundled/gallery/<name>.webp` in the story. Each file is one
   address, however many screens show it (the gallery, the posts, the highlights) */
const GALLERY = import.meta.glob<string>('../../../assets/phone-investigation/gallery/*.webp', {
  eager: true,
  import: 'default',
});

/* Photos that come with the game itself (`bundled/…` in the story), until they are in the bucket */
const BUNDLED: Readonly<Record<string, string>> = {
  'bundled/noa-profile.webp': noaProfile,
  ...Object.fromEntries(
    Object.entries(GALLERY).map(([file, url]) => [
      `bundled/gallery/${file.slice(file.lastIndexOf('/') + 1)}`,
      url,
    ]),
  ),
};

/** The address of a photo, from its path in the bucket (`home/cat.jpg`), or of a photo bundled with the game */
export const phoneImageUrl = (path: string) =>
  BUNDLED[path] ?? PHONE_IMAGES_URL + path.split('/').map(encodeURIComponent).join('/');
