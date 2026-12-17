import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, type Params } from '@angular/router';
import { Subject } from 'rxjs';
import type { MapLesson } from '../../../core/domain/map/map-progress';
import { MapLessonsApiService } from './map-lessons-api.service';

/** Providers for a map visit at /map?<query>, with lessons the test sends through `lessons`. */
export function mapVisit(query: Params = {}) {
  const lessons = new Subject<readonly MapLesson[]>();
  const requests = { count: 0 };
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
    ],
  });
  return { lessons, requests };
}
