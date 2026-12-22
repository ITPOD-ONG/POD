import { TestBed } from '@angular/core/testing';
import type { AccountLocale } from '../../../../core/domain/locale';
import { MapTalkService } from '../../services/map-talk.service';
import type { OverlayState } from '../../services/map-store.service';
import { TalkOverlayComponent, type TalkAction } from './talk-overlay.component';

const talk = (draw: number): OverlayState => ({
  overlay: { type: 'talk' },
  enter: draw === 1,
  cheer: false,
  draw,
});
/** Lets the calm conversation's zero-length pauses run and the page draw. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

async function render(
  inputs: Partial<{ lang: AccountLocale; still: boolean; age: 'kid' | 'teen' | 'adult' }> = {},
) {
  TestBed.configureTestingModule({ providers: [MapTalkService] });
  const fixture = TestBed.createComponent(TalkOverlayComponent);
  const acts: TalkAction[] = [];
  fixture.componentInstance.act.subscribe((a) => acts.push(a));
  const ref = fixture.componentRef;
  ref.setInput('lang', inputs.lang ?? 'hu');
  ref.setInput('still', inputs.still ?? true);
  ref.setInput('age', inputs.age ?? 'teen');
  ref.setInput('podiStage', 3);
  ref.setInput('state', null);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const stable = async () => {
    await settle();
    await fixture.whenStable();
    await settle();
    await fixture.whenStable();
  };
  const press = async (sel: string) => {
    element.querySelector<HTMLElement>(sel)?.click();
    await stable();
  };
  const key = async (k: string) => {
    (element.ownerDocument.activeElement ?? element).dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
    );
    await stable();
  };
  const open = async (draw = 1) => {
    ref.setInput('state', talk(draw));
    await stable();
  };
  const close = async () => {
    ref.setInput('state', null);
    await stable();
  };
  const text = (sel: string) => element.querySelector(sel)?.textContent;
  return { element, acts, ref, stable, press, key, open, close, text };
}

describe('TalkOverlayComponent', () => {
  it('draws nothing until Talk opens, then the setup for the learner’s audience', async () => {
    const { element, open, text } = await render();
    expect(element.querySelector('.pod-talk')).toBeNull();
    await open();
    const frame = element.querySelector('.pod-talk');
    expect(frame?.getAttribute('aria-label')).toBe('Beszélgetés Podival');
    expect(frame?.classList.contains('is-enter')).toBe(true);
    const root = element.querySelector('#talk-root');
    expect([...(root?.classList ?? [])].sort()).toEqual([
      'is-calm',
      'pod-talk-root',
      't-screen-setup',
    ]);
    expect(root?.getAttribute('lang')).toBe('hu');
    expect(element.ownerDocument.activeElement?.id).toBe('t-title');
    expect(
      element.querySelector('[data-t="age"][data-v="teen"]')?.getAttribute('aria-pressed'),
    ).toBe('true');
    // a teen gets the Hungarian help; police and the restaurant are for teens and adults
    expect(element.querySelector('[data-t="hu"]')?.getAttribute('aria-checked')).toBe('true');
    expect(
      element.querySelector<HTMLButtonElement>('[data-t="scen"][data-v="police"]')?.disabled,
    ).toBe(false);
    expect(text('[data-t="start"]')).toBe('Kezdjük · A boltban');
  });

  it('keeps children to their situations and switches the help with the audience', async () => {
    const { element, open, press } = await render({ age: 'adult' });
    await open();
    expect(element.querySelector('[data-t="hu"]')?.getAttribute('aria-checked')).toBe('false');
    await press('[data-t="scen"][data-v="police"]');
    await press('[data-t="age"][data-v="kid"]');
    expect(
      element.querySelector<HTMLButtonElement>('[data-t="scen"][data-v="police"]')?.disabled,
    ).toBe(true);
    expect(
      element.querySelector('[data-t="scen"][data-v="shop"]')?.getAttribute('aria-pressed'),
    ).toBe('true');
    expect(element.querySelector('[data-t="hu"]')?.getAttribute('aria-checked')).toBe('true');
    expect(element.ownerDocument.activeElement?.getAttribute('data-v')).toBe('kid');
  });

  it('plays the shop: a miss, a typed answer without diacritics, the model answer, the end', async () => {
    const { element, open, press, key, text } = await render({ age: 'teen' });
    await open();
    await press('[data-t="start"]');
    expect(element.querySelector('#talk-root')?.getAttribute('class')).toContain('t-screen-chat');
    const msgs = () => [...element.querySelectorAll('.t-log > li')];
    expect(msgs()).toHaveLength(3);
    expect(msgs()[0]?.querySelector('p')?.textContent).toBe(
      'Bună! Bine ai venit la magazin. Azi eu sunt vânzătorul.',
    );
    expect(msgs()[2]?.querySelector('p')?.innerHTML).toBe('Ce <b>dorești</b>?');
    expect(element.ownerDocument.activeElement?.classList.contains('t-opt')).toBe(true);
    // a miss with key 2: crossed out, Podi explains, the other answers stay
    await key('2');
    const wrong = element.querySelector<HTMLButtonElement>('.t-opt[data-v="1"]');
    expect(wrong?.disabled).toBe(true);
    expect(wrong?.classList.contains('is-wrong')).toBe(true);
    expect(element.querySelector('.t-msg.t-me.is-wrong p')?.textContent).toBe('Dă-mi un măr.');
    expect(element.querySelector('.t-msg.k-retry p')?.textContent).toContain('Nu chiar.');
    await key('1');
    // two explanations with grammar cards, then the typed question
    const input = element.querySelector<HTMLInputElement>('#t-in');
    expect(input).not.toBeNull();
    expect(element.ownerDocument.activeElement?.id).toBe('t-in');
    expect(element.querySelectorAll('.t-card.t-gram')).toHaveLength(2);
    if (input) {
      input.value = 'as vrea o paine';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    await press('[data-t="send"]');
    expect(element.querySelector('.t-msg.k-note p')?.innerHTML).toBe(
      'Un mic detaliu: cu diacritice se scrie „<b>aș vrea</b>”, „<b>o pâine</b>”.',
    );
    expect(text('.t-sofar')).toContain('lei');
    await press('.t-opt[data-v="0"]');
    expect(element.querySelector('#talk-root')?.getAttribute('class')).toContain('t-screen-done');
    expect(element.ownerDocument.activeElement?.id).toBe('t-done-title');
    expect([...element.querySelectorAll('.t-stats dd')].map((d) => d.textContent)).toEqual([
      '+40',
      '2/3',
    ]);
  });

  it('gives the model answer after two misses, then Continue', async () => {
    const { element, open, press, key } = await render({ age: 'teen' });
    await open();
    await press('[data-t="start"]');
    await key('1');
    const type = async (v: string) => {
      const input = element.querySelector<HTMLInputElement>('#t-in');
      if (input) input.value = v;
      await key('Enter');
    };
    await type('vreau');
    expect(element.querySelector('.t-msg.k-retry:last-of-type p')?.textContent).toContain(
      '„Pâine” este feminin',
    );
    await type('pâine');
    expect(element.querySelector('.t-msg.k-model p')?.innerHTML).toBe(
      'Nu-i nimic! Uite cum se spune: <b>Aș vrea și o pâine, vă rog.</b>',
    );
    expect(element.ownerDocument.activeElement?.getAttribute('data-t')).toBe('next');
  });

  it('inserts a diacritic at the cursor, keeps the conversation between openings, follows the page’s language, and reports close', async () => {
    const { element, open, press, key, close, ref, stable, acts } = await render();
    await open();
    await press('[data-t="start"]');
    await key('1');
    await press('[data-t="hint"]');
    const input = element.querySelector<HTMLInputElement>('#t-in');
    if (input) {
      input.value = 'Aș vrea  pâine';
      input.setSelectionRange(8, 8);
    }
    await press('[data-t="dia"][data-c="ă"]');
    expect(element.querySelector<HTMLInputElement>('#t-in')?.value).toBe('Aș vrea ă pâine');
    await close();
    expect(element.querySelector('.pod-talk')).toBeNull();
    await open(5);
    expect(element.querySelector<HTMLInputElement>('#t-in')?.getAttribute('value')).toBe(
      'Aș vrea ă pâine',
    );
    ref.setInput('lang', 'ro');
    ref.setInput('state', talk(6));
    await stable();
    expect(element.querySelector('#talk-root')?.getAttribute('lang')).toBe('ro');
    await press('.t-head-end [data-action="close"]');
    expect(acts).toEqual([{ action: 'close' }]);
  });

  it('is in English with the English interface, its situations named in English too', async () => {
    const { element, open, text } = await render({ lang: 'en' });
    await open();
    expect(text('#t-title')).toBe('Talk with Podi');
    expect(element.querySelector('#talk-root')?.getAttribute('lang')).toBe('en');
    const shop = element.querySelector('[data-v="shop"] b');
    expect(shop?.textContent).toBe('At the shop');
    expect(shop?.getAttribute('lang')).toBe('en');
    expect(element.querySelector('[data-v="shop"] small')?.hasAttribute('lang')).toBe(false);
  });
});
