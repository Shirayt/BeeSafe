import type { AddressForm } from '@beesafe/shared';

/**
 * The ways a student can be spoken to, in the order they are offered. A text that changes with it has one key for
 * each, `<key>.feminine`, `<key>.masculine` and `<key>.neutral`, read as t(`<key>.${form}`)
 */
export const ADDRESS_FORMS = ['feminine', 'masculine', 'neutral'] as const satisfies readonly AddressForm[];

/** The form to speak in: the student's, and neutral wording before one is chosen */
export const formOf = (form: AddressForm | null | undefined): AddressForm => form ?? 'neutral';
