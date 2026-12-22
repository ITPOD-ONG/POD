import { ROUNDS, TEST_LEXICON, testContext } from '../testing/fixtures';
import { CAT_PLACES } from '../types';
import { actCulori, mixOf, startCulori } from './culori';
import { actFire, startFire } from './fire';
import { actMesaj, startMesaj } from './mesaj';
import { actPiata, PIATA_CAPACITY, shoppingText, startPiata } from './piata';
import { actPisica, startPisica } from './pisica';
import { actRadio, startRadio } from './radio';
import { actScris, firstLetter, scrisPair, startScris } from './scris';
import { actSilabe, startSilabe } from './silabe';
import { actTraseu, neighbour, routeCells, startTraseu } from './traseu';

const context = testContext();

describe('pisica', () => {
  const round = ROUNDS.pisica;

  it('shows the four scenes in a shuffled order for every step, with the same ids', () => {
    const state = startPisica(round, testContext(3));
    expect(state.orders).toHaveLength(round.places.length);
    for (const order of state.orders) expect([...order].sort()).toEqual([...CAT_PLACES].sort());
  });

  it('judges the place by its id, whatever the display order', () => {
    for (const seed of [1, 2, 3, 4]) {
      const state = startPisica(round, testContext(seed));
      expect(actPisica(round, state, { type: 'pick', place: 'under' }).event).toBe('progress');
    }
  });

  it('keeps its place after a wrong pick and is solved once, after the last place', () => {
    let state = startPisica(round, context);
    const wrong = actPisica(round, state, { type: 'pick', place: 'on' });
    expect(wrong).toMatchObject({ event: 'mistake', state: { at: 0, wrong: 'on' } });
    state = actPisica(round, wrong.state, { type: 'pick', place: 'under' }).state;
    state = actPisica(round, state, { type: 'pick', place: 'left' }).state;
    const last = actPisica(round, state, { type: 'pick', place: 'on' });
    expect(last).toMatchObject({ event: 'solved', state: { done: true } });
    expect(actPisica(round, last.state, { type: 'pick', place: 'on' }).event).toBe('none');
  });
});

describe('fire', () => {
  const round = ROUNDS.fire;
  const pick = (side: 'target' | 'familiar', id: string) => ({ type: 'pick', side, id }) as const;
  const match = (state: ReturnType<typeof startFire>, target: string, familiar: string) =>
    actFire(round, actFire(round, state, pick('target', target)).state, pick('familiar', familiar));

  it('shuffles the two columns separately and keeps the pair ids', () => {
    const starts = [1, 2, 3, 4, 5, 6].map((seed) => startFire(round, testContext(seed)));
    expect(starts.some((state) => state.target.join() !== state.familiar.join())).toBe(true);
    for (const state of starts) expect([...state.familiar].sort()).toEqual(['p1', 'p2', 'p3']);
  });

  it('matches a pair from either column first', () => {
    const start = startFire(round, context);
    const other = actFire(
      round,
      actFire(round, start, pick('familiar', 'p1')).state,
      pick('target', 'p1'),
    );
    expect(match(start, 'p1', 'p1')).toMatchObject({
      event: 'progress',
      state: { solved: ['p1'] },
    });
    expect(other).toMatchObject({ event: 'progress', state: { solved: ['p1'] } });
  });

  it('keeps solved pairs after a wrong attempt and never counts a pair twice', () => {
    const one = match(startFire(round, context), 'p1', 'p1').state;
    const wrong = match(one, 'p2', 'p3');
    expect(wrong).toMatchObject({
      event: 'mistake',
      state: { solved: ['p1'], missed: { target: 'p2', familiar: 'p3' } },
    });
    expect(actFire(round, wrong.state, pick('target', 'p1')).event).toBe('none');
    expect(actFire(round, wrong.state, pick('target', 'nope')).event).toBe('none');
    const last = match(match(wrong.state, 'p2', 'p2').state, 'p3', 'p3');
    expect(last).toMatchObject({
      event: 'solved',
      state: { solved: ['p1', 'p2', 'p3'], done: true },
    });
  });

  it('lets the learner take back a pick', () => {
    const once = actFire(round, startFire(round, context), pick('target', 'p2'));
    expect(actFire(round, once.state, pick('target', 'p2')).state.picked.target).toBeNull();
  });
});

describe('traseu', () => {
  const round = ROUNDS.traseu;
  const move = (direction: 'up' | 'down' | 'left' | 'right') =>
    ({ type: 'move', direction }) as const;

  it('knows the edges of the map', () => {
    expect(neighbour(0, 'up')).toBeNull();
    expect(neighbour(0, 'left')).toBeNull();
    expect(neighbour(3, 'right')).toBeNull();
    expect(neighbour(4, 'left')).toBeNull();
    expect(neighbour(15, 'down')).toBeNull();
    expect(neighbour(5, 'down')).toBe(9);
  });

  it('walks only the dictated step and says why another press is refused', () => {
    const start = startTraseu(round);
    expect(actTraseu(round, start, move('up'))).toMatchObject({
      event: 'mistake',
      reason: 'tree',
      state: { at: 5 },
    });
    expect(actTraseu(round, start, move('left'))).toMatchObject({
      event: 'mistake',
      reason: 'order',
    });
    const corner = { ...round, start: 0, steps: ['right'], trees: [] } as const;
    expect(actTraseu(corner, startTraseu(corner), move('up'))).toMatchObject({
      event: 'mistake',
      reason: 'edge',
    });
  });

  it('keeps the walked part of the route after a wrong press and ends on the last step', () => {
    let state = actTraseu(round, startTraseu(round), move('right')).state;
    const wrong = actTraseu(round, state, move('right'));
    expect(wrong.state).toMatchObject({ at: 6, taken: 1, trail: [5, 6] });
    state = actTraseu(round, wrong.state, move('down')).state;
    expect(actTraseu(round, state, move('down'))).toMatchObject({
      event: 'solved',
      state: { at: 14, done: true },
    });
  });

  it('tells a route that can be walked from one that cannot', () => {
    expect(routeCells(round)).toEqual([5, 6, 10, 14]);
    expect(routeCells({ start: 5, steps: ['right', 'down'], trees: [10] })).toBeNull();
    expect(routeCells({ start: 3, steps: ['right'], trees: [] })).toBeNull();
  });
});

describe('piata', () => {
  const round = ROUNDS.piata;
  type Item = 'apple' | 'carrot' | 'pear';
  const add = (product: Item) => ({ type: 'add', product }) as const;
  const basket = (...products: Item[]) =>
    products.reduce(
      (state, product) => actPiata(round, state, add(product)).state,
      startPiata(round, context),
    );

  it('accepts the exact quantities in any order', () => {
    expect(actPiata(round, basket('carrot', 'apple', 'apple'), { type: 'check' }).event).toBe(
      'solved',
    );
  });

  it('refuses a missing item, an extra item and an empty basket, and keeps the basket', () => {
    expect(actPiata(round, basket('apple', 'carrot'), { type: 'check' })).toMatchObject({
      event: 'mistake',
      state: { basket: ['apple', 'carrot'] },
    });
    const extra = basket('apple', 'apple', 'carrot', 'pear');
    expect(actPiata(round, extra, { type: 'check' }).event).toBe('mistake');
    expect(actPiata(round, startPiata(round, context), { type: 'check' })).toMatchObject({
      event: 'none',
      reason: 'empty',
    });
  });

  it('takes items out and has room for more than the list asks', () => {
    const removed = actPiata(round, basket('apple', 'pear', 'apple', 'carrot'), {
      type: 'remove',
      index: 1,
    });
    expect(removed.state.basket).toEqual(['apple', 'apple', 'carrot']);
    expect(actPiata(round, removed.state, { type: 'remove', index: 9 }).state.basket).toHaveLength(
      3,
    );
    const full = basket(...Array.from({ length: PIATA_CAPACITY }, (): Item => 'pear'));
    expect(actPiata(round, full, add('pear'))).toMatchObject({ event: 'none', reason: 'full' });
  });

  it('writes the list with the supplied numerals and plural forms', () => {
    expect(shoppingText(['apple', 'apple', 'carrot'], 'ro', TEST_LEXICON)).toBe(
      'Două mere și un morcov.',
    );
    expect(
      shoppingText(['carrot', 'carrot', 'tomato', 'tomato', 'tomato'], 'ro', TEST_LEXICON),
    ).toBe('Doi morcovi și trei roșii.');
    expect(shoppingText(['apple', 'apple', 'carrot'], 'hu', TEST_LEXICON)).toBe(
      'Két alma és egy sárgarépa.',
    );
  });
});

describe('silabe', () => {
  const round = ROUNDS.silabe;
  const play = (texts: readonly string[]) => {
    let state = startSilabe(round, context);
    for (const text of texts) {
      const tile = state.tiles.find((item) => item.text === text && !state.rail.includes(item.id));
      state = actSilabe(round, state, { type: 'place', tile: tile?.id ?? '' }, context).state;
    }
    return state;
  };

  it('gives every tile its own id, also two tiles with the same syllable', () => {
    const state = startSilabe(round, context);
    expect(state.tiles.map((tile) => tile.text).sort()).toEqual(['ba', 'na', 'na', 'nă']);
    expect(new Set(state.tiles.map((tile) => tile.id)).size).toBe(4);
    expect(state.rail).toEqual([null, null, null]);
  });

  it('uses a tile once, takes wagons out, swaps them and checks the order', () => {
    let state = play(['na', 'ba', 'nă']);
    const used = state.rail[0] ?? '';
    expect(actSilabe(round, state, { type: 'place', tile: used }, context).state.rail).toEqual(
      state.rail,
    );
    expect(actSilabe(round, state, { type: 'check' }, context).event).toBe('mistake');
    state = actSilabe(round, state, { type: 'swap', from: 0, to: 1 }, context).state;
    expect(actSilabe(round, state, { type: 'check' }, context)).toMatchObject({
      event: 'solved',
      state: { done: true },
    });
    const emptied = actSilabe(round, play(['ba']), { type: 'remove', wagon: 0 }, context).state;
    expect(emptied.rail).toEqual([null, null, null]);
  });

  it('does not judge an unfinished train', () => {
    expect(actSilabe(round, play(['ba', 'na']), { type: 'check' }, context)).toMatchObject({
      event: 'none',
      reason: 'incomplete',
    });
  });
});

describe('culori', () => {
  const round = ROUNDS.culori;
  const pour = (paint: 'yellow' | 'blue' | 'red') => ({ type: 'pour', paint }) as const;
  const mixed = () => {
    const first = actCulori(round, startCulori(round, context), pour('red'), context).state;
    return actCulori(round, first, pour('yellow'), context);
  };

  it('treats a mix as an unordered pair', () => {
    expect(mixOf('yellow', 'red', TEST_LEXICON.mixes)).toBe('orange');
    expect(mixOf('red', 'yellow', TEST_LEXICON.mixes)).toBe('orange');
    expect(mixOf('red', 'red', TEST_LEXICON.mixes)).toBeNull();
  });

  it('refuses the same pot twice and a word before the colour is mixed', () => {
    const first = actCulori(round, startCulori(round, context), pour('red'), context).state;
    expect(actCulori(round, first, pour('red'), context)).toMatchObject({
      event: 'none',
      reason: 'same',
      state: { picked: ['red'] },
    });
    expect(actCulori(round, first, { type: 'choose', id: 'c1' }, context).event).toBe('none');
  });

  it('reports a wrong mix with what it made, then moves to the word stage on the right one', () => {
    const first = actCulori(round, startCulori(round, context), pour('blue'), context).state;
    expect(actCulori(round, first, pour('yellow'), context)).toMatchObject({
      event: 'mistake',
      reason: 'mix',
      state: { made: 'green', picked: [], stage: 'mix' },
    });
    expect(mixed()).toMatchObject({ event: 'progress', reason: 'mixed', state: { stage: 'word' } });
  });

  it('tells a wrong form of the right colour from a wrong colour', () => {
    const word = mixed().state;
    const form = actCulori(round, word, { type: 'choose', id: 'c2' }, context);
    expect(form).toMatchObject({ event: 'mistake', reason: 'agreement' });
    expect(actCulori(round, form.state, { type: 'choose', id: 'c2' }, context).event).toBe('none');
    expect(actCulori(round, word, { type: 'choose', id: 'c3' }, context)).toMatchObject({
      event: 'mistake',
      reason: 'colour',
    });
    expect(actCulori(round, form.state, { type: 'choose', id: 'c1' }, context).event).toBe(
      'solved',
    );
  });
});

describe('radio', () => {
  const round = ROUNDS.radio;
  const pick = (product: 'plum' | 'bread') => ({ type: 'pick', product }) as const;

  it('shows four pictures that include every word of the list', () => {
    const state = startRadio(round, context);
    expect(state.pictures).toHaveLength(4);
    expect(new Set(state.pictures).size).toBe(4);
    expect(state.pictures).toEqual(expect.arrayContaining(['plum', 'bread']));
  });

  it('moves one place on a right pick, stays on a wrong one, and takes a word that comes again', () => {
    let state = startRadio(round, context);
    expect(actRadio(round, state, pick('bread'))).toMatchObject({
      event: 'mistake',
      state: { at: 0 },
    });
    state = actRadio(round, state, pick('plum')).state;
    expect(state.at).toBe(1);
    state = actRadio(round, state, pick('bread')).state;
    expect(actRadio(round, state, pick('plum'))).toMatchObject({
      event: 'solved',
      state: { at: 3, done: true },
    });
  });

  it('opens and closes the written list without judging', () => {
    const shown = actRadio(round, startRadio(round, context), { type: 'transcript', shown: true });
    expect(shown).toMatchObject({ event: 'none', state: { shown: true, at: 0 } });
  });
});

describe('mesaj', () => {
  const round = ROUNDS.mesaj;

  it('keeps the ids of the choices when it shuffles them', () => {
    expect([...startMesaj(round, context).order].sort()).toEqual(['c1', 'c2', 'c3']);
  });

  it('explains a wrong choice by what it lost and does not offer it again', () => {
    const start = startMesaj(round, context);
    const first = actMesaj(round, start, { type: 'choose', id: 'c2' }, context);
    expect(first).toMatchObject({
      event: 'mistake',
      reason: 'first-plan',
      state: { wrong: ['c2'] },
    });
    expect(actMesaj(round, first.state, { type: 'choose', id: 'c2' }, context).event).toBe('none');
    expect(actMesaj(round, start, { type: 'choose', id: 'c3' }, context).reason).toBe(
      'other-place',
    );
    expect(actMesaj(round, first.state, { type: 'choose', id: 'c1' }, context).event).toBe(
      'solved',
    );
  });
});

describe('scris', () => {
  const round = ROUNDS.scris;
  const submit = (text: string) => ({ type: 'submit', text }) as const;
  const only = (id: string) => ({ ...startScris(round, context), order: [id] });

  it('accepts the written form whatever the case, the spaces and a closing full stop', () => {
    for (const text of ['pisică', '  Pisică ', 'PISICĂ', 'pisică.']) {
      expect(actScris(round, only('p1'), submit(text), context).event).toBe('solved');
    }
    expect(actScris(round, only('p2'), submit('mulțumesc'), context).event).toBe('solved');
  });

  it('follows D-028: a word without its diacritics is not accepted and gets the diacritics hint', () => {
    expect(actScris(round, only('p1'), submit('pisica'), context)).toMatchObject({
      event: 'mistake',
      reason: 'diacritics',
      state: { attempts: 1, last: 'diacritics' },
    });
    expect(actScris(round, only('p1'), submit('câine'), context)).toMatchObject({
      event: 'mistake',
      reason: 'wrong',
    });
  });

  it('accepts the old cedilla letters for Romanian', () => {
    expect(actScris(round, only('p2'), submit('Mulţumesc!'), context).event).toBe('solved');
  });

  it('never judges an empty answer', () => {
    for (const text of ['', '   ']) {
      expect(actScris(round, only('p1'), submit(text), context)).toMatchObject({
        event: 'none',
        reason: 'empty',
        state: { attempts: 0 },
      });
    }
  });

  it('shows the written form only after a try, and goes through every word once', () => {
    let state = startScris(round, context);
    expect(actScris(round, state, { type: 'reveal' }, context).state.revealed).toBe(false);
    state = actScris(round, state, submit('x'), context).state;
    expect(actScris(round, state, { type: 'reveal' }, context).state.revealed).toBe(true);
    const first = scrisPair(round, state)?.ro ?? '';
    const next = actScris(round, state, submit(first), context);
    expect(next).toMatchObject({
      event: 'progress',
      state: { at: 1, attempts: 0, revealed: false },
    });
    const second = scrisPair(round, next.state)?.ro ?? '';
    expect(second).not.toBe(first);
    expect(actScris(round, next.state, submit(second), context).event).toBe('solved');
  });

  it('gives the first letter as the language counts letters', () => {
    expect(firstLetter('szilva', 'hu')).toBe('sz');
    expect(firstLetter('gyerek', 'hu')).toBe('gy');
    expect(firstLetter('Dzsem', 'hu')).toBe('Dzs');
    expect(firstLetter('alma', 'hu')).toBe('a');
    expect(firstLetter('școală', 'ro')).toBe('ș');
  });
});
