/** The interface languages an account can have: English, Hungarian or Romanian. */
export const USER_LOCALES = ['en', 'hu', 'ro'] as const;
export type UserLocale = (typeof USER_LOCALES)[number];
