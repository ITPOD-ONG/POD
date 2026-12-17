import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { DevelopmentContentSchema, type DevelopmentContent } from '../models/development-content';

/** The development lesson API. */
@Injectable({ providedIn: 'root' })
export class DevelopmentLessonApiService {
  readonly #api = inject(ApiService);

  getContent(): Observable<DevelopmentContent> {
    return this.#api.get('/development-lesson', DevelopmentContentSchema);
  }
}
