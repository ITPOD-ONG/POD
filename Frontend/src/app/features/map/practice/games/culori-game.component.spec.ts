import { TestBed } from '@angular/core/testing';
import { actCulori, startCulori } from '../../../../core/domain/practice/games/culori';
import { ROUNDS, TEST_LEXICON } from '../../../../core/domain/practice/testing/fixtures';
import {
  COLOUR_THINGS,
  seededRandom,
  type ColourThing,
  type CuloriRound,
  type PracticeLexicon,
} from '../../../../core/domain/practice/types';
import { practiceCopy } from '../practice.i18n';
import { CuloriGameComponent } from './culori-game.component';
import { COLOUR_THING_ART } from './culori-things';

const LANGS = { target: 'ro', familiar: 'hu' } as const;
const NOUNS: Readonly<Record<ColourThing, readonly [string, string]>> = {
  masina: ['Mașina', 'Az autó'],
  mingea: ['Mingea', 'A labda'],
  rochia: ['Rochia', 'A ruha'],
  geanta: ['Geanta', 'A táska'],
  caietul: ['Caietul', 'A füzet'],
  tricoul: ['Tricoul', 'A póló'],
  creionul: ['Creionul', 'A ceruza'],
  pantoful: ['Pantoful', 'A cipő'],
};
const LEXICON: PracticeLexicon = {
  ...TEST_LEXICON,
  colourObjects: COLOUR_THINGS.map((id) => ({
    id,
    ro: NOUNS[id][0],
    hu: NOUNS[id][1],
    feminine: id.endsWith('a'),
  })),
};
const about = (thing: ColourThing, id = `t_${thing}`): CuloriRound => ({
  ...ROUNDS.culori,
  id,
  thing,
  text: {
    ro: { ...ROUNDS.culori.text.ro, sentence: `${NOUNS[thing][0]} este ___.` },
    hu: { ...ROUNDS.culori.text.hu, sentence: `${NOUNS[thing][1]} ___.` },
  },
});
const CONTEXT = { langs: LANGS, lexicon: LEXICON, random: seededRandom(5) };

function show(round: CuloriRound) {
  const fixture = TestBed.createComponent(CuloriGameComponent);
  let state = startCulori(round, CONTEXT);
  const set = (next: CuloriRound, fresh = false) => {
    if (fresh) state = startCulori(next, CONTEXT);
    fixture.componentRef.setInput('round', next);
    fixture.componentRef.setInput('state', state);
    fixture.componentRef.setInput('langs', LANGS);
    fixture.componentRef.setInput('lexicon', LEXICON);
    fixture.componentRef.setInput('copy', practiceCopy.hu);
    fixture.detectChanges();
  };
  set(round);
  const element = fixture.nativeElement as HTMLElement;
  const act = (current: CuloriRound, ...paints: readonly ('yellow' | 'red' | 'blue')[]) => {
    for (const paint of paints)
      state = actCulori(current, state, { type: 'pour', paint }, CONTEXT).state;
    set(current);
  };
  const easel = () => ({
    thing: element.querySelector('.thing')?.getAttribute('data-practice-thing'),
    shape: element.querySelector('clipPath path')?.getAttribute('d'),
    outline: element.querySelector('.thing > path:last-of-type')?.getAttribute('d'),
    fills: [...element.querySelectorAll('.thing rect')].map((rect) => rect.getAttribute('fill')),
    sentence: element.querySelector('[data-practice-sentence]')?.textContent.trim() ?? null,
  });
  return { element, set, act, easel, stage: () => state.stage };
}

// A confirmed defect: the easel showed a hot-air balloon whatever the sentence was about ("Rochia este ___.").
describe('CuloriGameComponent', () => {
  it.each(COLOUR_THINGS)('draws %s, the object its sentence names, in both steps', (thing) => {
    const round = about(thing);
    const { act, easel, stage } = show(round);
    const art = COLOUR_THING_ART[thing];
    expect(easel()).toMatchObject({ thing, shape: art.body, outline: art.body });
    // bare before any paint
    expect(new Set(easel().fills)).toEqual(new Set(['#FFF8EA']));

    act(round, 'yellow', 'red');
    expect(stage()).toBe('word');
    // the same object, now in the colour that was mixed, beside the sentence about it
    expect(easel()).toMatchObject({ thing, shape: art.body, fills: ['#FF8421', '#FF8421'] });
  });

  it('has a different drawing for every object', () => {
    expect(new Set(COLOUR_THINGS.map((thing) => COLOUR_THING_ART[thing].body)).size).toBe(
      COLOUR_THINGS.length,
    );
  });

  it('takes the paints one side at a time, and starts the next round bare with its own object', () => {
    const dress = about('rochia');
    const { act, set, easel } = show(dress);
    act(dress, 'yellow');
    expect(easel().fills).toEqual(['#FFCA28', '#FFF8EA']);
    act(dress, 'red');
    expect(easel().fills).toEqual(['#FF8421', '#FF8421']);

    // the next round of the set reuses this component: nothing of the dress may stay
    const pencil = about('creionul', 't_next');
    set(pencil, true);
    expect(easel()).toMatchObject({
      thing: 'creionul',
      shape: COLOUR_THING_ART.creionul.body,
      fills: ['#FFF8EA', '#FFF8EA'],
    });
  });
});
