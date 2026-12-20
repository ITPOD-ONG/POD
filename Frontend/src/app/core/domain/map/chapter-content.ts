/*
 * Chapter teaching content (Phase 8, proposed; the prototype's config/chapter-content.js and
 * features/chapter-model.js). Each chapter teaches first: an introductory video, explanations, illustrations,
 * vocabulary with recorded pronunciation and example sentences, and its learning objectives. Its five lessons on the
 * map are the practice that follows.
 *
 * NOTHING HERE IS EDUCATIONAL MATERIAL. The educational team supplies the content, videos, illustrations and human
 * recordings. Until then every section is `pending`, and the page shows it as a placeholder, never as content.
 *
 * Schema, version 1 (plain JSON: no code, no HTML; ready for a content service to deliver the same shape)
 *   chapter   { v: 1, id, status, objectives, sections: [section], source }
 *     id         the chapter's lesson key on the map (l1 … l8)
 *     status     'pending' | 'draft' | 'approved' (the chapter as a whole; a section shows only when it is approved)
 *     objectives { status, items: [{ hu, ro }] }                    what the learner will be able to do
 *     source     { owner, reviewedBy, licence, approvedAt }        who supplied and approved it (required to approve)
 *   section   { id, type, status, title?: { hu, ro }, … } with type one of
 *     video      src: { mp4 } (H.264, a local path), poster, captions: { hu, ro } (WebVTT paths),
 *                transcript: { ro, hu }, duration (seconds), credit
 *     text       body: { hu, ro } (paragraph arrays; shown in the interface language: it is the explanation)
 *     figure     src, alt: { hu, ro }, caption?: { hu, ro }           an illustration with its text alternative
 *     vocab      items: [{ id, ro, hu, audio?, img?, alt?: { hu, ro }, note?: { hu, ro } }]   audio: Romanian, recorded
 *     examples   items: [{ id, ro, hu, audio? }]                     Romanian sentence, Hungarian translation
 *   Pending sections may give `slots` (how many placeholders to draw). Media paths are relative (a future backend
 *   resolves asset ids to URLs); absolute URLs are refused, so the page never calls the network for them.
 *
 * The model is pure (no DOM, no network, no clock): it validates a chapter, merges a content pack the educational team
 * supplies, and decides what the teaching page may show. A section is shown as content only when it is approved,
 * complete, and its chapter names who supplied and reviewed it under which licence. Everything else is a placeholder.
 */
import { CHAPTER_PAGES } from './lesson-path';

export const SCHEMA_VERSION = 1;
export const SECTION_TYPES = ['video', 'text', 'figure', 'vocab', 'examples'] as const;
export type SectionType = (typeof SECTION_TYPES)[number];
export const CONTENT_STATUS = ['pending', 'draft', 'approved'] as const;
export type ContentStatus = (typeof CONTENT_STATUS)[number];

export type Bilingual = Readonly<{ hu: string; ro: string }>;
export type ChapterItem = Readonly<{
  id?: string;
  ro: string;
  hu: string;
  audio?: string | null;
  img?: string | null;
  alt?: Bilingual;
  note?: Bilingual;
}>;
type SectionBase = { id: string; status: ContentStatus; title?: Bilingual; slots?: number };
export type VideoSection = Readonly<
  SectionBase & {
    type: 'video';
    /** The film: H.264 MP4, and optionally the same film as WebM (offered second). */
    src?: Readonly<{ mp4: string; webm?: string | null }>;
    poster?: string | null;
    captions?: Bilingual;
    transcript?: Bilingual;
    duration?: number;
    credit?: string;
  }
>;
export type TextSection = Readonly<
  SectionBase & {
    type: 'text';
    body?: Readonly<{ hu: readonly string[]; ro: readonly string[] }>;
  }
>;
export type FigureSection = Readonly<
  SectionBase & { type: 'figure'; src?: string; alt?: Bilingual; caption?: Bilingual }
>;
export type VocabSection = Readonly<
  SectionBase & { type: 'vocab'; items?: readonly ChapterItem[] }
>;
export type ExamplesSection = Readonly<
  SectionBase & { type: 'examples'; items?: readonly ChapterItem[] }
>;
export type ChapterSection =
  VideoSection | TextSection | FigureSection | VocabSection | ExamplesSection;
export type ChapterSource = Readonly<{
  owner: string | null;
  reviewedBy: string | null;
  licence: string | null;
  approvedAt: string | null;
}>;
export type ChapterContent = Readonly<{
  v: typeof SCHEMA_VERSION;
  id: string;
  status: ContentStatus;
  objectives: Readonly<{ status: ContentStatus; items: readonly Bilingual[]; slots?: number }>;
  sections: readonly ChapterSection[];
  source: ChapterSource;
}>;

/** What the teaching page draws: `ready` parts as content, everything else as `slots` placeholders. */
export type SectionView = ChapterSection & Readonly<{ ready: boolean; slots: number }>;
export type ChapterView = Readonly<{
  id: string | undefined;
  /** Approved, sourced and complete: the page needs no "preview" notice. */
  approved: boolean;
  objectives: Readonly<{ ready: boolean; items: readonly Bilingual[]; slots: number }>;
  sections: readonly SectionView[];
  counts: Readonly<{ ready: number; total: number }>;
}>;
export type ContentPack = Readonly<{ chapters?: Readonly<Record<string, unknown>> }>;
export type ResolvedContent = Readonly<{
  content: Readonly<Record<string, ChapterContent>>;
  rejected: readonly Readonly<{ id: string; errors: readonly string[] }>[];
}>;

type Loose = Readonly<Record<string, unknown>>;
const obj = (x: unknown): Loose | null => (x && typeof x === 'object' ? (x as Loose) : null);
const str = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const both = (x: unknown): boolean => {
  const o = obj(x);
  return !!o && str(o['hu']) && str(o['ro']);
};
const paras = (x: unknown): boolean => {
  const o = obj(x);
  return (
    !!o &&
    ['hu', 'ro'].every((k) => {
      const list = o[k];
      return Array.isArray(list) && list.length > 0 && list.every(str);
    })
  );
};
const show = (x: unknown): string =>
  typeof x === 'string' ? x : x === undefined ? 'undefined' : JSON.stringify(x);
/** Is p a relative path inside the application (no scheme, no //, no leading /, no ..)? */
export const localPath = (p: unknown): p is string =>
  str(p) &&
  !/^[a-z][a-z0-9+.-]*:/i.test(p) &&
  !p.startsWith('//') &&
  !p.startsWith('/') &&
  !p.split(/[\\/]/).includes('..');
const optPath = (p: unknown): boolean => p == null || localPath(p);
const isType = (x: unknown): x is SectionType => SECTION_TYPES.some((t) => t === x);
const isStatus = (x: unknown): x is ContentStatus => CONTENT_STATUS.some((s) => s === x);

/** What an approved section needs before it can be shown. */
function sectionErrors(section: unknown, at: string): string[] {
  const s = obj(section),
    e: string[] = [];
  if (!s) return [`${at}: not an object`];
  if (!str(s['id'])) e.push(`${at}: id`);
  if (!isType(s['type'])) e.push(`${at}: unknown type ${show(s['type'])}`);
  if (!isStatus(s['status'])) e.push(`${at}: status ${show(s['status'])}`);
  if (s['status'] !== 'approved') return e;
  if (s['type'] === 'video') {
    const src = obj(s['src']),
      captions = obj(s['captions']);
    if (!src || !localPath(src['mp4']) || !/\.mp4$/i.test(src['mp4'])) e.push(`${at}: src.mp4`);
    else if (!optPath(src['webm'])) e.push(`${at}: src.webm`);
    if (!optPath(s['poster'])) e.push(`${at}: poster`);
    if (!captions || !localPath(captions['hu']) || !localPath(captions['ro']))
      e.push(`${at}: captions (hu, ro WebVTT)`);
    if (!both(s['transcript'])) e.push(`${at}: transcript`);
  }
  if (s['type'] === 'text' && !paras(s['body'])) e.push(`${at}: body`);
  if (s['type'] === 'figure' && (!localPath(s['src']) || !both(s['alt'])))
    e.push(`${at}: src and alt`);
  if (s['type'] === 'vocab' || s['type'] === 'examples') {
    const items: unknown = s['items'];
    if (!Array.isArray(items) || !items.length) e.push(`${at}: items`);
    else
      items.forEach((item: unknown, i) => {
        const it = obj(item),
          here = `${at}.items[${String(i)}]`;
        if (!it || !str(it['ro']) || !str(it['hu'])) e.push(`${here}: ro and hu`);
        else if (!optPath(it['audio']) || !optPath(it['img'])) e.push(`${here}: media path`);
        else if (it['img'] && !both(it['alt'])) e.push(`${here}: alt`);
      });
  }
  return e;
}
const sourced = (ch: Loose): boolean => {
  const source = obj(ch['source']);
  return !!source && ['owner', 'reviewedBy', 'licence', 'approvedAt'].every((k) => str(source[k]));
};

/** The chapter's errors; [] when it is well formed. */
export function validateChapter(chapter: unknown): string[] {
  const ch = obj(chapter);
  if (!ch) return ['not an object'];
  const e: string[] = [],
    objectives = obj(ch['objectives']),
    sections: unknown = ch['sections'];
  if (ch['v'] !== SCHEMA_VERSION) e.push(`unsupported version ${show(ch['v'])}`);
  if (!str(ch['id'])) e.push('id');
  if (!isStatus(ch['status'])) e.push(`status ${show(ch['status'])}`);
  if (!objectives || !isStatus(objectives['status'])) e.push('objectives');
  else if (objectives['status'] === 'approved') {
    const items: unknown = objectives['items'];
    if (!(Array.isArray(items) && items.length && items.every(both))) e.push('objectives.items');
  }
  if (!Array.isArray(sections)) e.push('sections');
  else sections.forEach((s: unknown, i) => e.push(...sectionErrors(s, `sections[${String(i)}]`)));
  if (ch['status'] === 'approved' && !sourced(ch))
    e.push('source (owner, reviewedBy, licence, approvedAt)');
  return e;
}
/** Is this a well-formed chapter of the schema? */
export const isChapter = (chapter: unknown): chapter is ChapterContent =>
  validateChapter(chapter).length === 0;

/** What the page may show of a chapter (unknown section types are left out). */
export function chapterView(chapter: unknown): ChapterView {
  const ch = obj(chapter),
    ok = isChapter(chapter),
    src = ok && !!ch && sourced(ch);
  const slots = (s: Loose | null, d: number): number =>
    Math.max(1, Math.min(8, Math.floor(Number(s?.['slots']) || d)));
  const ob = obj(ch?.['objectives']),
    obReady = src && ob?.['status'] === 'approved';
  const objectives = {
    ready: obReady,
    items: obReady ? (ob['items'] as readonly Bilingual[]) : [],
    slots: slots(ob, 3),
  };
  const list: readonly unknown[] = Array.isArray(ch?.['sections']) ? ch['sections'] : [];
  const sections = list
    .map(obj)
    .filter((s): s is Loose => !!s && isType(s['type']))
    .map((s): SectionView => ({
      ...(s as unknown as ChapterSection),
      ready: src && s['status'] === 'approved' && sectionErrors(s, '').length === 0,
      slots: slots(s, s['type'] === 'vocab' ? 4 : 2),
    }));
  const counts = {
    ready: sections.filter((s) => s.ready).length + (objectives.ready ? 1 : 0),
    total: sections.length + 1,
  };
  const id = ch?.['id'];
  return {
    id: typeof id === 'string' ? id : undefined,
    approved: src && ch['status'] === 'approved' && counts.ready === counts.total,
    objectives,
    sections,
    counts,
  };
}

/**
 * The base chapters, replaced by the pack's valid chapters. An invalid one is rejected and the base entry stays, so a
 * broken delivery can never show half a chapter.
 */
export function resolveContent(
  base: Readonly<Record<string, ChapterContent>>,
  pack: unknown,
): ResolvedContent {
  const content: Record<string, ChapterContent> = { ...base },
    rejected: { id: string; errors: string[] }[] = [];
  const chapters = obj(obj(pack)?.['chapters']) ?? {};
  Object.keys(chapters).forEach((id) => {
    const ch = chapters[id],
      loose = obj(ch),
      errors = validateChapter(ch).concat(
        loose && loose['id'] !== id ? ['id does not match its key'] : [],
      );
    if (errors.length || !isChapter(ch)) rejected.push({ id, errors });
    else content[id] = ch;
  });
  return { content, rejected };
}

/** A chapter whose material has not arrived yet: the same placeholder layout for every chapter (plain data). */
const pending = (id: string): ChapterContent => ({
  v: SCHEMA_VERSION,
  id,
  status: 'pending',
  objectives: { status: 'pending', items: [], slots: 3 },
  sections: [
    { id: `${id}-video`, type: 'video', status: 'pending' },
    { id: `${id}-explain`, type: 'text', status: 'pending', slots: 2 },
    { id: `${id}-figure`, type: 'figure', status: 'pending' },
    { id: `${id}-vocab`, type: 'vocab', status: 'pending', items: [], slots: 4 },
    { id: `${id}-examples`, type: 'examples', status: 'pending', items: [], slots: 2 },
  ],
  source: { owner: null, reviewedBy: null, licence: null, approvedAt: null },
});

/** Per chapter, the content: placeholders for now. */
export const CHAPTER_CONTENT: Readonly<Record<string, ChapterContent>> = Object.fromEntries(
  CHAPTER_PAGES.map((id) => [id, pending(id)]),
);
