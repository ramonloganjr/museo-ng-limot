/** Word lists the browser also needs. Kept apart from schema.ts so Zod never ships to a phone. */
export const AMOUNT_TYPES = ['alleged', 'audited', 'charged', 'court-established'] as const;
export type AmountType = (typeof AMOUNT_TYPES)[number];
