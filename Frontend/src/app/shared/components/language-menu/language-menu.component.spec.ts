import { TestBed } from '@angular/core/testing';
import type { AccountLocale } from '../../../core/domain/locale';
import { LanguageMenuComponent } from './language-menu.component';

async function render(locale: AccountLocale = 'en') {
  const fixture = TestBed.createComponent(LanguageMenuComponent);
  fixture.componentRef.setInput('locale', locale);
  fixture.componentRef.setInput('label', 'Language');
  const chosen: AccountLocale[] = [];
  fixture.componentInstance.choose.subscribe((code) => chosen.push(code));
  const element = fixture.nativeElement as HTMLElement;
  document.body.append(element);
  const stable = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  await stable();
  const button = () => element.querySelector<HTMLButtonElement>('#language-button');
  const options = () => [...element.querySelectorAll<HTMLButtonElement>('.lang-menu-option')];
  const key = async (target: HTMLElement | null, name: string) => {
    target?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    await stable();
  };
  return {
    element,
    chosen,
    stable,
    button,
    options,
    key,
    menu: () => element.querySelector('[role="menu"]'),
    async open() {
      button()?.click();
      await stable();
    },
    async set(code: AccountLocale) {
      fixture.componentRef.setInput('locale', code);
      await stable();
    },
  };
}

describe('LanguageMenuComponent', () => {
  it('shows the current language with its flag on a button, and no list until it is opened', async () => {
    const menu = await render('en');
    expect(menu.button()?.textContent.trim()).toBe('English');
    expect(menu.button()?.querySelector('svg.lang-menu-flag')).not.toBeNull();
    // The accessible name says what the button is for and contains the text that is shown.
    expect(menu.button()?.getAttribute('aria-label')).toBe('Language: English');
    expect(menu.button()?.getAttribute('aria-haspopup')).toBe('menu');
    expect(menu.button()?.getAttribute('aria-expanded')).toBe('false');
    expect(menu.menu()).toBeNull();
  });

  it('lists English, Romanian and Hungarian, each with its flag and its own name', async () => {
    const menu = await render('en');
    await menu.open();
    expect(menu.button()?.getAttribute('aria-expanded')).toBe('true');
    expect(menu.menu()?.getAttribute('aria-label')).toBe('Language');
    expect(menu.options().map((option) => option.textContent.trim())).toEqual([
      'English',
      'Română',
      'Magyar',
    ]);
    expect(menu.options().map((option) => option.lang)).toEqual(['en', 'ro', 'hu']);
    for (const option of menu.options()) {
      expect(option.getAttribute('role')).toBe('menuitemradio');
      expect(option.querySelector('svg.lang-menu-flag')).not.toBeNull();
    }
    // Three different flags.
    expect(
      new Set(menu.options().map((o) => o.querySelector('.lang-menu-flag')?.innerHTML)).size,
    ).toBe(3);
    expect(menu.options().map((option) => option.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    // Opened on the current language.
    expect(document.activeElement).toBe(menu.options()[0]);
  });

  it('chooses a language, closes and returns to the button', async () => {
    const menu = await render('en');
    await menu.open();
    menu.options()[2]?.click();
    await menu.stable();
    expect(menu.chosen).toEqual(['hu']);
    expect(menu.menu()).toBeNull();
    expect(document.activeElement).toBe(menu.button());

    await menu.set('hu');
    expect(menu.button()?.textContent.trim()).toBe('Magyar');
    expect(menu.button()?.getAttribute('aria-label')).toBe('Language: Magyar');
  });

  it('tells of the current language chosen again: that is a choice too', async () => {
    const menu = await render('ro');
    await menu.open();
    expect(document.activeElement).toBe(menu.options()[1]);
    menu.options()[1]?.click();
    await menu.stable();
    expect(menu.chosen).toEqual(['ro']);
    expect(menu.menu()).toBeNull();
  });

  it('works from the keyboard: arrows open and move, Home and End jump, Escape closes', async () => {
    const menu = await render('en');
    await menu.key(menu.button(), 'ArrowDown');
    expect(menu.menu()).not.toBeNull();
    expect(document.activeElement).toBe(menu.options()[0]);
    await menu.key(menu.options()[0] ?? null, 'ArrowDown');
    expect(document.activeElement).toBe(menu.options()[1]);
    await menu.key(menu.options()[1] ?? null, 'End');
    expect(document.activeElement).toBe(menu.options()[2]);
    // The arrows wrap around.
    await menu.key(menu.options()[2] ?? null, 'ArrowDown');
    expect(document.activeElement).toBe(menu.options()[0]);
    await menu.key(menu.options()[0] ?? null, 'ArrowUp');
    expect(document.activeElement).toBe(menu.options()[2]);
    await menu.key(menu.options()[2] ?? null, 'Home');
    expect(document.activeElement).toBe(menu.options()[0]);

    await menu.key(menu.options()[0] ?? null, 'Escape');
    expect(menu.menu()).toBeNull();
    expect(document.activeElement).toBe(menu.button());
    expect(menu.chosen).toEqual([]);
  });

  it('closes on Escape even while the focus is still outside the list', async () => {
    const menu = await render('en');
    await menu.open();
    (document.activeElement as HTMLElement | null)?.blur();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await menu.stable();
    expect(menu.menu()).toBeNull();
    expect(document.activeElement).toBe(menu.button());
  });

  it('closes on a press outside and on a second press of the button', async () => {
    const menu = await render('en');
    await menu.open();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await menu.stable();
    expect(menu.menu()).toBeNull();

    await menu.open();
    // A press inside the list does not count as outside.
    menu.options()[1]?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await menu.stable();
    expect(menu.menu()).not.toBeNull();
    await menu.open();
    expect(menu.menu()).toBeNull();
  });
});
