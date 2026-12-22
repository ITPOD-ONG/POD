import type { RegText } from '../../../core/domain/map/talk';
import { NOT_YET, PRAISE, SCEN } from './talk-content';
import { TALK_HELP_EN, TALK_HELP_LINES, talkHelp, talkHelpLang } from './talk-content.en';

/** Every Hungarian help text of the scripted dialogs: what stands beside Podi's Romanian, never the Romanian itself. */
function helpTexts(): string[] {
  const out: string[] = [];
  const reg = (x: RegText) => (typeof x === 'string' ? out.push(x) : out.push(x.tu, x.dv));
  for (const scen of Object.values(SCEN)) {
    for (const [, hu] of scen.learn) out.push(hu);
    for (const step of scen.steps) {
      if (step.t === 'say') {
        reg(step.hu);
        if (step.card?.kind === 'vocab') for (const word of step.card.items) out.push(word.hu);
        if (step.card?.kind === 'grammar') out.push(step.card.note.hu);
      } else if (step.t === 'choice') {
        for (const option of step.opts) out.push(option.hu, option.why.hu);
      } else {
        reg(step.ask.hu);
        reg(step.hint.hu);
      }
    }
  }
  for (const list of Object.values(PRAISE)) for (const [, hu] of list) out.push(hu);
  for (const [, hu] of Object.values(NOT_YET)) out.push(hu);
  out.push('Tökéletesen értettelek.', 'Tökéletesen értettem.');
  return [...new Set(out)];
}

describe('Talk with Podi in English (D-052)', () => {
  it('has English for every help text of the four dialogs', () => {
    const texts = helpTexts();
    expect(texts.length).toBeGreaterThan(100);
    expect(texts.filter((hu) => !TALK_HELP_EN[hu]?.trim())).toEqual([]);
  });

  it('has no English entry for a text the dialogs no longer contain', () => {
    const texts = new Set(helpTexts());
    expect(Object.keys(TALK_HELP_EN).filter((hu) => !texts.has(hu))).toEqual([]);
  });

  it('writes no Hungarian into the English help', () => {
    const hungarian = /[őűŐŰ]|\b(?:és|az|egy|hogy|nem|vagy)\b/u;
    expect(Object.values(TALK_HELP_EN).filter((en) => hungarian.test(en))).toEqual([]);
  });

  it('gives the help in English with the English interface, never the Hungarian', () => {
    expect(talkHelp('Fáj a fejem.', 'en')).toBe('My head hurts.');
    expect(talkHelp('Fáj a fejem.', 'hu')).toBe('Fáj a fejem.');
    expect(talkHelp('Ismeretlen mondat.', 'en')).toBe('');
    expect(talkHelpLang('en')).toBe('en');
    expect(talkHelpLang('ro')).toBe('hu');
    expect(TALK_HELP_LINES.en.model('Aș vrea o apă.')).toBe(
      'No problem! This is how we say it: Aș vrea o apă.',
    );
  });
});
