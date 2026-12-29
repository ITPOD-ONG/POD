import { TestBed } from '@angular/core/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, type Params } from '@angular/router';
import { Component, signal } from '@angular/core';
import { of, Subject, throwError, type Observable } from 'rxjs';
import { initialProgress, type MapLesson } from '../../../core/domain/map/map-progress';
import type { LiveReading, Place } from '../../../core/domain/map/weather';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { addressOf, type MapTab } from '../../../core/domain/map/map-address';
import { dayKey } from '../../../core/domain/map/learning-goal';
import {
  MAP_GREETED_KEY,
  type ProgressDocument,
  type SavedProgress,
} from '../../../core/domain/saved-progress';
import { ApiError } from '../../../core/services/api.service';
import type { AccountLocale } from '../../../core/domain/locale';
import { AuthService } from '../../../core/services/auth.service';
import { INTERFACE_LOCALE_KEY } from '../../../core/services/interface-locale.service';
import { ProgressApiService } from '../../../core/services/progress-api.service';
import { DEFAULT } from '../art/avatar';
import { DeviceLocationService, type LocationPermission } from './device-location.service';
import { MapLessonsApiService } from './map-lessons-api.service';
import { MapWeatherApiService } from './map-weather-api.service';

/** Every address leads somewhere, as in the app; the page under test is created by the test, not by the router. */
@Component({ template: '' })
class BlankComponent {}

export type MapVisitOptions = Readonly<{
  /** The tab the visit's address names, inside the world: Learn by default. */
  tab?: MapTab;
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
  /**
   * The device greeted its learner earlier today (D-054), so the visit starts on the map itself: true by default,
   * as the map's tests were written without the greeting in front. False for the day's first entry.
   */
  greeted?: boolean;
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
 * The real weather of a map test (D-044). Every reading the map asks for is listed in `asked` and stays unanswered
 * until the test answers it (`answer`, `fail`), so a test that does neither sees the estimate, as before live
 * weather. The device gives no position unless the test sets `permission` and `place`.
 */
export type TestWeather = {
  /** The places the weather was asked for, in order. */
  asked: Place[];
  /** Answers the newest reading asked for. */
  answer: (reading: LiveReading) => void;
  /** The newest reading asked for cannot be read. */
  fail: () => void;
  permission: LocationPermission;
  /** The device's position (already rounded), given when the browser is asked for it. */
  place: Place | null;
  /** The learner has not answered the browser's question yet: the position comes when the test gives it (`share`). */
  slow: boolean;
  /** The learner's answer to the browser's question: a position, or none. */
  share: (place: Place | null) => void;
  /** How often the device was asked for its position. */
  located: number;
};

/** A real reading: overcast, 8 °C, a light wind, the sun up from 08:07 to 16:40 (UTC+2) on 22 December 2026. */
export const LIVE_READING: LiveReading = {
  code: 3,
  tempC: 8.4,
  windKmh: 6.1,
  gustKmh: 13.3,
  sunrise: 1797919673,
  sunset: 1797950402,
  observedAt: 1797938100,
};

/** Lets the promises under way settle (the device's answer about its position). */
export const settled = async (): Promise<void> => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};

/**
 * Providers for a map visit with the query's parameters, on the world selection, or with `world: 'ro0'` in the world
 * (as the former address /map?world=ro0 leads there), with lessons the test sends through `lessons`. The account has saved
 * DEMO_MAP_SAVE unless `saved` says otherwise; every document the map saves is appended to `saves`. The account
 * counts its saves and refuses one based on an older revision, as the API does.
 */
export function mapVisit(
  query: Params = {},
  {
    saved = DEMO_MAP_SAVE,
    firstName,
    userId,
    locale = 'hu',
    greeted = true,
    tab = 'learn',
  }: MapVisitOptions = {},
) {
  if (locale) localStorage.setItem(INTERFACE_LOCALE_KEY, locale);
  if (greeted) localStorage.setItem(MAP_GREETED_KEY, dayKey(new Date()));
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
  let reading: Subject<LiveReading> | null = null;
  const weather: TestWeather = {
    asked: [],
    answer: (value) => {
      reading?.next(value);
      reading?.complete();
    },
    fail: () => reading?.error(new ApiError(503, 'unavailable')),
    permission: 'denied',
    place: null,
    slow: false,
    share: (place) => {
      for (const answer of waiting.splice(0)) answer(place);
    },
    located: 0,
  };
  const waiting: ((place: Place | null) => void)[] = [];
  /** Another device saves `state` to the account. */
  const otherDevice = (state: ProgressDocument): void => {
    account.state = state;
    account.revision++;
  };
  const { world, ...params } = query as Readonly<Record<string, unknown>>;
  const address = addressOf(world === 'ro0' ? { world, tab } : { world: null });
  const url = address
    .slice(1)
    .split('/')
    .map((path) => ({ path }));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', component: BlankComponent }]),
      provideLocationMocks(),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { queryParamMap: convertToParamMap(params), pathFromRoot: [{ url }] },
        },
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
        provide: MapWeatherApiService,
        useValue: {
          read: (place: Place): Observable<LiveReading> => {
            weather.asked.push(place);
            reading = new Subject<LiveReading>();
            return reading;
          },
        },
      },
      {
        provide: DeviceLocationService,
        useValue: {
          permission: () => Promise.resolve(weather.permission),
          locate: () => {
            weather.located++;
            return weather.slow
              ? new Promise<Place | null>((resolve) => waiting.push(resolve))
              : Promise.resolve(weather.place);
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
  return { lessons, requests, saves, account, otherDevice, weather };
}
