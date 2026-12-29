import { TestBed } from '@angular/core/testing';
import type { AccountLocale } from '../../../../core/domain/locale';
import { PodiTabComponent } from './podi-tab.component';
import { podiTabCopy } from './podi-tab.i18n';

const draw = async (lang: AccountLocale, still = false): Promise<HTMLElement> => {
  const fixture = TestBed.createComponent(PodiTabComponent);
  fixture.componentRef.setInput('lang', lang);
  fixture.componentRef.setInput('podiStage', 3);
  fixture.componentRef.setInput('still', still);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
};

describe('PodiTabComponent', () => {
  it.each<[AccountLocale, string, string, string, string]>([
    ['en', 'Coming soon', 'The egg by the bridge', 'Start the story', 'Podi’s stories'],
    ['hu', 'Hamarosan', 'A tojás a hídnál', 'Kezdd el a történetet', 'Podi történetei'],
    ['ro', 'În curând', 'Oul de lângă pod', 'Începe povestea', 'Poveștile lui Podi'],
  ])(
    'previews Podi’s story in the interface language (%s)',
    async (lang, soon, title, start, stories) => {
      const element = await draw(lang);

      expect(element.querySelector('.badge')?.textContent).toBe(soon);
      expect(element.querySelector('h1')?.textContent).toBe(title);
      expect(
        [...element.querySelectorAll('.w-story-actions button')].map((b) => b.textContent),
      ).toEqual([start, stories]);
    },
  );

  it('draws both buttons as unavailable and says why', async () => {
    const element = await draw('en');
    const buttons = [...element.querySelectorAll('.w-story-actions button')];

    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button.getAttribute('aria-disabled')).toBe('true');
      expect(button.getAttribute('aria-describedby')).toBe('story-note');
      expect(button.querySelector('svg.gi-lock')).not.toBeNull();
    }
    expect(element.querySelector('#story-note')?.textContent).toBe(podiTabCopy.en.note);
  });

  it('shows Podi at its stage, standing still when motion is reduced', async () => {
    const moving = await draw('en');
    const still = await draw('en', true);

    expect(moving.querySelector('.w-story-podi svg.ds-3.d-anim-idle')).not.toBeNull();
    expect(still.querySelector('.w-story-podi svg.ds-3.d-anim-still')).not.toBeNull();
  });

  it('says the same things in the three languages', () => {
    const keys = Object.keys(podiTabCopy.en).sort();
    for (const lang of ['hu', 'ro'] as const) {
      expect(Object.keys(podiTabCopy[lang]).sort()).toEqual(keys);
      for (const key of keys as (keyof typeof podiTabCopy.en)[]) {
        expect(podiTabCopy[lang][key].trim()).not.toBe('');
        expect(podiTabCopy[lang][key]).not.toBe(podiTabCopy.en[key]);
      }
    }
  });
});
