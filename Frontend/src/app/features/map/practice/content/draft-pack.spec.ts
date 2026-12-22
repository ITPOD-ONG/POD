import { generateRound } from '../../../../core/domain/practice/generators';
import {
  PRACTICE_GAME_IDS,
  PRACTICE_LEVELS,
  seededRandom,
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

  it('writes Romanian and Hungarian with their own letters', () => {
    const text = JSON.stringify([DRAFT_PACK, DRAFT_LEXICON]);
    expect(text).toMatch(/ș/u);
    expect(text).toMatch(/ț/u);
    expect(text).toMatch(/ő/u);
    expect(text).not.toMatch(/[şţŞŢ\uFFFD]/u);
  });
});
