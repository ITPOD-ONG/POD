import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  type Event,
} from '@angular/router';
import { Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { StartScreenService } from './start-screen.service';

describe('StartScreenService', () => {
  function start(checking = false) {
    const events = new Subject<Event>();
    const auth = { checking: signal(checking) };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: { events } },
      ],
    });
    return { screen: TestBed.inject(StartScreenService), events, auth };
  }

  it('is shown from the start until the first address has led to a page', () => {
    const { screen, events } = start();
    expect(screen.shown()).toBe(true);
    events.next(new NavigationStart(1, '/worlds'));
    expect(screen.shown()).toBe(true);
    events.next(new NavigationEnd(1, '/worlds', '/worlds'));
    expect(screen.shown()).toBe(false);
    // Later navigations (a tab, a sheet's address) never bring it back.
    events.next(new NavigationStart(2, '/ro-zero/learn'));
    expect(screen.shown()).toBe(false);
    expect(events.observed).toBe(false);
  });

  it('stays while a guard sends the visitor on to another address', () => {
    const { screen, events } = start();
    events.next(new NavigationCancel(1, '/worlds', '', NavigationCancellationCode.Redirect));
    expect(screen.shown()).toBe(true);
    events.next(
      new NavigationCancel(2, '/a', '', NavigationCancellationCode.SupersededByNewNavigation),
    );
    expect(screen.shown()).toBe(true);
    events.next(new NavigationEnd(3, '/login', '/login'));
    expect(screen.shown()).toBe(false);
  });

  it('leaves when the first address fails or is refused, so that it never stands for good', () => {
    const failed = start();
    failed.events.next(new NavigationError(1, '/worlds', new Error('chunk')));
    expect(failed.screen.shown()).toBe(false);

    TestBed.resetTestingModule();
    const refused = start();
    refused.events.next(
      new NavigationCancel(1, '/worlds', '', NavigationCancellationCode.GuardRejected),
    );
    expect(refused.screen.shown()).toBe(false);
  });

  it('is shown while the server is asked who is signed in', () => {
    const { screen, events, auth } = start(true);
    events.next(new NavigationEnd(1, '/worlds', '/worlds'));
    expect(screen.shown()).toBe(true);
    auth.checking.set(false);
    expect(screen.shown()).toBe(false);
  });

  it('is shown for as long as a page holds it, each page releasing its own hold once', () => {
    const { screen, events } = start();
    const map = screen.hold();
    const other = screen.hold();
    events.next(new NavigationEnd(1, '/worlds', '/worlds'));
    expect(screen.shown()).toBe(true);
    map();
    map();
    expect(screen.shown()).toBe(true);
    other();
    expect(screen.shown()).toBe(false);
    // A page that loads again later (the map, after "Try again") holds it again.
    const again = screen.hold();
    expect(screen.shown()).toBe(true);
    again();
    expect(screen.shown()).toBe(false);
  });
});
