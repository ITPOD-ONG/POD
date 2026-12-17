import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { z } from 'zod';
import {
  API_BASE_URL,
  ApiError,
  ApiService,
  UNEXPECTED_RESPONSE_MESSAGE,
  UNREACHABLE_MESSAGE,
} from './api.service';

const Health = z.object({ status: z.literal('ok') });

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'https://api.test/api/v1' },
      ],
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  const request = () => firstValueFrom(api.get('/health', Health));
  const failure = async (response: Promise<unknown>): Promise<ApiError> => {
    try {
      await response;
    } catch (error) {
      if (error instanceof ApiError) return error;
      throw error;
    }
    throw new Error('expected the request to fail');
  };

  it('unwraps and validates the payload', async () => {
    const response = request();
    http
      .expectOne('https://api.test/api/v1/health')
      .flush({ success: true, payload: { status: 'ok' } });
    expect(await response).toEqual({ status: 'ok' });
  });

  it('rejects a success envelope whose payload does not validate', async () => {
    const response = failure(request());
    http
      .expectOne('https://api.test/api/v1/health')
      .flush({ success: true, payload: { status: 'down' } });
    expect(await response).toMatchObject({ status: 200, message: UNEXPECTED_RESPONSE_MESSAGE });
  });

  it('maps an API failure with its message and field errors', async () => {
    const response = failure(request());
    http.expectOne('https://api.test/api/v1/health').flush(
      {
        success: false,
        message: 'Validation failed',
        errors: [{ path: 'query.page', message: 'Too small' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(await response).toMatchObject({
      status: 400,
      message: 'Validation failed',
      errors: [{ path: 'query.page', message: 'Too small' }],
    });
  });

  it('never surfaces a non-API error body', async () => {
    const response = failure(request());
    http
      .expectOne('https://api.test/api/v1/health')
      .flush('<html>proxy error</html>', { status: 502, statusText: 'Bad Gateway' });
    expect(await response).toMatchObject({ status: 502, message: UNEXPECTED_RESPONSE_MESSAGE });
  });

  it('reports an unreachable server', async () => {
    const response = failure(request());
    http.expectOne('https://api.test/api/v1/health').error(new ProgressEvent('error'));
    expect(await response).toMatchObject({ status: 0, message: UNREACHABLE_MESSAGE });
  });
});
