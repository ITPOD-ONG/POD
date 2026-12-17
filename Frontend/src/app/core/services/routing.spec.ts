import { Component, DestroyRef, inject, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import {
  provideRouter,
  RouteReuseStrategy,
  Router,
  RouterOutlet,
  withComponentInputBinding,
} from '@angular/router';
import { RemountOnParamChangeStrategy } from './remount-on-param-change.strategy';
import { RouteAnnouncerService } from './route-announcer.service';

let created = 0;

@Component({ selector: 'pod-page', template: '<h1>Page {{ id() }}</h1>' })
class PageComponent {
  readonly id = input('');
  constructor() {
    created++;
  }
}

@Component({ selector: 'pod-shell', imports: [RouterOutlet], template: '<router-outlet />' })
class ShellComponent {
  readonly announcer = inject(RouteAnnouncerService);
}

function setup() {
  created = 0;
  TestBed.configureTestingModule({
    providers: [
      provideRouter(
        [
          { path: 'same/:id', title: 'Same title', component: PageComponent },
          { path: 'other', title: 'Other title', component: PageComponent },
        ],
        withComponentInputBinding(),
      ),
      { provide: RouteReuseStrategy, useClass: RemountOnParamChangeStrategy },
    ],
  });
  const fixture = TestBed.createComponent(ShellComponent);
  fixture.componentInstance.announcer.connect(fixture.componentRef.injector.get(DestroyRef));
  const router = TestBed.inject(Router);
  const go = async (url: string) => {
    await router.navigateByUrl(url);
    await fixture.whenStable();
  };
  return { fixture, go, announcement: fixture.componentInstance.announcer.announcement };
}

describe('RemountOnParamChangeStrategy', () => {
  it('recreates the page when a path parameter changes, as Next.js did, and keeps it otherwise', async () => {
    const { go } = setup();
    await go('/same/hu');
    expect(created).toBe(1);
    await go('/same/ro');
    expect(created).toBe(2);
    await go('/same/ro?x=1');
    expect(created).toBe(2);
  });
});

describe('RouteAnnouncerService', () => {
  it('announces a changed page title after a client-side navigation, never on the first load', async () => {
    const { go, announcement } = setup();
    await go('/same/hu');
    expect(TestBed.inject(Title).getTitle()).toBe('Same title');
    expect(announcement()).toBe('');
    await go('/same/ro');
    expect(announcement()).toBe('');
    await go('/other');
    expect(announcement()).toBe('Other title');
  });
});
