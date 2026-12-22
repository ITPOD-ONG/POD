import { PRACTICE_GAME_IDS } from '../../../core/domain/practice/types';
import { practiceCopy } from './practice.i18n';

// The three interface languages of Practice say the same things: the same keys, the same placeholders, nothing empty.

const flat = (value: unknown, prefix = ''): [string, string][] =>
  typeof value === 'string'
    ? [[prefix, value]]
    : Object.entries(value as Record<string, unknown>).flatMap(([key, inner]) =>
        flat(inner, prefix ? `${prefix} > ${key}` : key),
      );
const placeholders = (text: string) => [...text.matchAll(/\{\d\}/gu)].map(([hit]) => hit).sort();

describe('the wording of Practice', () => {
  const hu = new Map(flat(practiceCopy.hu));
  const ro = new Map(flat(practiceCopy.ro));
  const en = new Map(flat(practiceCopy.en));

  it('has every text in all three languages', () => {
    expect([...ro.keys()].sort()).toEqual([...hu.keys()].sort());
    expect([...en.keys()].sort()).toEqual([...hu.keys()].sort());
    expect(hu.size).toBeGreaterThan(80);
  });

  it('leaves nothing empty and keeps each placeholder in every language', () => {
    for (const [key, text] of hu) {
      expect(text.trim(), key).not.toBe('');
      for (const other of [ro, en]) {
        expect(other.get(key)?.trim(), key).not.toBe('');
        expect(placeholders(other.get(key) ?? ''), key).toEqual(placeholders(text));
      }
    }
  });

  it('gives the English interface its own wording, not a copy of another language', () => {
    const same = [...en].filter(([key, text]) => /[a-z]{4}/iu.test(text) && hu.get(key) === text);
    expect(same).toEqual([]);
  });

  it('names and explains each of the nine games', () => {
    for (const lang of ['hu', 'ro', 'en'] as const) {
      expect(Object.keys(practiceCopy[lang].games).sort()).toEqual([...PRACTICE_GAME_IDS].sort());
    }
  });

  it('files every feedback sentence under a game and what happened', () => {
    for (const key of Object.keys(practiceCopy.hu.feedback)) {
      const [game, event, reason] = key.split('.');
      expect(PRACTICE_GAME_IDS as readonly string[], key).toContain(game);
      expect(['none', 'progress', 'mistake'], key).toContain(event);
      expect(reason, key).toBeTruthy();
    }
  });

  it('writes Romanian with comma-below letters, never the cedilla look-alikes', () => {
    for (const [key, text] of ro) expect(text, key).not.toMatch(/[şţŞŢ]/u);
  });

  it('says in every language that practice gives no XP', () => {
    expect(practiceCopy.hu.summaryNote).toContain('XP');
    expect(practiceCopy.ro.summaryNote).toContain('XP');
    expect(practiceCopy.en.summaryNote).toContain('XP');
  });
});
