import { keep, matchAnswer, pickReg, strip, talkXp } from './talk';

describe('Talk with Podi rules', () => {
  it('compares answers without diacritics or punctuation, and with them', () => {
    expect(strip('  Aș vrea, ŞI o pâine!  ')).toBe('as vrea si o paine');
    expect(keep('  Aş vrea, ŢI o pâine!  ')).toBe('aș vrea ți o pâine');
  });

  it('accepts a typed answer when every word of a group appears, and says whether it was spelled right', () => {
    const accept = [['aș vrea', 'o pâine']] as const;
    expect(matchAnswer(accept, 'Aș vrea și o pâine, vă rog.')).toEqual({
      lenient: true,
      exact: true,
      group: ['aș vrea', 'o pâine'],
    });
    expect(matchAnswer(accept, 'as vrea o paine')).toEqual({
      lenient: true,
      exact: false,
      group: ['aș vrea', 'o pâine'],
    });
    expect(matchAnswer(accept, 'vreau pâine')).toEqual({
      lenient: false,
      exact: false,
      group: undefined,
    });
    // any of several groups
    expect(matchAnswer([['mă doare'], ['doare']], 'Doare.').lenient).toBe(true);
  });

  it('reads a text in the register, and gives the reward', () => {
    expect(pickReg('Bună!', 'tu')).toBe('Bună!');
    expect(pickReg({ tu: 'Ce dorești?', dv: 'Ce doriți?' }, 'tu')).toBe('Ce dorești?');
    expect(pickReg({ tu: 'Ce dorești?', dv: 'Ce doriți?' }, 'dv')).toBe('Ce doriți?');
    expect(talkXp(0)).toBe(20);
    expect(talkXp(3)).toBe(50);
  });
});
