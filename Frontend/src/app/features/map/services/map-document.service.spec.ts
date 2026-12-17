import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { MAP_STYLESHEET_HREF, MapDocumentService } from './map-document.service';
import { MapStore } from './map-store.service';
import { mapVisit } from './testing';

function open(query = {}, href: string | null = null) {
  const visit = mapVisit(query);
  TestBed.configureTestingModule({
    providers: [MapStore, MapDocumentService, { provide: MAP_STYLESHEET_HREF, useValue: href }],
  });
  const store = TestBed.inject(MapStore);
  const service = TestBed.inject(MapDocumentService);
  visit.lessons.next(MAP_LESSONS);
  TestBed.tick();
  return { store, service, doc: TestBed.inject(DOCUMENT) };
}

describe('MapDocumentService', () => {
  let theme: HTMLMetaElement;

  beforeEach(() => {
    localStorage.clear();
    theme = document.createElement('meta');
    theme.name = 'theme-color';
    theme.content = '#127370';
    document.head.appendChild(theme);
    document.documentElement.lang = 'hu';
  });

  afterEach(() => {
    theme.remove();
  });

  it('dresses the document as the prototype page while the map is open, and undoes it after', () => {
    const { store, doc } = open({ calm: '' });
    const html = doc.documentElement;
    expect(html.classList.contains('pod-map')).toBe(true);
    expect(theme.content).toBe('#0B4F4A');
    expect(doc.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe(
      'assets/brand/pod_logo_icon.svg',
    );
    expect(doc.body.classList.contains('is-calm')).toBe(true);
    expect(doc.body.classList.contains('is-worlds')).toBe(true);

    store.setLang('ro');
    store.enterWorld('ro0');
    TestBed.tick();
    expect(html.lang).toBe('ro');
    expect(doc.body.classList.contains('is-worlds')).toBe(false);

    TestBed.resetTestingModule();
    expect(html.classList.contains('pod-map')).toBe(false);
    expect(html.lang).toBe('hu');
    expect(theme.content).toBe('#127370');
    expect(doc.body.classList.contains('is-calm')).toBe(false);
    expect(doc.querySelector('link[rel="icon"]')).toBeNull();
  });

  it('marks html.pod-motion while the learner has turned animations on', () => {
    const { store, doc } = open();
    expect(doc.documentElement.classList.contains('pod-motion')).toBe(false);
    store.allowMotion();
    TestBed.tick();
    expect(doc.documentElement.classList.contains('pod-motion')).toBe(true);
  });

  it('links the map stylesheet and is ready once it has loaded', () => {
    const { service, doc } = open({}, 'map.css');
    const link = doc.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href="map.css"]');
    expect(link).not.toBeNull();
    expect(service.stylesReady()).toBe(false);
    link?.dispatchEvent(new Event('load'));
    expect(service.stylesReady()).toBe(true);
    TestBed.resetTestingModule();
    expect(doc.querySelector('link[href="map.css"]')).toBeNull();
  });

  it('follows the Design Lab frame: language, calm mode', () => {
    const { store } = open();
    window.dispatchEvent(new MessageEvent('message', { data: { pod: 'lang', lang: 'ro' } }));
    window.dispatchEvent(new MessageEvent('message', { data: { pod: 'calm', calm: true } }));
    window.dispatchEvent(new MessageEvent('message', { data: 'unrelated' }));
    expect(store.lang()).toBe('ro');
    expect(store.calm()).toBe(true);
  });
});
