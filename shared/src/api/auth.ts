import type { AddressForm, UserRole } from '../model/education.ts';

export interface LoginRequest {
  idNumber: string;
  password: string;
}
export interface SetAddressFormRequest {
  addressForm: AddressForm;
}
/** Returned by login, session and address-form updates. Credentials travel only in the cookie. */
export interface SessionResponse {
  displayName: string;
  role: UserRole;
  addressForm: AddressForm | null;
}
