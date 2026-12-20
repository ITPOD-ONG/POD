import type { AccountLocale } from '../../core/domain/locale';

// The sign-in and registration pages' interface text, in English, Romanian and Hungarian (D-038).

export type AuthCopy = Readonly<{
  languageLabel: string;
  loginTitle: string;
  loginLead: string;
  email: string;
  password: string;
  loginSubmit: string;
  loginBusy: string;
  forgot: string;
  forgotSoon: string;
  noAccount: string;
  toRegister: string;
  registerTitle: string;
  registerLead: string;
  firstName: string;
  lastName: string;
  confirmPassword: string;
  phone: string;
  optional: string;
  passwordHint: string;
  firstNamePlaceholder: string;
  lastNamePlaceholder: string;
  emailPlaceholder: string;
  passwordPlaceholder: string;
  confirmPlaceholder: string;
  phonePlaceholder: string;
  registerSubmit: string;
  registerBusy: string;
  haveAccount: string;
  toLogin: string;
  showPassword: string;
  hidePassword: string;
  firstNameRequired: string;
  firstNameTooLong: string;
  lastNameRequired: string;
  lastNameTooLong: string;
  emailRequired: string;
  emailInvalid: string;
  passwordRequired: string;
  passwordTooShort: string;
  passwordTooLong: string;
  passwordNoUppercase: string;
  passwordNoSpecial: string;
  confirmRequired: string;
  confirmMismatch: string;
  phoneInvalid: string;
  invalidCredentials: string;
  emailTaken: string;
  tooMany: string;
  unreachable: string;
  generic: string;
}>;

/** The messages a field or a form can show. */
export type AuthErrorKey = {
  [K in keyof AuthCopy]: K extends
    | `${string}Required`
    | `${string}Invalid`
    | `${string}TooLong`
    | `${string}TooShort`
    | `${string}NoUppercase`
    | `${string}NoSpecial`
    | `${string}Mismatch`
    | 'invalidCredentials'
    | 'emailTaken'
    | 'tooMany'
    | 'unreachable'
    | 'generic'
    ? K
    : never;
}[keyof AuthCopy];

/** Each language's own name, as the language menu shows it whatever the page's language. */
export const LANGUAGE_NAMES: Readonly<Record<AccountLocale, string>> = {
  en: 'English',
  ro: 'Română',
  hu: 'Magyar',
};

export const authCopy = {
  en: {
    languageLabel: 'Language',
    loginTitle: 'Sign in',
    loginLead: 'Sign in and continue where you left off.',
    email: 'Email address',
    password: 'Password',
    loginSubmit: 'Sign in',
    loginBusy: 'Signing in…',
    forgot: 'Forgot password?',
    forgotSoon: 'Password reset is coming soon.',
    noAccount: 'Don’t have an account?',
    toRegister: 'Register',
    registerTitle: 'Create an account',
    registerLead: 'Your progress is saved to your account, so you can continue on any device.',
    firstName: 'First name',
    lastName: 'Last name',
    confirmPassword: 'Confirm password',
    phone: 'Phone number',
    optional: 'optional',
    passwordHint: 'At least 8 characters, with an uppercase letter and a special character.',
    firstNamePlaceholder: 'e.g. Anna',
    lastNamePlaceholder: 'e.g. Kovács',
    emailPlaceholder: 'name@example.com',
    passwordPlaceholder: 'Your password',
    confirmPlaceholder: 'The same password again',
    phonePlaceholder: '+40 740 123 456',
    registerSubmit: 'Create account',
    registerBusy: 'Creating your account…',
    haveAccount: 'Already have an account?',
    toLogin: 'Sign in',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    firstNameRequired: 'Enter your first name.',
    firstNameTooLong: 'The first name can be at most 60 characters.',
    lastNameRequired: 'Enter your last name.',
    lastNameTooLong: 'The last name can be at most 60 characters.',
    emailRequired: 'Enter your email address.',
    emailInvalid: 'This is not a valid email address.',
    passwordRequired: 'Enter your password.',
    passwordTooShort: 'The password must be at least 8 characters.',
    passwordTooLong: 'The password can be at most 128 characters.',
    passwordNoUppercase: 'The password must contain at least one uppercase letter.',
    passwordNoSpecial: 'The password must contain at least one special character.',
    confirmRequired: 'Enter the password again.',
    confirmMismatch: 'The two passwords do not match.',
    phoneInvalid: 'This is not a valid phone number.',
    invalidCredentials: 'Wrong email address or password.',
    emailTaken: 'An account with this email address already exists.',
    tooMany: 'Too many attempts. Try again later.',
    unreachable: 'The server cannot be reached. Check your connection and try again.',
    generic: 'Something went wrong. Try again.',
  },
  ro: {
    languageLabel: 'Limbă',
    loginTitle: 'Autentificare',
    loginLead: 'Intră în cont și continuă de unde ai rămas.',
    email: 'Adresă de e-mail',
    password: 'Parolă',
    loginSubmit: 'Intră în cont',
    loginBusy: 'Se autentifică…',
    forgot: 'Ai uitat parola?',
    forgotSoon: 'Resetarea parolei va fi disponibilă în curând.',
    noAccount: 'Nu ai cont?',
    toRegister: 'Înregistrează-te',
    registerTitle: 'Creează un cont',
    registerLead: 'Progresul tău rămâne în cont, așa că poți continua pe orice dispozitiv.',
    firstName: 'Prenume',
    lastName: 'Nume',
    confirmPassword: 'Confirmă parola',
    phone: 'Număr de telefon',
    optional: 'opțional',
    passwordHint: 'Cel puțin 8 caractere, cu o literă mare și un caracter special.',
    firstNamePlaceholder: 'de ex. Ana',
    lastNamePlaceholder: 'de ex. Popescu',
    emailPlaceholder: 'nume@exemplu.ro',
    passwordPlaceholder: 'Parola ta',
    confirmPlaceholder: 'Aceeași parolă încă o dată',
    phonePlaceholder: '+40 740 123 456',
    registerSubmit: 'Creează contul',
    registerBusy: 'Se creează contul…',
    haveAccount: 'Ai deja cont?',
    toLogin: 'Intră în cont',
    showPassword: 'Arată parola',
    hidePassword: 'Ascunde parola',
    firstNameRequired: 'Scrie-ți prenumele.',
    firstNameTooLong: 'Prenumele poate avea cel mult 60 de caractere.',
    lastNameRequired: 'Scrie-ți numele.',
    lastNameTooLong: 'Numele poate avea cel mult 60 de caractere.',
    emailRequired: 'Scrie adresa de e-mail.',
    emailInvalid: 'Adresa de e-mail nu este validă.',
    passwordRequired: 'Scrie parola.',
    passwordTooShort: 'Parola trebuie să aibă cel puțin 8 caractere.',
    passwordTooLong: 'Parola poate avea cel mult 128 de caractere.',
    passwordNoUppercase: 'Parola trebuie să conțină cel puțin o literă mare.',
    passwordNoSpecial: 'Parola trebuie să conțină cel puțin un caracter special.',
    confirmRequired: 'Scrie parola din nou.',
    confirmMismatch: 'Cele două parole nu coincid.',
    phoneInvalid: 'Numărul de telefon nu este valid.',
    invalidCredentials: 'Adresa de e-mail sau parola este greșită.',
    emailTaken: 'Există deja un cont cu această adresă de e-mail.',
    tooMany: 'Prea multe încercări. Încearcă din nou mai târziu.',
    unreachable: 'Serverul nu poate fi contactat. Verifică conexiunea și încearcă din nou.',
    generic: 'A apărut o eroare. Încearcă din nou.',
  },
  hu: {
    languageLabel: 'Nyelv',
    loginTitle: 'Belépés',
    loginLead: 'Lépj be, és folytasd ott, ahol abbahagytad.',
    email: 'E-mail-cím',
    password: 'Jelszó',
    loginSubmit: 'Belépés',
    loginBusy: 'Belépés…',
    forgot: 'Elfelejtetted a jelszavad?',
    forgotSoon: 'A jelszó visszaállítása hamarosan elérhető lesz.',
    noAccount: 'Nincs még fiókod?',
    toRegister: 'Regisztrálj',
    registerTitle: 'Fiók létrehozása',
    registerLead: 'A haladásod a fiókodhoz tartozik, így bármelyik eszközön folytathatod.',
    firstName: 'Keresztnév',
    lastName: 'Vezetéknév',
    confirmPassword: 'Jelszó megerősítése',
    phone: 'Telefonszám',
    optional: 'nem kötelező',
    passwordHint: 'Legalább 8 karakter, benne egy nagybetű és egy különleges karakter.',
    firstNamePlaceholder: 'pl. Anna',
    lastNamePlaceholder: 'pl. Kovács',
    emailPlaceholder: 'nev@pelda.hu',
    passwordPlaceholder: 'A jelszavad',
    confirmPlaceholder: 'Ugyanaz a jelszó még egyszer',
    phonePlaceholder: '+40 740 123 456',
    registerSubmit: 'Regisztráció',
    registerBusy: 'Fiók létrehozása…',
    haveAccount: 'Van már fiókod?',
    toLogin: 'Lépj be',
    showPassword: 'Jelszó megjelenítése',
    hidePassword: 'Jelszó elrejtése',
    firstNameRequired: 'Add meg a keresztneved.',
    firstNameTooLong: 'A keresztnév legfeljebb 60 karakter lehet.',
    lastNameRequired: 'Add meg a vezetékneved.',
    lastNameTooLong: 'A vezetéknév legfeljebb 60 karakter lehet.',
    emailRequired: 'Add meg az e-mail-címed.',
    emailInvalid: 'Ez nem érvényes e-mail-cím.',
    passwordRequired: 'Add meg a jelszavad.',
    passwordTooShort: 'A jelszó legalább 8 karakter legyen.',
    passwordTooLong: 'A jelszó legfeljebb 128 karakter lehet.',
    passwordNoUppercase: 'A jelszóban legyen legalább egy nagybetű.',
    passwordNoSpecial: 'A jelszóban legyen legalább egy különleges karakter.',
    confirmRequired: 'Írd be újra a jelszót.',
    confirmMismatch: 'A két jelszó nem egyezik.',
    phoneInvalid: 'Ez nem érvényes telefonszám.',
    invalidCredentials: 'Hibás e-mail-cím vagy jelszó.',
    emailTaken: 'Ezzel az e-mail-címmel már van fiók.',
    tooMany: 'Túl sok próbálkozás. Próbáld újra később.',
    unreachable: 'A szerver nem érhető el. Ellenőrizd a kapcsolatot, és próbáld újra.',
    generic: 'Valami hiba történt. Próbáld újra.',
  },
} as const satisfies Record<AccountLocale, AuthCopy>;
