/** /api/auth and /api/me/address-form: login, logout, and who is signed in */
import type { AddressForm, UserRole } from '../model/education.ts';

/** POST /api/auth/login. `idNumber` is a string of nine digits, so leading zeros are kept */
export interface LoginRequest {
  idNumber: string;
  password: string;
}

/** PUT /api/me/address-form */
export interface SetAddressFormRequest {
  addressForm: AddressForm;
}

/**
 * Who is signed in: the answer to login, to GET /api/auth/session and to PUT /api/me/address-form. The session
 * itself is only in the cookie, which the client's code cannot read. `addressForm` is null until one is chosen
 */
export interface SessionResponse {
  playerId: string;
  displayName: string;
  role: UserRole;
  addressForm: AddressForm | null;
}
