import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { initialProgress, statusesFor } from '../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../core/domain/map/testing/map-lessons';
import { installFakeAudio, removeFakeAudio } from './audio/testing';
import { MapPageComponent } from './map-page.component';
import { MAP_STYLESHEET_HREF } from './services/map-document.service';
import { accountCopy } from './components/account-panel/account.i18n';
import { SAVE_DELAY_MS } from './services/map-store.service';
import { DEMO_MAP_SAVE, mapVisit } from './services/testing';

async function render(query: Params = {}, loaded = true) {
  const visit = mapVisit(query);
  TestBed.configureTestingModule({ providers: [{ provide: MAP_STYLESHEET_HREF, useValue: null }] });
  const fixture = TestBed.createComponent(MapPageComponent);
  const element = fixture.nativeElement as HTMLElement;
  const stable = async () => {
    await fixture.whenStable();
    return element;
  };
  if (loaded) visit.lessons.next(MAP_LESSONS);
  await stable();
  const click = async (selector: string) => {
    element.querySelector<HTMLElement>(selector)?.click();
    await stable();
  };
  return { element, visit, stable, click };
}

const text = (root: HTMLElement, selector: string) => root.querySelector(selector)?.textContent;
const all = (root: HTMLElement, selector: string) =>
  [...root.querySelectorAll(selector)].map((el) => el.textContent);

describe('MapPageComponent', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('says the map is loading, then shows the world selection', async () => {
    const { element, visit, stable } = await render({}, false);
    expect(text(element, '[role="status"].sr-only')).toBe('A térkép betöltése…');
    expect(element.querySelector('.w-worlds')).toBeNull();
    visit.lessons.next(MAP_LESSONS);
    await stable();
    expect(text(element, 'h1.w-worlds-h')).toBe('Válassz világot');
    expect(all(element, '.w-wcard h2')).toEqual(['Román nulláról', 'Iskola', 'Munka']);
    expect(text(element, '.w-pill-on')).toBe('3 / 8 lecke kész');
    expect(element.querySelectorAll('.w-wcard [data-action="enter"]')).toHaveLength(1);
    expect(element.querySelectorAll('.w-wcard button[disabled]')).toHaveLength(2);
  });

  it('says when the map cannot be loaded and tries again', async () => {
    const { element, visit, click, stable } = await render({ lang: 'ro' }, false);
    visit.lessons.error(new Error('offline'));
    await stable();
    expect(text(element, '[role="alert"] .panel-text')).toBe('Harta nu a putut fi încărcată.');
    expect(text(element, '[role="alert"] button')).toBe('Încearcă din nou');
    await click('[role="alert"] button');
    expect(visit.requests.count).toBe(2);
  });

  it('shows the map card on the Learn tab and changes the time of day', async () => {
    const { element, click } = await render({ world: 'ro0', time: 'day', wx: 'rain', lab: '' });
    const card = () => element.querySelector('.a-main .w-mapcard');
    expect(card()?.getAttribute('data-time')).toBe('day');
    expect(card()?.getAttribute('data-wx')).toBe('rain');
    expect(element.querySelector('.w-mapcard svg.map-art')?.innerHTML).toContain('w-vig');
    expect(element.querySelector('.w-mapcard .map > svg.w-lights')).not.toBeNull();
    expect(text(element, '#time-btn span')).toBe('Nappal');
    await click('#time-btn');
    expect(card()?.getAttribute('data-time')).toBe('dusk');
    expect(text(element, '#time-btn span')).toBe('Alkony');
    expect(element.ownerDocument.activeElement?.id).toBe('time-btn');
    await click('.a-bottom [data-action="tab"][data-v="profile"]');
    expect(card()).toBeNull();
  });

  it('greets the learner above the map, and Podi answers a press', async () => {
    const { element, click } = await render({
      world: 'ro0',
      time: 'night',
      wx: 'cloudy',
      season: 'winter',
    });
    // Between the world bar and the map, as in the prototype.
    const [bar, hello, map] = ['.w-worldbtn', '.w-hello', '.w-mapcard'].map((s) =>
      element.querySelector(`.a-main ${s}`),
    );
    if (!bar || !hello || !map) throw new Error('not rendered');
    expect(bar.compareDocumentPosition(hello) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(hello.compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(text(element, '.w-hello .a-kicker')).toBe('Szia, Bence!');
    expect(text(element, '.w-podictx')).toBe('Podi ásít, de éjjel is szívesen tanul veled.');
    await click('.w-poke');
    expect(element.querySelector('.w-poke svg.dragon')?.getAttribute('class')).toContain(
      'podi-anim-nod',
    );
    expect(element.ownerDocument.activeElement?.classList.contains('w-poke')).toBe(true);
  });

  it('shows the Design Lab in the rail and below the map, and previews a stage with its announcement', async () => {
    const { element, click } = await render({
      world: 'ro0',
      stage: 'start',
      time: 'day',
      wx: 'sunny',
      lab: '',
    });
    expect(element.querySelector('.a-rail .w-lab')).not.toBeNull();
    expect(element.querySelector('.a-main .w-below.a-only-mobile .w-lab')).not.toBeNull();
    expect(element.querySelector('#w-city')).not.toBeNull();
    expect(element.querySelector('#w-city-m')).not.toBeNull();
    await click('.w-below [data-action="stage"][data-v="bridge"]');
    expect(text(element, '.pod-toast')).toBe(
      'Új régió nyílt meg: Mezők · Új régió nyílt meg: Folyópart',
    );
    expect(element.querySelector('.pod-toast')?.classList.contains('is-on')).toBe(true);
    expect(element.querySelector('.w-mapcard .map')?.classList.contains('is-regionin')).toBe(true);
    expect(
      element
        .querySelector('.a-rail [data-action="stage"][aria-pressed="true"]')
        ?.getAttribute('data-v'),
    ).toBe('bridge');
  });

  it('changes the world from the Design Lab: time, weather and detail', async () => {
    const { element, click } = await render({ world: 'ro0', time: 'day', wx: 'sunny', lab: '' });
    const card = () => element.querySelector('.a-main .w-mapcard');
    await click('.w-below [data-action="time"][data-v="night"]');
    expect(card()?.getAttribute('data-time')).toBe('night');
    await click('.w-below [data-action="wxcond"][data-v="snow"]');
    expect(card()?.getAttribute('data-wx')).toBe('snow');
    await click('.w-below [data-action="detail"][data-v="lite"]');
    expect(card()?.getAttribute('data-detail')).toBe('lite');
  });

  it('enters the world and moves between the tabs', async () => {
    const { element, click } = await render();
    await click('[data-action="enter"][data-v="ro0"]');
    expect(element.querySelector('.a-app.w-world')).not.toBeNull();
    expect(text(element, '.a-main h1')).toBe('Utad a táborig');
    expect(element.querySelector('.a-bottom [data-v="learn"]')?.getAttribute('aria-current')).toBe(
      'page',
    );

    await click('.a-bottom [data-action="tab"][data-v="practice"]');
    expect(text(element, '.a-main h1')).toBe('Gyakorlás');
    expect(
      element.querySelector('.a-bottom [data-v="practice"]')?.getAttribute('aria-current'),
    ).toBe('page');
    expect(element.querySelector('.a-bottom [data-v="learn"]')?.hasAttribute('aria-current')).toBe(
      false,
    );
    expect(element.querySelector('.a-bottom .nav-slime')?.getAttribute('style')).toBe('--i:1');

    await click('.a-sidenav [data-action="tab"][data-v="opps"]');
    expect(text(element, '.a-main .panel-kicker')).toBe('2027');

    await click('[data-action="worlds"]');
    expect(element.querySelector('.w-worlds')).not.toBeNull();
  });

  it('shows the XP meter, the bridge as the one progress panel, and the talk item', async () => {
    const { element } = await render({ world: 'ro0' });
    const meters = element.querySelectorAll('.a-top .g-meter');
    expect(meters.length).toBe(1);
    expect(meters[0]?.getAttribute('title')).toBe('340 XP összesen · Napi cél: 0 / 30 XP');
    for (const panels of ['.a-rail', '.a-main .w-below']) {
      expect(
        [...element.querySelectorAll(`${panels} > *`)].map((card) => card.tagName.toLowerCase()),
      ).toEqual(['pod-bridge-card']);
      expect(element.querySelector(`${panels} .w-bridgecard`)?.textContent).toContain('7/12');
    }
    // No Design Lab, time or weather controls, level, goal or journey panels, nor the prototype's notes.
    for (const gone of [
      '.w-lab',
      '.w-timebtn',
      '.w-wxpill',
      '.a-level',
      '.a-today',
      '.a-goal',
      '.a-note',
      '.a-sub',
    ]) {
      expect(element.querySelector(`.w-world ${gone}:not(.w-bridgecard *)`)).toBeNull();
    }
    expect(text(element, '.a-main h1')).toBe('Utad a táborig');
    const talk = element.querySelector('.a-bottom .nav-talk');
    expect(talk?.getAttribute('data-action')).toBe('rphub');
    expect(talk?.getAttribute('aria-label')).toBe('Beszélgetés Podival');
    expect(talk?.querySelector('.nav-podi')?.classList.contains('ds-3')).toBe(true);
  });

  it("keeps the Design Lab and the map's time and weather controls as an internal tool (?lab)", async () => {
    const { element } = await render({ world: 'ro0', lab: '' });
    expect(element.querySelector('.a-rail .w-lab')).not.toBeNull();
    expect(element.querySelector('.a-main .w-below .w-lab')).not.toBeNull();
    expect(element.querySelector('.a-main .w-mapcard > .w-timebtn')).not.toBeNull();
    expect(element.querySelector('.a-main .w-mapcard > .w-wxpill')).not.toBeNull();
  });
  it('continues from what another device saved once the page is shown again and no sheet is open', async () => {
    const { element, visit, stable, click } = await render({ world: 'ro0', noscroll: '' });
    // The XP meter's title (its number counts up to a gain); the header's one meter since the map's cleanup (D-045).
    const xp = () => element.querySelector('.a-top .chip-xp')?.getAttribute('title')?.split(' ')[0];
    expect(xp()).toBe('340');
    // What entering the world changed (Podi was seen) has been saved: nothing of this visit's own is on the way.
    await new Promise((resolve) => setTimeout(resolve, SAVE_DELAY_MS + 50));
    // The learner went on, on another device, while this page stayed open with a lesson's sheet up.
    await click('#node-l4');
    expect(element.querySelector('#pod-overlay [role="dialog"]')).not.toBeNull();
    visit.otherDevice({
      ...DEMO_MAP_SAVE,
      progress: { ...initialProgress(MAP_LESSONS), status: statusesFor(MAP_LESSONS, 5), xp: 400 },
    });
    document.dispatchEvent(new Event('visibilitychange'));
    await stable();
    // Nothing changes under an open sheet.
    expect(xp()).toBe('340');
    expect(element.querySelector('#node-l4')?.getAttribute('aria-current')).toBe('step');

    await click('#pod-overlay .icon-btn[data-action="close"]');
    expect(xp()).toBe('400');
    expect(element.querySelector('#node-l4')?.getAttribute('aria-current')).toBeNull();
    expect(element.querySelector('#node-l6')?.getAttribute('aria-current')).toBe('step');
    expect(text(element, '.pod-toast')).toBe(accountCopy.hu.synced);
    // Taking the account's progress sends nothing back.
    expect(visit.saves.every((save) => (save['progress'] as { xp: number }).xp !== 400)).toBe(true);
  });

  it('switches the interface language in the settings, and only there', async () => {
    const { element, click } = await render({ world: 'ro0' });
    expect(element.querySelector('.lang-menu')).toBeNull();
    expect(element.querySelector('[data-action="lang"]')).toBeNull();
    await click('.a-bottom [data-v="profile"]');
    const button = () => element.querySelector('.setting-row #language-button');
    expect(button()?.getAttribute('aria-label')).toBe('A felület nyelve: Magyar');

    await click('#language-button');
    expect(all(element, '.lang-menu-option .lang-menu-name')).toEqual([
      'English',
      'Română',
      'Magyar',
    ]);
    await click('[data-locale="ro"]');
    expect(button()?.getAttribute('aria-label')).toBe('Limba interfeței: Română');
    expect(localStorage.getItem('pod.locale.v1')).toBe('ro');

    await click('#language-button');
    await click('[data-locale="en"]');
    expect(button()?.getAttribute('aria-label')).toBe('Interface language: English');
    expect(element.ownerDocument.documentElement.lang).toBe('en');
    await click('.a-bottom [data-v="learn"]');
    expect(text(element, '.a-main h1')).toBe('Your way to the camp');
    // The lessons' names lead to the content: they follow the interface (D-047).
    expect(text(element, '#node-l4 .cp-name')).toBe('Colors');
    expect(element.querySelector('#node-l4 .cp-name')?.hasAttribute('lang')).toBe(false);
    expect(text(element, '#worlds-open b')).toBe('Romanian from zero');
  });

  it('runs the Profile settings: calm switch and wardrobe', async () => {
    const { element, click } = await render({ world: 'ro0' });
    await click('.a-bottom [data-v="profile"]');
    expect(text(element, '.w-profile-char .a-msg')).toBe('Bence · Tinédzser · Nincs megadva');
    expect(all(element, '.stat-grid dd')).toEqual(['340', '4', '3/8']);
    const calm = () => element.querySelector('[data-action="calm"]');
    expect(calm()?.getAttribute('aria-checked')).toBe('false');
    await click('[data-action="calm"]');
    expect(calm()?.getAttribute('aria-checked')).toBe('true');
    expect(text(element, '.pod-toast')).toBe('Nyugodt mód: ON');
    expect(element.querySelector('.pod-toast')?.classList.contains('is-on')).toBe(true);

    await click('[data-action="outfit"][data-v="doctor"]');
    expect(
      element
        .querySelector('[data-action="outfit"][data-v="doctor"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      element.querySelector('[data-action="outfit"][data-v="none"]')?.getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it('shows the nine mini games on the Practice tab, and nothing else', async () => {
    const { element, click } = await render({ world: 'ro0' });
    await click('.a-bottom [data-v="practice"]');
    expect(element.querySelectorAll('[data-practice-card]')).toHaveLength(9);
    // The former placeholder (a review set that only showed a concept note) is gone, and so is the talk card.
    expect(element.querySelector('[data-action="concept"]')).toBeNull();
    expect(element.querySelector('.talk-card')).toBeNull();
    expect(element.querySelector('.a-main [data-action="talk"]')).toBeNull();
    expect(element.querySelector('.a-main .pg-hub ~ section')).toBeNull();
    // No game is open, so nothing of Practice lies over the map.
    expect(element.querySelector('.pg-layer')).toBeNull();
    expect(element.querySelector('.a-app')?.hasAttribute('inert')).toBe(false);
  });

  describe('the sound and animation settings', () => {
    afterEach(() => {
      removeFakeAudio(window);
    });
    const escape = async (element: HTMLElement, stable: () => Promise<HTMLElement>) => {
      element.ownerDocument.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await stable();
    };

    it('open from the gear, turn sound on inside the click, and close back to the gear', async () => {
      installFakeAudio(window);
      const { element, click, stable } = await render({
        world: 'ro0',
        time: 'day',
        wx: 'sunny',
        lab: '',
      });
      const focused = () => element.ownerDocument.activeElement;
      const gear = () => element.querySelector('#sound-btn');
      const gearState = () =>
        ['is-on', 'is-muted', 'is-off'].find((c) => gear()?.classList.contains(c));
      const labIcon = () => element.querySelector('#audio-lab-m svg')?.getAttribute('class');
      expect(gearState()).toBe('is-off');
      expect(labIcon()).toContain('gi-soundOff');
      await click('#sound-btn');
      expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('audio');
      expect(focused()?.id).toBe('audio-title');
      expect(text(element, '#pod-overlay .sheet-kicker')).toBe('Hang: ki');
      await click('#audio-on');
      await new Promise((resolve) => setTimeout(resolve, 0));
      await stable();
      expect(gearState()).toBe('is-on');
      expect(gear()?.getAttribute('aria-label')).toBe('Hang és animációk · hang bekapcsolva');
      expect(text(element, '#pod-overlay .sheet-kicker')).toBe('Hang: be');
      expect(text(element, '#pod-overlay .w-audio-now span')).toContain('Most szól:');
      expect(focused()?.id).toBe('audio-mute');
      expect(labIcon()).toContain('gi-sound ');
      await click('#audio-mute');
      expect(gearState()).toBe('is-muted');
      expect(focused()?.id).toBe('audio-mute');
      await escape(element, stable);
      expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
      expect(focused()?.id).toBe('sound-btn');
      // and from the Design Lab's sound row, back to it
      await click('#audio-lab-m');
      expect(focused()?.id).toBe('audio-title');
      await click('#audio-off');
      expect(gearState()).toBe('is-off');
      expect(focused()?.id).toBe('audio-on');
      await click('#pod-overlay .icon-btn');
      expect(focused()?.id).toBe('audio-lab-m');
    });

    it('change the animations, saved, and draw the page again when they close', async () => {
      const { element, click, stable } = await render({ world: 'ro0', time: 'day', wx: 'sunny' });
      await click('#sound-btn');
      await click('#mo-calm');
      expect(element.ownerDocument.activeElement?.id).toBe('mo-calm');
      expect(element.querySelector('#mo-calm')?.getAttribute('aria-pressed')).toBe('true');
      expect(text(element, '.w-motion-now')).toBe('Most: nyugodt mód, a térkép áll.');
      expect(text(element, '.pod-toast')).toBe('Animációk: Nyugodt');
      expect(localStorage.getItem('pod.book-dragon.motion')).toBe('calm');
      expect(element.ownerDocument.body.classList.contains('is-calm')).toBe(true);
      await escape(element, stable);
      expect(element.ownerDocument.activeElement?.id).toBe('sound-btn');
    });

    it("let a returning learner's first press on the gear's icon only resume the sound", async () => {
      installFakeAudio(window);
      localStorage.setItem('pod.design-lab.audio-optin.v1', '1');
      const { element, stable, click } = await render({ world: 'ro0' });
      const icon = element.querySelector('#sound-btn svg');
      icon?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await stable();
      expect(element.querySelector('#sound-btn')?.classList.contains('is-on')).toBe(true);
      expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
      await click('#sound-btn');
      expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('audio');
      expect(text(element, '#pod-overlay .sheet-kicker')).toBe('Hang: be');
    });
  });

  // Talk with Podi is kept for later: its card is an internal tool (?lab), not something learners see.
  it('opens Talk with Podi from its internal card, and Escape closes it back to the card', async () => {
    const { element, click, stable } = await render({ world: 'ro0', calm: '', lab: '' });
    await click('.a-bottom [data-v="practice"]');
    await click('[data-action="talk"]');
    await new Promise((resolve) => setTimeout(resolve, 50));
    await stable();
    expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('talk');
    expect(element.querySelector('.pod-talk')?.getAttribute('aria-label')).toBe(
      'Beszélgetés Podival',
    );
    expect(element.ownerDocument.activeElement?.id).toBe('t-title');
    element.ownerDocument.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await stable();
    expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
    expect(element.ownerDocument.activeElement?.getAttribute('data-action')).toBe('talk');
  });

  it('opens the roleplay hub from the dock, starts the scene, and closes', async () => {
    const { element, click, stable } = await render({ world: 'ro0', calm: '' });
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve, 80));
      await stable();
    };
    await click('.a-bottom [data-action="rphub"]');
    await settle();
    expect(element.querySelector('#pod-overlay')?.getAttribute('data-kind')).toBe('rp');
    expect(text(element, '#pod-overlay #rp-hub-title')).toBe('Beszélgetés Podival');
    expect(element.ownerDocument.activeElement?.id).toBe('rp-hub-title');
    element.querySelector<HTMLElement>('#pod-overlay [data-rp="start"]')?.click();
    await settle();
    expect(element.querySelector('#pod-overlay .rp-root')?.getAttribute('data-state')).toBe(
      'awaiting',
    );
    expect(element.querySelector('#pod-overlay .rp-scene svg.rp-svg')).not.toBeNull();
    // the hub's own close button
    element.querySelector<HTMLElement>('#pod-overlay [data-rp="back"]')?.click();
    await settle();
    element.querySelector<HTMLElement>('#pod-overlay [data-rp="exit"]')?.click();
    await settle();
    await click('#pod-overlay .rp-icbtn[data-action="close"]');
    await settle();
    expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
    expect(element.querySelector('.rp-root')).toBeNull();
  });

  it('opens the avatar studio from the greeting and the Profile tab, and closes it back to its button', async () => {
    const { element, click, stable } = await render({ world: 'ro0' });
    const focused = () => element.ownerDocument.activeElement;
    const helloAvatar = () => element.querySelector('.w-hello-av')?.innerHTML;
    const escape = async () => {
      element.ownerDocument.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await stable();
    };
    await click('#studio-open');
    expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(false);
    expect(focused()?.id).toBe('studio-title');

    // a choice draws the page and the studio again, with focus kept on it
    const before = helloAvatar();
    await click('#pod-overlay [data-action="av"][data-k="hair"][data-v="curly"]');
    expect(helloAvatar()).not.toBe(before);
    expect(focused()?.getAttribute('data-v')).toBe('curly');
    expect(
      element
        .querySelector('#pod-overlay [data-k="hair"][data-v="curly"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');

    // a cosmetic still to be found is refused: only a toast says where to find it
    await click('#pod-overlay [data-action="stab"][data-v="extras"]');
    expect(focused()?.getAttribute('data-v')).toBe('extras');
    await click('#pod-overlay [data-k="hat"][data-v="strawhat"]');
    expect(text(element, '.pod-toast')).toBe('Keresd a térképen');
    expect(
      element
        .querySelector('#pod-overlay [data-k="hat"][data-v="none"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');

    // the name typed shows on the page once it is drawn again
    const input = element.querySelector<HTMLInputElement>('#w-name');
    if (input) {
      input.value = '  Ana   Maria ';
      input.dispatchEvent(new Event('input'));
    }
    await stable();
    expect(element.querySelector('.w-studio-av svg')?.getAttribute('aria-label')).toBe('Ana Maria');
    expect(text(element, '.w-hello .a-kicker')).toContain('Bence');
    await escape();
    expect(element.querySelector('#pod-overlay')?.hasAttribute('hidden')).toBe(true);
    expect(focused()?.id).toBe('studio-open');
    expect(text(element, '.w-hello .a-kicker')).toContain('Ana Maria');

    await click('.a-bottom [data-v="profile"]');
    await click('#studio-open-2');
    expect(
      element
        .querySelector('#pod-overlay [data-action="stab"][data-v="extras"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');
    await click('#pod-overlay [data-action="stab"][data-v="about"]');
    await click('#pod-overlay [data-action="job"][data-v="doctor"]');
    await click('#pod-overlay .w-studio-done');
    expect(focused()?.id).toBe('studio-open-2');
    expect(text(element, '.w-profile-char .a-msg')).toBe('Ana Maria · Tinédzser · Egészségügy');
  });
});
