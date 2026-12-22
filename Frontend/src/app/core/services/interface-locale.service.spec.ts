import { TestBed } from '@angular/core/testing';
import { INTERFACE_LOCALE_KEY, InterfaceLocaleService } from './interface-locale.service';

describe('InterfaceLocaleService', () => {
  beforeEach(() => {
    localStorage.clear();
    history.replaceState(null, '', '/');
  });
  afterEach(() => {
    history.replaceState(null, '', '/');
  });

  const service = () => TestBed.inject(InterfaceLocaleService);

  it('has no choice until the visitor makes one', () => {
    expect(service().choice()).toBeNull();
    expect(service().saved()).toBeNull();
  });

  it.each(['hu', 'ro', 'en'] as const)('keeps %s for the next visit', (locale) => {
    service().set(locale);
    expect(service().choice()).toBe(locale);
    expect(localStorage.getItem(INTERFACE_LOCALE_KEY)).toBe(locale);
    TestBed.resetTestingModule();
    expect(service().choice()).toBe(locale);
  });

  it('prefers the language asked for in the address, without saving it', () => {
    localStorage.setItem(INTERFACE_LOCALE_KEY, 'hu');
    history.replaceState(null, '', '/?lang=en');
    expect(service().choice()).toBe('en');
    expect(service().saved()).toBe('hu');
  });

  it('ignores a language it does not have', () => {
    localStorage.setItem(INTERFACE_LOCALE_KEY, 'de');
    history.replaceState(null, '', '/?lang=fr');
    expect(service().choice()).toBeNull();
  });
});
