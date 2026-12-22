import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, type Params } from '@angular/router';
import { signal } from '@angular/core';
import { of, Subject, throwError, type Observable } from 'rxjs';
import { initialProgress, type MapLesson } from '../../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import type { ProgressDocument, SavedProgress } from '../../../core/domain/saved-progress';
import { ApiError } from '../../../core/services/api.service';
import type { AccountLocale } from '../../../core/domain/locale';
import { AuthService } from '../../../core/services/auth.service';
import { INTERFACE_LOCALE_KEY } from '../../../core/services/interface-locale.service';
import { ProgressApiService } from '../../../core/services/progress-api.service';
import { DEFAULT } from '../art/avatar';
import { MapLessonsApiService } from './map-lessons-api.service';

export type MapVisitOptions = Readonly<{
  /** The document the account saved for the map; DEMO_MAP_SAVE by default, null for a new account. */
  saved?: ProgressDocument | null;
  /** The signed-in account's first name; none by default, so the learner is called Bence, as in the prototype. */
  firstName?: string;
  /** The signed-in account's id; none by default, and then nothing is kept on the device for it (D-041). */
  userId?: string;
  /**
   * The interface language chosen on the device before: Hungarian by default, which the map's tests were written in;
   * null when none was chosen yet.
   */
  locale?: AccountLocale | null;
}>;

/**
 * The account of a map test, as the API keeps it: its document and the count of its saves. A test changes it to
 * play another device (`otherDevice`), and sets `failure` to make the next saves fail.
 */
export type TestAccount = {
  state: ProgressDocument | null;
  revision: number;
  /** When set, saving fails with it (an ApiError, as the API service would throw). */
  failure: ApiError | null;
  /** When set, the account cannot be read. */
  unreadable: boolean;
  /** How often the account's document was read. */
  loads: number;
};

/**
 * What the account of the map's tests has saved: the prototype's starting state (three lessons done, the fourth
 * current, 340 XP, a four-day bridge, the default character), which the map's tests and reference snapshots were
 * written against. A new account, which has saved nothing, starts from nothing instead.
 */
export const DEMO_MAP_SAVE: ProgressDocument = {
  v: 1,
  progress: initialProgress(MAP_LESSONS),
  podiSeen: null,
  found: [],
  owned: [],
  avatar: DEFAULT,
  name: 'Bence',
  age: 'teen',
  job: 'none',
  outfit: 'none',
};

/**
 * Providers for a map visit at /map?<query>, with lessons the test sends through `lessons`. The account has saved
 * DEMO_MAP_SAVE unless `saved` says otherwise; every document the map saves is appended to `saves`. The account
 * counts its saves and refuses one based on an older revision, as the API does.
 */
export function mapVisit(
  query: Params = {},
  { saved = DEMO_MAP_SAVE, firstName, userId, locale = 'hu' }: MapVisitOptions = {},
) {
  if (locale) localStorage.setItem(INTERFACE_LOCALE_KEY, locale);
  const lessons = new Subject<readonly MapLesson[]>();
  const requests = { count: 0 };
  const saves: ProgressDocument[] = [];
  const account: TestAccount = {
    state: saved,
    revision: saved ? 1 : 0,
    failure: null,
    unreadable: false,
    loads: 0,
  };
  /** Another device saves `state` to the account. */
  const otherDevice = (state: ProgressDocument): void => {
    account.state = state;
    account.revision++;
  };
  TestBed.configureTestingModule({
    providers: [
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
      },
      {
        provide: MapLessonsApiService,
        useValue: {
          getLessons: () => {
            requests.count++;
            return lessons;
          },
        },
      },
      {
        provide: ProgressApiService,
        useValue: {
          load: (): Observable<SavedProgress> => {
            account.loads++;
            return account.unreadable
              ? throwError(() => new ApiError(0, 'unreachable'))
              : of({ state: account.state, revision: account.revision });
          },
          save: (
            _scope: string,
            state: ProgressDocument,
            baseRevision: number,
          ): Observable<number> => {
            if (account.failure) return throwError(() => account.failure);
            if (baseRevision !== account.revision)
              return throwError(() => new ApiError(409, 'stale'));
            saves.push(state);
            account.state = state;
            return of(++account.revision);
          },
        },
      },
      {
        provide: AuthService,
        useValue: {
          user: signal(
            firstName === undefined && userId === undefined ? null : { id: userId, firstName },
          ),
          logout: () => Promise.resolve(),
          deleteAccount: () => Promise.resolve(),
        },
      },
    ],
  });
  return { lessons, requests, saves, account, otherDevice };
}
