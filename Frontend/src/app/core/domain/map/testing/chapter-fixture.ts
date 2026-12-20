import type { ChapterContent } from '../chapter-content';

/**
 * TEST DATA ONLY, never shipped and never student-facing: a complete, approved chapter in the content schema, with
 * placeholder words and media paths that point at no real file. It exists so the tests can show how approved content
 * is drawn; the application's own content (chapter-content.ts) is placeholders until the educational team delivers.
 */
export const approvedChapterFixture = (id = 'l1'): ChapterContent => ({
  v: 1,
  id,
  status: 'approved',
  objectives: { status: 'approved', items: [{ hu: 'cél egy', ro: 'obiectiv unu' }] },
  sections: [
    {
      id: 'v',
      type: 'video',
      status: 'approved',
      src: { mp4: `assets/chapters/${id}/intro.mp4` },
      poster: `assets/chapters/${id}/poster.jpg`,
      captions: { hu: `assets/chapters/${id}/hu.vtt`, ro: `assets/chapters/${id}/ro.vtt` },
      transcript: { hu: 'átirat', ro: 'transcriere' },
      duration: 95,
    },
    { id: 't', type: 'text', status: 'approved', body: { hu: ['bekezdés'], ro: ['paragraf'] } },
    {
      id: 'f',
      type: 'figure',
      status: 'approved',
      src: `assets/chapters/${id}/fig.png`,
      alt: { hu: 'kép', ro: 'imagine' },
    },
    {
      id: 'w',
      type: 'vocab',
      status: 'approved',
      items: [{ id: 'w1', ro: 'TESTRO', hu: 'TESZTHU', audio: `assets/chapters/${id}/w1.mp3` }],
    },
    {
      id: 'e',
      type: 'examples',
      status: 'approved',
      items: [{ id: 'e1', ro: 'Propoziție test.', hu: 'Tesztmondat.' }],
    },
  ],
  source: {
    owner: 'educational team (test fixture)',
    reviewedBy: 'reviewer (test fixture)',
    licence: 'internal (test fixture)',
    approvedAt: '2026-12-16',
  },
});
