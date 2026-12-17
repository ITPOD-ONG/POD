import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { z } from 'zod';
import type { MapLesson } from '../../../core/domain/map/map-progress';
import { ApiService } from '../../../core/services/api.service';

const text = z.string().min(1);

const MapLessonsPayloadSchema = z.object({
  lessons: z
    .array(
      z.object({
        key: text,
        number: z.number().int().positive(),
        kind: z.enum(['lesson', 'podium']),
        title: z.object({ ro: text, hu: text }),
        minutes: z.number().int().positive(),
        words: z.array(
          z.object({
            ro: text,
            hu: text,
            swatch: z
              .string()
              .regex(/^#[0-9A-F]{6}$/)
              .optional(),
          }),
        ),
      }),
    )
    .min(1),
});

/** The learning map's API: its lessons, in map order. */
@Injectable({ providedIn: 'root' })
export class MapLessonsApiService {
  readonly #api = inject(ApiService);

  getLessons(): Observable<readonly MapLesson[]> {
    return this.#api.get('/map/lessons', MapLessonsPayloadSchema).pipe(
      map(({ lessons }) =>
        lessons.map((lesson): MapLesson => ({
          ...lesson,
          words: lesson.words.map(({ ro, hu, swatch }) =>
            swatch === undefined ? { ro, hu } : { ro, hu, swatch },
          ),
        })),
      ),
    );
  }
}
