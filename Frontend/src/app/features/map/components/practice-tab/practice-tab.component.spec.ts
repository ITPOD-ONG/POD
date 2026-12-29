import { TestBed } from '@angular/core/testing';
import type { AccountLocale } from '../../../../core/domain/locale';
import { PRACTICE_GAME_IDS } from '../../../../core/domain/practice/types';
import { practiceCopy } from '../../practice/practice.i18n';
import { PracticeTabComponent } from './practice-tab.component';

async function render(lang: AccountLocale = 'hu') {
  const fixture = TestBed.createComponent(PracticeTabComponent);
  fixture.componentRef.setInput('lang', lang);
  fixture.componentRef.setInput('podiStage', 0);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const opened: string[] = [];
  let talks = 0;
  fixture.componentInstance.openGame.subscribe((game) => opened.push(game));
  fixture.componentInstance.talk.subscribe(() => talks++);
  return { fixture, element, opened, talks: () => talks };
}

describe('PracticeTabComponent', () => {
  it('offers the nine games at once, each named and with what it trains', async () => {
    const { element } = await render();
    const cards = [...element.querySelectorAll<HTMLButtonElement>('[data-practice-card]')];
    expect(cards.map((card) => card.getAttribute('data-practice-card'))).toEqual([
      ...PRACTICE_GAME_IDS,
    ]);
    for (const card of cards) {
      const game = card.getAttribute('data-practice-card') as (typeof PRACTICE_GAME_IDS)[number];
      expect(card.disabled).toBe(false);
      expect(card.type).toBe('button');
      expect(card.querySelector('.pg-card-name')?.textContent).toBe(
        practiceCopy.hu.games[game].name,
      );
      expect(card.querySelector('.pg-card-skill')?.textContent).toBe(
        practiceCopy.hu.games[game].skill,
      );
      // The picture is decoration: the card is named by its text.
      expect(card.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    }
    expect(element.querySelector('h1')?.textContent).toBe('Gyakorlás');
  });

  it('says that the practice material is a draft', async () => {
    const { element } = await render();
    expect(element.querySelector('.pg-note')?.textContent).toBe(practiceCopy.hu.draft);
  });

  it('asks for the game whose card is pressed', async () => {
    const { element, opened } = await render();
    element.querySelector<HTMLElement>('[data-practice-card="silabe"]')?.click();
    element.querySelector<HTMLElement>('[data-practice-card="pisica"]')?.click();
    expect(opened).toEqual(['silabe', 'pisica']);
  });

  it('follows the interface language', async () => {
    const { element } = await render('ro');
    expect(element.querySelector('h1')?.textContent).toBe('Exersare');
    expect(element.querySelector('[data-practice-card="radio"] .pg-card-name')?.textContent).toBe(
      'Radio Podi',
    );
  });

  it('holds the nine games and the scenes’ card: learners get no talk card', async () => {
    const { element } = await render();
    expect(element.querySelectorAll('section')).toHaveLength(2);
    expect(element.querySelectorAll('[data-practice-card]')).toHaveLength(9);
    expect(element.querySelector('.talk-card:not(.pg-scenes)')).toBeNull();
    expect(element.querySelector('[data-action="talk"]')).toBeNull();
  });

  it('opens the roleplay scenes from their card, below the games (D-065)', async () => {
    const { fixture, element } = await render();
    let asked = 0;
    fixture.componentInstance.roleplay.subscribe(() => asked++);
    const card = element.querySelectorAll('section')[1];
    expect(card?.className).toBe('panel talk-card pg-scenes');
    expect(card?.querySelector('.panel-h2')?.textContent).toBe('Beszélgetés Podival');
    const button = card?.querySelector<HTMLButtonElement>('[data-action="rphub"]');
    expect(button?.textContent).toBe(practiceCopy.hu.scenes);
    expect(button?.getAttribute('aria-haspopup')).toBe('dialog');
    button?.click();
    expect(asked).toBe(1);
  });

  it('keeps the talk card as an internal tool, below the games, as it was', async () => {
    const { fixture, element, talks } = await render();
    fixture.componentRef.setInput('talkCard', true);
    await fixture.whenStable();
    const sections = [...element.querySelectorAll('section')];
    expect(sections).toHaveLength(3);
    expect(sections[2]?.className).toBe('panel talk-card');
    expect(sections[2]?.querySelector('.panel-h2')?.textContent).toBe('Beszélgess Podival');
    element.querySelector<HTMLElement>('[data-action="talk"]')?.click();
    expect(talks()).toBe(1);
    // The former placeholders are gone: no concept note, no "soon" panel.
    expect(element.querySelector('[data-action="concept"]')).toBeNull();
    expect(element.querySelector('.panel-muted')).toBeNull();
  });
});
