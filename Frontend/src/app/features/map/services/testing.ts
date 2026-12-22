import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, type Params } from '@angular/router';
import { signal } from '@angular/core';
import { of, Subject, type Observable } from 'rxjs';
import { initialProgress, type MapLesson } from '../../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import type { AccountLocale } from '../../../core/domain/locale';
import type { ProgressDocument } from '../../../core/domain/saved-progress';
import { AuthService } from '../../../core/services/auth.service';
import { ProgressApiService } from '../../../core/services/progress-api.service';
import { DEFAULT } from '../art/avatar';
import { MapLessonsApiService } from './map-lessons-api.service';

export type MapVisitOptions = Readonly<{
  /** The document the account saved for the map; DEMO_MAP_SAVE by default, null for a new account. */
  saved?: ProgressDocument | null;
  /** The signed-in account's first name; none by default, so the learner is called Bence, as in the prototype. */
  firstName?: string;
  /** The language the signed-in account was registered in; none by default. */
  locale?: AccountLocale;
}>;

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
 * DEMO_MAP_SAVE unless `saved` says otherwise; every document the map saves is appended to `saves`.
 */
export function mapVisit(
  query: Params = {},
  { saved = DEMO_MAP_SAVE, firstName, locale }: MapVisitOptions = {},
) {
  const lessons = new Subject<readonly MapLesson[]>();
  const requests = { count: 0 };
  const saves: ProgressDocument[] = [];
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
          load: (): Observable<ProgressDocument | null> => of(saved),
          save: (_scope: string, state: ProgressDocument): Observable<void> => {
            saves.push(state);
            return of(undefined);
          },
        },
      },
      {
        provide: AuthService,
        useValue: {
          user: signal(
            firstName === undefined && locale === undefined
              ? null
              : { firstName: firstName ?? '', locale },
          ),
          logout: () => Promise.resolve(),
          deleteAccount: () => Promise.resolve(),
        },
      },
    ],
  });
  return { lessons, requests, saves };
}
