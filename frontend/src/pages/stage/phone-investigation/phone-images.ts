/* The photos on Noa's phone are in the public `phone-images` bucket of the team's Supabase project, as on the old
   page (imageUrl() in legacy/js/shared/utils.js). The bucket can only be read, by anyone, so its address is not a
   secret. Without a network the stage runs without them */
const PHONE_IMAGES_URL = 'https://uzqhvcmexrfgzkeggygg.supabase.co/storage/v1/object/public/phone-images/';

/** The address of a photo, from its path in the bucket (`home/cat.jpg`) */
export const phoneImageUrl = (path: string) =>
  PHONE_IMAGES_URL + path.split('/').map(encodeURIComponent).join('/');
