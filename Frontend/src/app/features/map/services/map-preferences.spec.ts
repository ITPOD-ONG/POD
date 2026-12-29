import { DEFAULT_ACCESS } from '../../../core/domain/map/accessibility';
import { MAP_ACCESS_KEY, MAP_QUALITY_KEY } from '../../../core/domain/saved-progress';
import {
  DETAIL_KEY,
  MOTION_KEY,
  readAccess,
  readDetail,
  readMotion,
  readQuality,
  saveAccess,
  saveDetail,
  saveMotion,
  saveQuality,
} from './map-preferences';

describe('map preferences', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('keeps the prototype keys and value formats', () => {
    expect(DETAIL_KEY).toBe('pod.design-lab.book-dragon.detail');
    expect(MOTION_KEY).toBe('pod.book-dragon.motion');
    saveDetail('lite');
    saveMotion('calm');
    expect(localStorage.getItem(DETAIL_KEY)).toBe('lite');
    expect(localStorage.getItem(MOTION_KEY)).toBe('calm');
  });

  it('reads the saved values and falls back to the defaults', () => {
    expect(readDetail()).toBe('rich');
    expect(readMotion()).toBe('auto');
    localStorage.setItem(DETAIL_KEY, 'lite');
    localStorage.setItem(MOTION_KEY, 'on');
    expect(readDetail()).toBe('lite');
    expect(readMotion()).toBe('on');
    localStorage.setItem(DETAIL_KEY, 'ultra');
    localStorage.setItem(MOTION_KEY, 'fast');
    expect(readDetail()).toBe('rich');
    expect(readMotion()).toBe('auto');
  });

  it('keeps the graphics quality under its own key, and reads Automatic where nothing is saved (D-070)', () => {
    expect(MAP_QUALITY_KEY).toBe('pod.map.quality.v1');
    expect(readQuality()).toBe('auto');
    saveQuality('high');
    expect(localStorage.getItem(MAP_QUALITY_KEY)).toBe('high');
    expect(readQuality()).toBe('high');
    localStorage.setItem(MAP_QUALITY_KEY, 'ultra');
    expect(readQuality()).toBe('auto');
  });

  it('keeps the accessibility options under their own key, and reads the defaults where nothing is saved (D-073)', () => {
    expect(MAP_ACCESS_KEY).toBe('pod.map.access.v1');
    expect(readAccess()).toEqual(DEFAULT_ACCESS);
    saveAccess({ largeText: true, highContrast: false, soundFree: true, hand: 'left' });
    expect(localStorage.getItem(MAP_ACCESS_KEY)).toBe(
      '{"largeText":true,"highContrast":false,"soundFree":true,"hand":"left"}',
    );
    expect(readAccess()).toEqual({
      largeText: true,
      highContrast: false,
      soundFree: true,
      hand: 'left',
    });
    localStorage.setItem(MAP_ACCESS_KEY, 'large');
    expect(readAccess()).toEqual(DEFAULT_ACCESS);
  });

  it('reads Low on a device that had saved the lighter detail before the quality existed', () => {
    localStorage.setItem(DETAIL_KEY, 'lite');
    expect(readQuality()).toBe('low');
    // A choice made since wins over it.
    saveQuality('auto');
    expect(readQuality()).toBe('auto');
  });

  it('works without storage (private mode)', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(readMotion()).toBe('auto');
    expect(readDetail()).toBe('rich');
    expect(readQuality()).toBe('auto');
    expect(() => {
      saveMotion('on');
      saveQuality('low');
    }).not.toThrow();
    get.mockRestore();
    set.mockRestore();
  });
});
