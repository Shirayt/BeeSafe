import { createHash, createHmac } from 'node:crypto';

/**
 * What an ID number is saved and looked up as. There are few enough ID numbers to try them all, so a plain hash
 * could be reversed; this one needs the secret key too (LOGIN_ID_HMAC_KEY, 64 hex characters)
 */
export const identityDigest = (idNumber: string, key: string): string =>
  createHmac('sha256', Buffer.from(key, 'hex')).update(idNumber).digest('hex');

/** What a session is saved as. The cookie holds 32 random bytes, which cannot be guessed, so a plain hash is enough */
export const sessionDigest = (token: string): string => createHash('sha256').update(token).digest('hex');
