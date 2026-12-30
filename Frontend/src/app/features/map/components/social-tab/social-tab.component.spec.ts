import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { AccountLocale } from '../../../../core/domain/locale';
import { DEFAULT as DEFAULT_AVATAR } from '../../art/avatar';
import { SocialTabComponent } from './social-tab.component';
import { RANKING_EXAMPLE, SOCIAL_SECTIONS, socialCopy } from './social.i18n';

@Component({
  imports: [SocialTabComponent],
  template: `<pod-social-tab [lang]="lang()" [avatar]="avatar" name="Ana" [podiStage]="3"
    ><section id="the-profile">profile</section></pod-social-tab
  >`,
})
class HostComponent {
  readonly lang = signal<AccountLocale>('en');
  readonly avatar = DEFAULT_AVATAR;
}

describe('SocialTabComponent', () => {
  async function render(lang: AccountLocale = 'en') {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.lang.set(lang);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const open = async (section: string) => {
      element.querySelector<HTMLElement>(`#social-${section}`)?.click();
      await fixture.whenStable();
    };
    return { element, open, fixture };
  }
  const texts = (root: HTMLElement, selector: string) =>
    [...root.querySelectorAll(selector)].map((node) => node.textContent.trim());

  it('has a bar of five sections, each a button named after its section, and opens on Profile', async () => {
    const { element } = await render();
    const bar = element.querySelector('nav.w-social-bar');
    expect(bar?.getAttribute('aria-label')).toBe('Sections of Social');
    const items = [...element.querySelectorAll<HTMLElement>('.w-social-item')];
    expect(items.map((item) => item.getAttribute('data-v'))).toEqual([...SOCIAL_SECTIONS]);
    // Its name stands under its icon (D-074): the words on the screen are the button's name, with no hidden one.
    expect(items.map((item) => item.querySelector('.w-social-name')?.textContent)).toEqual([
      'Profile',
      'Chat',
      'Ranking',
      'Teams',
      'Class',
    ]);
    expect(items.map((item) => item.getAttribute('aria-label'))).toEqual(Array(5).fill(null));
    expect(items.map((item) => item.getAttribute('aria-current'))).toEqual([
      'true',
      null,
      null,
      null,
      null,
    ]);
    // The picture is decoration beside the name; the learner's own face stands on the first.
    for (const item of items) {
      expect(item.querySelector('.w-social-art')?.getAttribute('aria-hidden')).toBe('true');
      expect(item.querySelector('svg')).not.toBeNull();
    }
    expect(items[0]?.querySelector('.w-social-face svg.avatar')).not.toBeNull();
    // Profile is what the page passes in, unchanged.
    expect(element.querySelector('#the-profile')?.textContent).toBe('profile');
    expect(element.querySelector('.w-soc')).toBeNull();
  });

  it.each(['chat', 'ranking', 'teams', 'class'] as const)(
    'shows %s as a preview that says so, with every button unavailable',
    async (section) => {
      const { element, open } = await render();
      await open(section);
      expect(element.querySelector('#the-profile')).toBeNull();
      expect(element.querySelector(`#social-${section}`)?.getAttribute('aria-current')).toBe(
        'true',
      );
      expect(element.querySelector('#social-profile')?.getAttribute('aria-current')).toBeNull();
      const panel = element.querySelector('section.w-soc');
      expect(panel?.getAttribute('aria-labelledby')).toBe('soc-title');
      expect(panel?.querySelector('h1#soc-title')?.textContent).not.toBe('');
      expect(panel?.querySelector('.w-soc-soon')?.textContent).toBe('Coming soon');
      expect(panel?.querySelector('.panel-kicker')?.textContent).toBe(
        socialCopy.en.section[section],
      );
      expect(panel?.querySelector('#soc-note')?.textContent).toBe(
        'This is a preview. Nothing here works yet.',
      );
      // Every control of the preview is unavailable and says why; only the leaderboard's period can be changed.
      const controls = [...(panel?.querySelectorAll('button') ?? [])].filter(
        (button) => button.getAttribute('data-action') !== 'rank-period',
      );
      for (const control of controls) {
        expect(control.getAttribute('aria-disabled')).toBe('true');
        expect(control.getAttribute('aria-describedby')).toBe('soc-note');
      }
      expect(controls.length).toBeGreaterThan(section === 'ranking' ? -1 : 0);
    },
  );

  it('returns to Profile from another section', async () => {
    const { element, open } = await render();
    await open('teams');
    await open('profile');
    expect(element.querySelector('#the-profile')).not.toBeNull();
    expect(element.querySelector('.w-soc')).toBeNull();
  });

  it('previews the chat with an example conversation and an entry row that cannot be used', async () => {
    const { element, open } = await render('hu');
    await open('chat');
    expect(element.querySelector('.w-soc-example')?.textContent.trim()).toBe('Példaadatok');
    expect(texts(element, '.w-chat-line p')).toEqual([
      'Podi: Szia! Miről beszélgessünk ma?',
      'Te: Hogy mondom románul, hogy „köszönöm”?',
      'Podi: „Mulțumesc!” Próbáld ki hangosan is.',
    ]);
    // The Romanian phrase is marked as Romanian: a screen reader says it in that language.
    expect(element.querySelector('.w-chat-line [lang="ro"]')?.textContent).toBe('„Mulțumesc!”');
    expect(element.querySelector('.w-chat-field')?.getAttribute('aria-hidden')).toBe('true');
    expect(
      [...element.querySelectorAll('.w-chat-btn')].map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Beszélj', 'Küldés']);
  });

  it('previews the leaderboard with labelled example data: ten nicknames, then the learner’s own place', async () => {
    const { element, open } = await render('ro');
    await open('ranking');
    expect(element.querySelector('.w-soc-example')?.textContent.trim()).toBe('Date de exemplu');
    const rows = [...element.querySelectorAll('ol.w-rank > li')];
    expect(rows).toHaveLength(10);
    expect(rows.map((row) => row.querySelector('.w-rank-place')?.textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
    ]);
    expect(rows.map((row) => row.querySelector('.w-rank-name')?.textContent)).toEqual(
      socialCopy.ro.rankNames,
    );
    expect(rows[0]?.querySelector('.w-rank-xp')?.textContent).toBe('640 XP');
    expect(rows.filter((row) => row.classList.contains('is-top'))).toHaveLength(3);
    const own = element.querySelector('.w-rank-row.is-own');
    expect(own?.querySelector('.w-rank-place')?.textContent).toBe('14');
    expect(own?.querySelector('.w-rank-name')?.textContent).toBe('Ana (Tu)');
    expect(own?.querySelector('.w-rank-xp')?.textContent).toBe('210 XP');
  });

  it('changes the leaderboard between this week and all time', async () => {
    const { element, open, fixture } = await render();
    await open('ranking');
    const group = element.querySelector('.w-soc-seg');
    expect(group?.getAttribute('role')).toBe('group');
    expect(group?.getAttribute('aria-label')).toBe('Period');
    expect(texts(element, '.w-soc-seg button')).toEqual(['This week', 'All time']);
    expect(element.querySelector('#rank-week')?.getAttribute('aria-pressed')).toBe('true');
    element.querySelector<HTMLElement>('#rank-total')?.click();
    await fixture.whenStable();
    expect(element.querySelector('#rank-week')?.getAttribute('aria-pressed')).toBe('false');
    expect(element.querySelector('#rank-total')?.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('ol.w-rank > li .w-rank-xp')?.textContent).toBe('9820 XP');
    expect(element.querySelector('.is-own .w-rank-place')?.textContent).toBe('37');
  });

  it('keeps the example in order: every place has fewer XP than the one before, the learner’s own the fewest', () => {
    for (const { top, place, xp } of Object.values(RANKING_EXAMPLE)) {
      expect(top).toHaveLength(10);
      expect([...top].sort((a, b) => b - a)).toEqual(top);
      expect(new Set(top).size).toBe(10);
      expect(place).toBeGreaterThan(10);
      expect(xp).toBeLessThan(top[9] ?? 0);
    }
  });

  it('previews a team of five: the learner and four free places', async () => {
    const { element, open } = await render();
    await open('teams');
    expect(texts(element, '.w-team-slot .w-team-name')).toEqual([
      'Ana',
      'Free place',
      'Free place',
      'Free place',
      'Free place',
    ]);
    expect(element.querySelector('.w-team-slot.is-you svg.avatar')).not.toBeNull();
    expect(element.querySelector('.w-team-cups')?.textContent.trim()).toBe('0 cups');
    expect(texts(element, '.w-soc-card h2')).toEqual(['Team chat', 'Competitions']);
    expect(texts(element, '.w-soc-actions .btn')).toEqual(['Create a team', 'Join with a code']);
  });

  it('previews the classroom: a code to join with, homework and progress', async () => {
    const { element, open } = await render('ro');
    await open('class');
    expect(element.querySelector('h1')?.textContent).toBe('Clasa ta, cu profesorul tău');
    expect(element.querySelector('.w-class-join h2')?.textContent).toBe('Codul clasei');
    expect(element.querySelectorAll('.w-class-code i')).toHaveLength(6);
    expect(texts(element, '.w-soc-actions .btn')).toEqual(['Intră în clasă']);
    expect(texts(element, '.w-soc-card h2')).toEqual(['Teme', 'Progres']);
  });

  it.each<AccountLocale>(['en', 'hu', 'ro'])('has every text in %s', (lang) => {
    const copy = socialCopy[lang];
    const strings = (value: unknown): string[] =>
      typeof value === 'string'
        ? [value]
        : Object.values(value as Record<string, unknown>).flatMap(strings);
    expect(Object.keys(copy)).toEqual(Object.keys(socialCopy.en));
    expect(strings(copy).every((text) => text.trim().length > 0)).toBe(true);
    expect(copy.rankNames).toHaveLength(10);
    expect(new Set(copy.rankNames).size).toBe(10);
  });
});
