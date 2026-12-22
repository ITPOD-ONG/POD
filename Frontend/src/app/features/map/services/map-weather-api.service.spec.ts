import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  API_BASE_URL,
  ApiError,
  isUnreachable,
  UNEXPECTED_RESPONSE_MESSAGE,
} from '../../../core/services/api.service';
import { MapWeatherApiService } from './map-weather-api.service';
import { LIVE_READING } from './testing';

describe('MapWeatherApiService', () => {
  let api: MapWeatherApiService;
  let http: HttpTestingController;
  const URL = '/api/v1/weather?lat=46.8&lon=23.6';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api/v1' },
      ],
    });
    api = TestBed.inject(MapWeatherApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('reads the weather of a place from the POD API, and from nowhere else', async () => {
    const reading = firstValueFrom(api.read({ lat: 46.8, lon: 23.6 }));
    const request = http.expectOne(URL);
    expect(request.request.method).toBe('GET');
    // what the API adds (the cell it read) is left out
    request.flush({ success: true, payload: { ...LIVE_READING, lat: 46.8, lon: 23.6 } });
    expect(await reading).toEqual(LIVE_READING);
  });

  it('sends a place south and west of zero as it is', () => {
    api.read({ lat: -33.9, lon: -0.1 }).subscribe();
    http.expectOne('/api/v1/weather?lat=-33.9&lon=-0.1').flush({
      success: true,
      payload: LIVE_READING,
    });
  });

  it('refuses a reading that is not one', async () => {
    for (const payload of [
      {},
      { ...LIVE_READING, code: 'rain' },
      { ...LIVE_READING, code: 100 },
      { ...LIVE_READING, tempC: null },
      { ...LIVE_READING, windKmh: -1 },
      { ...LIVE_READING, sunrise: 1.5 },
    ]) {
      const reading = firstValueFrom(api.read({ lat: 46.8, lon: 23.6 }));
      http.expectOne(URL).flush({ success: true, payload });
      await expect(reading).rejects.toEqual(new ApiError(200, UNEXPECTED_RESPONSE_MESSAGE));
    }
  });

  it('fails as unreachable when the weather is not available or there is no network', async () => {
    const unavailable = firstValueFrom(api.read({ lat: 46.8, lon: 23.6 }));
    http
      .expectOne(URL)
      .flush(
        { success: false, message: 'The weather is not available' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    expect(isUnreachable(await unavailable.catch((error: unknown) => error))).toBe(true);

    const offline = firstValueFrom(api.read({ lat: 46.8, lon: 23.6 }));
    http.expectOne(URL).error(new ProgressEvent('error'));
    expect(isUnreachable(await offline.catch((error: unknown) => error))).toBe(true);
  });
});
