import {
  DEFAULT_ACCESS,
  hasAccess,
  parseAccess,
  serializeAccess,
  SOUND_CAPTIONS,
  soundCaption,
} from './accessibility';

describe('the accessibility options (D-073)', () => {
  it('reads back what it wrote', () => {
    const access = { largeText: true, highContrast: false, soundFree: true, hand: 'left' } as const;
    expect(parseAccess(serializeAccess(access))).toEqual(access);
    expect(parseAccess(serializeAccess(DEFAULT_ACCESS))).toEqual(DEFAULT_ACCESS);
  });

  it.each([
    [null],
    [''],
    ['not json'],
    ['null'],
    ['3'],
    ['"large"'],
    ['[]'],
    ['{}'],
    ['{"largeText":"yes","highContrast":1,"soundFree":null,"hand":"up"}'],
  ])('takes %s as the default', (saved) => {
    expect(parseAccess(saved)).toEqual(DEFAULT_ACCESS);
  });

  it('keeps the options it knows from a document that holds others', () => {
    expect(parseAccess('{"hand":"right","highContrast":true,"dyslexiaFont":true}')).toEqual({
      ...DEFAULT_ACCESS,
      highContrast: true,
      hand: 'right',
    });
  });

  it('says whether any option is on', () => {
    expect(hasAccess(DEFAULT_ACCESS)).toBe(false);
    expect(hasAccess({ ...DEFAULT_ACCESS, hand: 'left' })).toBe(true);
    expect(hasAccess({ ...DEFAULT_ACCESS, soundFree: true })).toBe(true);
  });

  it('captions the sounds that say something, and not the sounds of a movement that is seen', () => {
    expect(soundCaption('sfx.answer.correct')).toBe('correct');
    expect(soundCaption('sfx.rp.correct')).toBe('correct');
    expect(soundCaption('sfx.answer.retry')).toBe('retry');
    expect(soundCaption('sfx.plank')).toBe('plank');
    expect(soundCaption('sfx.rp.door.open')).toBe('doorOpen');
    for (const seen of ['sfx.ui.tap', 'sfx.step', 'sfx.rp.pick', 'sfx.react', 'toString', ''])
      expect(soundCaption(seen)).toBeNull();
  });

  it('uses every caption it names', () => {
    const used = new Set(
      [
        'sfx.answer.correct',
        'sfx.answer.retry',
        'sfx.answer.reveal',
        'sfx.xp',
        'sfx.achievement',
        'sfx.discovery',
        'sfx.plank',
        'sfx.region.unlock',
        'sfx.bridge.complete',
        'sfx.rp.door.open',
        'sfx.rp.door.close',
        'sfx.rp.sizzle',
        'sfx.rp.key',
        'sfx.rp.paid',
        'sfx.rp.cheer',
      ].map(soundCaption),
    );
    expect([...used].sort()).toEqual([...SOUND_CAPTIONS].sort());
  });
});
