import { TestBed } from '@angular/core/testing';
import { INTERFACE_LOCALE_KEY, InterfaceLocaleService } from './interface-locale.service';

/** The service as a new page load creates it. */
const load = () => {
  TestBed.resetTestingModule();
  return TestBed.inject(InterfaceLocaleService);
};

describe('InterfaceLocaleService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('is English until a language is chosen, and stores nothing by itself', () => {
    expect(load().locale()).toBe('en');
    expect(localStorage.length).toBe(0);
  });

  it('keeps the choice for the next visit', () => {
    load().set('hu');
    expect(localStorage.getItem(INTERFACE_LOCALE_KEY)).toBe('hu');
    expect(load().locale()).toBe('hu');
  });

  it('uses a language the address asks for without keeping it, and ignores an unknown one', () => {
    load().set('ro');
    const locales = load();
    locales.useForVisit('hu');
    expect(locales.locale()).toBe('hu');
    locales.useForVisit('de');
    locales.useForVisit(null);
    expect(locales.locale()).toBe('hu');
    expect(load().locale()).toBe('ro');
  });

  it('hands a sign-in choice over once, and none for a language that came from the account', () => {
    load().set('hu');
    // It waits across page loads until an account takes it.
    const locales = load();
    expect(locales.takeChoice()).toBe('hu');
    expect(locales.takeChoice()).toBeNull();
    expect(locales.locale()).toBe('hu');

    locales.set('hu');
    locales.keep('ro');
    expect(load().locale()).toBe('ro');
    expect(load().takeChoice()).toBeNull();
  });

  it('ignores a stored value that is not a language', () => {
    localStorage.setItem(INTERFACE_LOCALE_KEY, 'de');
    expect(load().locale()).toBe('en');
  });
});
