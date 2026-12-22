import { generateRound } from '../../../../core/domain/practice/generators';
import {
  COLOUR_THINGS,
  PRACTICE_GAME_IDS,
  PRACTICE_LEVELS,
  seededRandom,
  type CuloriRound,
  type PracticeRound,
} from '../../../../core/domain/practice/types';
import { validatePack } from '../../../../core/domain/practice/validate';
import { DRAFT_LEXICON, DRAFT_PACK } from './draft-pack';

// The team's 80 draft rounds as they are shipped: what is playable, and what the teaching team must look at.
// The issue list is pinned: a change in the content or in the checks has to be made on purpose.

describe('the supplied practice content', () => {
  const checked = validatePack(DRAFT_PACK, DRAFT_LEXICON);
  const rounds = checked?.pack.rounds ?? [];

  it('is a draft, and says so on the pack and on every round', () => {
    expect(checked?.pack.status).toBe('draft');
    expect(rounds.every((round) => round.status === 'draft')).toBe(true);
  });

  it('holds the 80 rounds of the Studio project, all of them playable', () => {
    expect(rounds).toHaveLength(80);
    const perGame = Object.fromEntries(
      PRACTICE_GAME_IDS.map((game) => [game, rounds.filter((round) => round.game === game).length]),
    );
    expect(perGame).toEqual({
      pisica: 8,
      fire: 16,
      traseu: 8,
      piata: 8,
      silabe: 8,
      culori: 8,
      radio: 8,
      mesaj: 8,
      scris: 8,
    });
    expect(checked?.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
  });

  it('keeps the place of every round in the Studio project', () => {
    const positions = rounds.map((round) =>
      round.source.kind === 'studio' ? round.source.position : 0,
    );
    expect([...positions].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 80 }, (_, i) => i + 1),
    );
    expect(new Set(rounds.map((round) => round.id)).size).toBe(80);
  });

  it('has at least one authored round of every game at every level', () => {
    for (const game of PRACTICE_GAME_IDS) {
      for (const level of PRACTICE_LEVELS) {
        expect(rounds.some((round) => round.game === game && round.level === level)).toBe(true);
      }
    }
  });

  it('reports the rounds to review, and removes none of them', () => {
    expect(checked?.issues.map((issue) => `${issue.roundId ?? ''}: ${issue.code}`)).toEqual([
      'pisica_08: same_place_twice_in_a_row',
      'traseu_05: goal_beside_start',
      'traseu_08: goal_beside_start',
      'silabe_02: same_exercise',
      'silabe_03: same_exercise',
      'culori_05: same_exercise',
    ]);
  });

  it('gives further rounds of every game and level from the team’s own word tables', () => {
    for (const game of PRACTICE_GAME_IDS) {
      for (const level of PRACTICE_LEVELS) {
        for (let seed = 1; seed <= 20; seed++) {
          const round = generateRound(
            game,
            level,
            DRAFT_LEXICON,
            seededRandom(seed * 104729),
            seed,
          );
          const result = validatePack({ ...DRAFT_PACK, rounds: [round] }, DRAFT_LEXICON);
          expect(result?.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
        }
      }
    }
  });

  // What a game shows must be what its text is about (a balloon once stood on the easel over "Rochia este ___.").
  describe('pictures and text of a round', () => {
    const generated = (game: 'culori' | 'silabe'): PracticeRound[] =>
      PRACTICE_LEVELS.flatMap((level) =>
        Array.from({ length: 40 }, (_, seed) =>
          generateRound(game, level, DRAFT_LEXICON, seededRandom((seed + 1) * 7919), seed),
        ),
      );
    const colour = (round: PracticeRound): round is CuloriRound => round.game === 'culori';

    it('has a drawing subject for every object a Colour Workshop sentence can name', () => {
      expect(DRAFT_LEXICON.colourObjects.map((object) => object.id).sort()).toEqual(
        [...COLOUR_THINGS].sort(),
      );
    });

    it('paints, in every authored and generated Colour Workshop round, the object its sentences name', () => {
      const all = [...rounds, ...generated('culori')].filter(colour);
      expect(all.length).toBeGreaterThan(200);
      // every object is met, so every drawing is exercised
      expect(new Set(all.map((round) => round.thing)).size).toBe(COLOUR_THINGS.length);
      for (const round of all) {
        const thing = DRAFT_LEXICON.colourObjects.find((object) => object.id === round.thing);
        expect(thing, round.id).toBeDefined();
        if (!thing) continue;
        expect(round.text.ro.sentence, round.id).toBe(`${thing.ro} este ___.`);
        expect(round.text.hu.sentence, round.id).toBe(`${thing.hu} ___.`);
        // the colour that was mixed, in the form the noun asks for, is the answer
        const forms = DRAFT_LEXICON.colourForms[round.goal];
        const answer = (lang: 'ro' | 'hu') =>
          round.text[lang].choices.find((choice) => choice.id === round.text[lang].answerId)?.text;
        expect(answer('ro'), round.id).toBe(thing.feminine ? forms.f : forms.m);
        expect(answer('hu'), round.id).toBe(forms.hu);
      }
    });

    it('shows, in every Syllable Train round, the picture of the word that is built', () => {
      const all = [...rounds, ...generated('silabe')].filter((round) => round.game === 'silabe');
      expect(all.length).toBeGreaterThan(200);
      for (const round of all) {
        const word = DRAFT_LEXICON.syllableWords.find(
          (entry) => entry.ro.join('') === round.word.ro.syllables.join(''),
        );
        expect(word?.picture, round.id).toBe(round.picture);
        expect(word?.hu.join(''), round.id).toBe(round.word.hu.syllables.join(''));
      }
    });
  });

  it('writes Romanian and Hungarian with their own letters', () => {
    const text = JSON.stringify([DRAFT_PACK, DRAFT_LEXICON]);
    expect(text).toMatch(/ș/u);
    expect(text).toMatch(/ț/u);
    expect(text).toMatch(/ő/u);
    expect(text).not.toMatch(/[şţŞŢ\uFFFD]/u);
  });
});
