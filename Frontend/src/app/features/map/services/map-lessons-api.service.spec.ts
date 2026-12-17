import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import {
  API_BASE_URL,
  ApiError,
  UNEXPECTED_RESPONSE_MESSAGE,
} from '../../../core/services/api.service';
import { MapLessonsApiService } from './map-lessons-api.service';

describe('MapLessonsApiService', () => {
  let api: MapLessonsApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api/v1' },
      ],
    });
    api = TestBed.inject(MapLessonsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('reads the lessons, in map order, from GET /map/lessons', async () => {
    const lessons = firstValueFrom(api.getLessons());
    const request = http.expectOne('/api/v1/map/lessons');
    expect(request.request.method).toBe('GET');
    request.flush({ success: true, payload: { lessons: MAP_LESSONS } });
    expect(await lessons).toEqual(MAP_LESSONS);
  });

  it('keeps a word colour only where the content has one', async () => {
    const lessons = firstValueFrom(api.getLessons());
    http
      .expectOne('/api/v1/map/lessons')
      .flush({ success: true, payload: { lessons: MAP_LESSONS } });
    const words = (await lessons).flatMap((lesson) => lesson.words);
    expect(words.filter((word) => 'swatch' in word)).toHaveLength(4);
    expect(
      words.every((word) => !('swatch' in word) || /^#[0-9A-F]{6}$/.test(word.swatch ?? '')),
    ).toBe(true);
  });

  it('rejects a payload that is not the lesson list', async () => {
    const lessons = firstValueFrom(api.getLessons());
    http
      .expectOne('/api/v1/map/lessons')
      .flush({ success: true, payload: { lessons: [{ ...MAP_LESSONS[0], kind: 'quiz' }] } });
    await expect(lessons).rejects.toEqual(new ApiError(200, UNEXPECTED_RESPONSE_MESSAGE));
  });

  it('passes on the API error when the lessons are not available', async () => {
    const lessons = firstValueFrom(api.getLessons());
    http
      .expectOne('/api/v1/map/lessons')
      .flush(
        { success: false, message: 'The map lessons are not available' },
        { status: 404, statusText: 'Not Found' },
      );
    await expect(lessons).rejects.toMatchObject({
      status: 404,
      message: 'The map lessons are not available',
    });
  });
});
