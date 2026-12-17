import type { CanMatchFn } from '@angular/router';
import { isLocale } from '../domain/locale';

/** Matches only /hu and /ro; any other first segment falls through to the 404 page, as before. */
export const localeGuard: CanMatchFn = (_route, segments) => isLocale(segments[0]?.path);
