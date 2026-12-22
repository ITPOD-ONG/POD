import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { DeviceLocationService } from './device-location.service';

type Options = { enableHighAccuracy?: boolean; maximumAge?: number; timeout?: number };
type Success = (position: { coords: { latitude: number; longitude: number } }) => void;

/** A browser whose device answers `position` (or refuses), and whose permission state is `state`. */
function device(nav: {
  state?: string | Error;
  position?: { latitude: number; longitude: number } | null;
  geolocation?: boolean;
}) {
  const asked: Options[] = [];
  const navigator: Record<string, unknown> = {
    permissions: {
      query: (descriptor: { name: string }) =>
        nav.state instanceof Error
          ? Promise.reject(nav.state)
          : Promise.resolve({ state: nav.state ?? 'prompt', name: descriptor.name }),
    },
  };
  if (nav.geolocation !== false)
    navigator['geolocation'] = {
      getCurrentPosition: (ok: Success, fail: (error: unknown) => void, options: Options) => {
        asked.push(options);
        if (nav.position) ok({ coords: nav.position });
        else fail({ code: 1 });
      },
    };
  TestBed.configureTestingModule({
    providers: [{ provide: DOCUMENT, useValue: { defaultView: { navigator } } }],
  });
  return { service: TestBed.inject(DeviceLocationService), asked };
}

describe('DeviceLocationService', () => {
  it('gives the device’s position rounded to a tenth of a degree, and nothing finer', async () => {
    const { service, asked } = device({ position: { latitude: 46.771234, longitude: 23.589876 } });
    const place = await service.locate();
    expect(place).toEqual({ lat: 46.8, lon: 23.6 });
    expect(JSON.stringify(place)).not.toMatch(/771|589/);
    // the network's rough position is enough, and a recent one is not looked up again
    expect(asked).toEqual([
      { enableHighAccuracy: false, maximumAge: 30 * 60_000, timeout: 10_000 },
    ]);
  });

  it('gives nothing when the learner or the device refuses', async () => {
    expect(await device({ position: null }).service.locate()).toBeNull();
  });

  it('says what the browser would do if asked', async () => {
    expect(await device({ state: 'granted' }).service.permission()).toBe('granted');
    TestBed.resetTestingModule();
    expect(await device({ state: 'prompt' }).service.permission()).toBe('prompt');
    TestBed.resetTestingModule();
    expect(await device({ state: 'denied' }).service.permission()).toBe('denied');
  });

  it('takes a browser that cannot say as one that asks the learner', async () => {
    const { service } = device({ state: new TypeError('geolocation is not a permission name') });
    expect(await service.permission()).toBe('prompt');
  });

  it('has no position on a device without one', async () => {
    const { service } = device({ geolocation: false, state: 'granted' });
    expect(await service.permission()).toBe('denied');
    expect(await service.locate()).toBeNull();
  });
});
