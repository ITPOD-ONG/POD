import {
  CHAPTER_CONTENT,
  chapterView,
  isChapter,
  localPath,
  resolveContent,
  SCHEMA_VERSION,
  validateChapter,
} from './chapter-content';
import { nth } from './geometry';
import { CHAPTER_PAGES } from './lesson-path';
import { approvedChapterFixture } from './testing/chapter-fixture';

// The prototype's tests/prototype/unit/chapter.unit.mjs (content and model), assertion for assertion.

type Loose = Record<string, unknown>;
/** The fixture as loose data, so a test can break it. */
const fixture = (): Loose & { sections: Loose[]; source: Loose } =>
  approvedChapterFixture() as unknown as Loose & { sections: Loose[]; source: Loose };

describe('chapter content', () => {
  it('ships placeholders only for every chapter: no educational material is invented', () => {
    expect(SCHEMA_VERSION).toBe(1);
    expect(Object.keys(CHAPTER_CONTENT)).toEqual(CHAPTER_PAGES);
    for (const id of CHAPTER_PAGES) {
      const ch = CHAPTER_CONTENT[id];
      if (!ch) throw new Error(`no content for ${id}`);
      expect(ch.id).toBe(id);
      expect(ch.sections.every((s) => s.id.startsWith(id + '-'))).toBe(true);
      expect(validateChapter(ch)).toEqual([]);
      expect(ch.status).toBe('pending');
      // No text, media or items
      for (const s of ch.sections) {
        expect(s.status).toBe('pending');
        expect('src' in s || 'body' in s || 'transcript' in s || 'captions' in s).toBe(false);
        if (s.type === 'vocab' || s.type === 'examples') expect(s.items ?? []).toHaveLength(0);
      }
      expect(ch.objectives.items).toHaveLength(0);
      expect(Object.values(ch.source).every((x) => x === null)).toBe(true);
      const v = chapterView(ch);
      expect(v.approved).toBe(false);
      expect(v.counts).toEqual({ ready: 0, total: 6 });
      expect(v.sections.map((s) => s.type)).toEqual([
        'video',
        'text',
        'figure',
        'vocab',
        'examples',
      ]);
      expect(v.sections.map((s) => s.slots)).toEqual([2, 2, 2, 4, 2]);
      expect(v.objectives).toEqual({ ready: false, items: [], slots: 3 });
    }
  });

  it('shows an approved, complete, sourced chapter as content', () => {
    const ok = chapterView(approvedChapterFixture());
    expect(ok.approved).toBe(true);
    expect(ok.sections.every((s) => s.ready)).toBe(true);
    expect(ok.objectives.ready).toBe(true);
    expect(ok.objectives.items).toEqual([{ hu: 'cél egy', ro: 'obiectiv unu' }]);
    expect(ok.counts).toEqual({ ready: 6, total: 6 });
    expect(isChapter(approvedChapterFixture())).toBe(true);
  });

  it('keeps anything short of that a placeholder', () => {
    // Without a named reviewer nothing is shown
    const noSource = fixture();
    noSource.source['reviewedBy'] = null;
    noSource['status'] = 'draft';
    expect(chapterView(noSource).counts.ready).toBe(0);
    expect(chapterView(noSource).objectives.items).toEqual([]);
    // An approved chapter must name its source
    const unsourced = fixture();
    unsourced.source['licence'] = ' ';
    expect(validateChapter(unsourced)).toEqual(['source (owner, reviewedBy, licence, approvedAt)']);
    expect(chapterView(unsourced).counts.ready).toBe(0);
    // A draft section stays a placeholder
    const draft = fixture();
    nth(draft.sections, 3)['status'] = 'draft';
    expect(chapterView(draft).sections[3]?.ready).toBe(false);
    expect(chapterView(draft).approved).toBe(false);
    expect(chapterView(draft).counts).toEqual({ ready: 5, total: 6 });
  });

  it('requires what each approved section needs', () => {
    // A video needs Hungarian and Romanian subtitles and a transcript
    const noCaps = fixture();
    delete nth(noCaps.sections, 0)['captions'];
    expect(validateChapter(noCaps)).toEqual(['sections[0]: captions (hu, ro WebVTT)']);
    const noTranscript = fixture();
    nth(noTranscript.sections, 0)['transcript'] = { hu: 'csak magyar' };
    expect(validateChapter(noTranscript)).toEqual(['sections[0]: transcript']);
    const notMp4 = fixture();
    nth(notMp4.sections, 0)['src'] = { mp4: 'assets/chapters/l1/intro.mov' };
    expect(validateChapter(notMp4)).toEqual(['sections[0]: src.mp4']);
    // The optional WebM copy of the film is a local path too (the Angular port validates what the page will load)
    const webm = fixture();
    nth(webm.sections, 0)['src'] = {
      mp4: 'assets/chapters/l1/intro.mp4',
      webm: 'assets/chapters/l1/intro.webm',
    };
    expect(validateChapter(webm)).toEqual([]);
    nth(webm.sections, 0)['src'] = {
      mp4: 'assets/chapters/l1/intro.mp4',
      webm: 'https://elsewhere.example/intro.webm',
    };
    expect(validateChapter(webm)).toEqual(['sections[0]: src.webm']);
    const noBody = fixture();
    nth(noBody.sections, 1)['body'] = { hu: ['bekezdés'], ro: [] };
    expect(validateChapter(noBody)).toEqual(['sections[1]: body']);
    // An illustration needs its text alternative in both languages
    const noAlt = fixture();
    nth(noAlt.sections, 2)['alt'] = { hu: 'kép' };
    expect(validateChapter(noAlt)).toEqual(['sections[2]: src and alt']);
    const noItems = fixture();
    nth(noItems.sections, 4)['items'] = [];
    expect(validateChapter(noItems)).toEqual(['sections[4]: items']);
    const oneLanguage = fixture();
    nth(oneLanguage.sections, 3)['items'] = [{ id: 'w1', ro: 'TESTRO' }];
    expect(validateChapter(oneLanguage)).toEqual(['sections[3].items[0]: ro and hu']);
    const picture = fixture();
    nth(picture.sections, 3)['items'] = [
      { id: 'w1', ro: 'TESTRO', hu: 'TESZTHU', img: 'assets/chapters/l1/w1.png' },
    ];
    expect(validateChapter(picture)).toEqual(['sections[3].items[0]: alt']);
    const noGoals = fixture();
    noGoals['objectives'] = { status: 'approved', items: [] };
    expect(validateChapter(noGoals)).toEqual(['objectives.items']);
  });

  it('refuses absolute URLs: the page never calls the network for media', () => {
    const remote = fixture();
    nth(remote.sections, 3)['items'] = [
      { id: 'w1', ro: 'TESTRO', hu: 'TESZTHU', audio: 'https://example.org/a.mp3' },
    ];
    expect(validateChapter(remote)).toEqual(['sections[3].items[0]: media path']);
    for (const p of [
      'https://x/a.mp4',
      '//x/a.mp4',
      '/a.mp4',
      '../a.mp4',
      'file:///a.mp4',
      'a/../../b.mp4',
      'a\\..\\b.mp4',
      '',
      ' ',
      null,
      4,
    ])
      expect(localPath(p), String(p)).toBe(false);
    expect(localPath('assets/chapters/l1/a.mp4')).toBe(true);
  });

  it('reports a malformed chapter', () => {
    expect(validateChapter(null)).toEqual(['not an object']);
    expect(validateChapter('l1')).toEqual(['not an object']);
    expect(validateChapter({})).toEqual([
      'unsupported version undefined',
      'id',
      'status undefined',
      'objectives',
      'sections',
    ]);
    // An unknown section type is an error, and is left out of the page
    const odd = fixture();
    odd.sections.push({ id: 'q', type: 'quiz', status: 'pending' });
    expect(validateChapter(odd)).toEqual(['sections[5]: unknown type quiz']);
    expect(chapterView(odd).sections.map((s) => s.type)).not.toContain('quiz');
    expect(chapterView(odd).counts.ready).toBe(0);
    expect(chapterView(undefined)).toEqual({
      id: undefined,
      approved: false,
      objectives: { ready: false, items: [], slots: 3 },
      sections: [],
      counts: { ready: 0, total: 1 },
    });
  });

  it('clamps the number of placeholders a pending part asks for', () => {
    const many = {
      ...CHAPTER_CONTENT['l1'],
      objectives: { status: 'pending', items: [], slots: 40 },
    };
    expect(chapterView(many).objectives.slots).toBe(8);
    const none = {
      ...CHAPTER_CONTENT['l1'],
      objectives: { status: 'pending', items: [], slots: -3 },
    };
    expect(chapterView(none).objectives.slots).toBe(1);
  });

  it('lets a content pack replace a chapter only when it is valid', () => {
    const good = resolveContent(CHAPTER_CONTENT, { chapters: { l1: approvedChapterFixture() } });
    expect(good.content['l1']?.status).toBe('approved');
    expect(good.content['l2']).toBe(CHAPTER_CONTENT['l2']);
    expect(good.rejected).toHaveLength(0);
    const bad = fixture();
    bad['v'] = 9;
    const r = resolveContent(CHAPTER_CONTENT, {
      chapters: { l1: bad, l2: { ...approvedChapterFixture(), id: 'l3' } },
    });
    expect(r.content['l1']).toBe(CHAPTER_CONTENT['l1']); // the placeholder stays
    expect(r.content['l2']).toBe(CHAPTER_CONTENT['l2']);
    expect(r.rejected).toEqual([
      { id: 'l1', errors: ['unsupported version 9'] },
      { id: 'l2', errors: ['id does not match its key'] },
    ]);
    for (const nothing of [undefined, null, 'x', {}, { chapters: null }])
      expect(resolveContent(CHAPTER_CONTENT, nothing).content).toEqual(CHAPTER_CONTENT);
  });
});
