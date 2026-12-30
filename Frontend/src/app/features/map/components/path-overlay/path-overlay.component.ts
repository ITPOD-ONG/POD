import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { contentLabel, labelText } from '../../../../core/domain/content-label';
import {
  contentLangAttr,
  contentLocale,
  otherLocale,
  type AccountLocale,
  type Locale,
} from '../../../../core/domain/locale';
import {
  chapterView,
  type Bilingual,
  type ChapterContent,
  type ChapterItem,
  type SectionView,
} from '../../../../core/domain/map/chapter-content';
import { STEP_CONTENT, stepCount } from '../../../../core/domain/map/lesson-path';
import {
  PATH,
  type PathRecord,
  type StepInfo,
  type StepState,
} from '../../../../core/domain/map/lesson-progress';
import type { MapLesson, MapProgress } from '../../../../core/domain/map/map-progress';
import { allDone, hasPage, level, onMap, waits } from '../../../../core/domain/map/path-map';
import { CHAPTER_IC, sceneArt } from '../../art/chapter-art';
import { checkpoint, stepArt } from '../../art/checkpoints';
import { PEOPLE, person } from '../../art/core-art';
import { gameCoreIcon } from '../../art/core-icons';
import { render as renderDragon } from '../../art/dragon';
import { icon } from '../../art/icons';
import { COURSE_CONTENT, findLesson } from '../../course/course-content';
import { courseCopy } from '../../course/course.i18n';
import { ArtDirective } from '../../directives/art.directive';
import { pathText, type PathCopyKey } from '../../lesson-path.i18n';
import { translate } from '../../map.i18n';
import type { ChapterTab, OverlayState } from '../../services/map-store.service';
import { MAP_WORLD } from '../../services/map-world';

export type PathAction =
  | Readonly<{ action: 'close' | 'chplay' }>
  | Readonly<{
      action: 'step' | 'stepdone' | 'chstart' | 'start' | 'chapter' | 'course';
      id: string;
    }>
  | Readonly<{ action: 'chtab'; v: ChapterTab }>
  | Readonly<{ action: 'chsay'; key: string; src: string }>;

/** A lesson's row on the chapter's sheet and on the teaching page's Lessons tab. */
type Row = Readonly<{
  id: string;
  cls: string;
  current: 'step' | null;
  art: string;
  title: string;
  /** The language of the lesson's name where it is what is taught (a lesson of the course), else null. */
  lang: Locale | null;
  state: string;
}>;
/** The five-lesson chapters' sentences count their lessons ("Five short lessons…"); they are true of those only. */
const COUNTED = 5;
/** A sheet's header: its picture, kicker, title and the title in the other language. */
type Head = Readonly<{
  artCls: string;
  artInner: 'cp-art' | 'st-art';
  art: string;
  kicker: string;
  title: string;
  titleLang: Locale | null;
  other: string;
  otherLang: Locale;
}>;
/** What the foot of a chapter's sheet offers: Start, the next lesson, or nothing more to do. */
type ChapterFoot = Readonly<
  | { kind: 'start'; id: string }
  | { kind: 'go'; id: string; label: string }
  | { kind: 'done' }
  | { kind: 'locked' }
>;
/** A pronunciation button: the recording's path and its accessible name, or a muted mark while none is approved. */
type Say = Readonly<{ key: string; src: string | null; label: string }>;
type Word = Readonly<{
  ro: string;
  hu: string;
  note: string | null;
  img: string | null;
  alt: string;
  say: Say;
}>;
type Section = Readonly<
  | {
      type: 'video';
      ready: boolean;
      id: string;
      poster: string | null;
      mp4: string;
      webm: string | null;
      tracks: readonly Readonly<{ lang: Locale; label: string; src: string; def: '' | null }>[];
      meta: string;
      ro: string;
      hu: string;
    }
  | {
      type: 'text';
      ready: boolean;
      id: string;
      title: string | null;
      paras: readonly string[];
      bars: readonly string[];
    }
  | { type: 'figure'; ready: boolean; id: string; src: string; alt: string; caption: string | null }
  | {
      type: 'vocab' | 'examples';
      ready: boolean;
      id: string;
      items: readonly Word[];
      slots: readonly number[];
      off: Say;
    }
>;

const PHASE_KEY = {
  first: ['chPodiFirst', 'chPodiFirstPending'],
  progress: ['chPodiProgress', 'chPodiProgressPending'],
  done: ['chPodiDone', 'chPodiDonePending'],
} as const satisfies Record<string, readonly [PathCopyKey, PathCopyKey]>;
const BAR_WIDTHS = [96, 88, 92, 64] as const;
const count = (n: number): readonly number[] => Array.from({ length: n }, (_, i) => i);

/**
 * The learning path's sheets (the Phase 8 prototype's features/lesson-steps.js and features/chapter-page.js): a locked
 * chapter's sheet with its lessons, a chapter's teaching page, and a lesson's sheet.
 *
 * The teaching page is a tall sheet with two tabs: the teaching content (Podi, objectives, video, explanations,
 * illustrations, vocabulary, example sentences) and the chapter's lessons. Anything not approved is drawn as a
 * placeholder that says so. Romanian leads, Hungarian follows; explanations are in the interface language. The video
 * is the browser's own player: it never starts by itself and loads nothing until it is played. Pronunciation is a
 * human recording on the audio engine's voice channel; nothing is synthesised. The page awards nothing.
 *
 * Tabs switch without drawing the page again, so a playing video keeps its place. The arrow keys move between the
 * tabs; Escape and the Tab key are the lesson overlay's (the dialog they share).
 */
@Component({
  selector: 'pod-path-overlay',
  imports: [ArtDirective],
  templateUrl: './path-overlay.component.html',
  host: {
    style: 'display: contents',
    '(document:keydown)': 'onKey($event)',
    '(click)': 'onClick($event)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PathOverlayComponent {
  readonly lang = input.required<AccountLocale>();
  /** The chapters' names and teaching content, marked with their language while the interface is in another. */
  protected readonly contentLang = computed(() => contentLangAttr(this.lang()));
  readonly state = input.required<OverlayState | null>();
  readonly lessons = input.required<readonly MapLesson[]>();
  readonly progress = input.required<MapProgress>();
  /** The learning path's record: which lessons are done, which chapters were started. */
  readonly rec = input.required<PathRecord>();
  /** The chapters' teaching content by chapter. */
  readonly content = input.required<Readonly<Record<string, ChapterContent>>>();
  /** The form of Podi the learner has seen. */
  readonly podiStage = input.required<number>();
  /** The key of the pronunciation button whose recording plays now. */
  readonly saying = input<string | null>(null);
  readonly act = output<PathAction>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #ws = inject(MAP_WORLD);
  readonly #courses = inject(COURSE_CONTENT);

  protected readonly t = (key: Parameters<typeof translate>[1], ...args: (string | number)[]) =>
    translate(this.lang(), key, ...args);
  protected readonly pt = (key: PathCopyKey, ...args: (string | number)[]) =>
    pathText(this.lang(), key, ...args);
  /** The shared core's icons, as the world screens show them (the sheets), and the page's own. */
  protected readonly icons = {
    x: gameCoreIcon('x'),
    lock: gameCoreIcon('lock'),
    check: gameCoreIcon('check'),
    arrow: gameCoreIcon('arrow'),
    clock: gameCoreIcon('clock'),
    xp: gameCoreIcon('xp'),
    close: icon('x'),
    book: icon('book'),
    next: icon('arrow'),
    sparkle: icon('sparkle'),
    speaker: icon('speaker'),
    words: icon('words'),
    dialog: icon('dialog'),
    ...CHAPTER_IC,
  };
  protected readonly presenter = person(PEOPLE.ana, { bust: true });
  protected readonly scene = sceneArt();
  protected readonly wordScene = sceneArt('word');

  /** The overlay's drawing, as a one-item list keyed by its count: each drawing builds the overlay afresh. */
  protected readonly draws = computed(() => [{ draw: this.state()?.draw ?? 0 }]);

  #lesson(key: string): MapLesson | undefined {
    return this.lessons().find((l) => l.key === key);
  }
  /** The chapter's checkpoint as the map draws it: open, with its progress beads, while its lessons are under way. */
  #checkpoint(l: MapLesson): string {
    const { status, tier } = this.progress(),
      rec = this.rec(),
      cs = status[l.key] ?? 'locked';
    return cs === 'current' && onMap(this.#ws, l.key) && !waits(rec, status, l.key)
      ? checkpoint(l, 'open', tier, PATH.progress(rec, status, l.key))
      : checkpoint(l, cs, tier);
  }
  /** A lesson of the course by its place on the path: its terms as they are taught and as they are explained. */
  #course(id: string) {
    const c = STEP_CONTENT[id],
      found = c?.kind === 'course' ? findLesson(this.#courses.packs, c.lesson) : null;
    if (!found || c?.kind !== 'course') return null;
    const { target, familiar } = found.pack.langs,
      terms = found.lesson.terms.flatMap((t) => found.pack.terms.find((x) => x.id === t) ?? []);
    return {
      closes: c.closes,
      target,
      familiar,
      minutes: found.lesson.minutes ?? null,
      words: terms.map((t) => ({ id: t.id, word: t.text[target], meaning: t.text[familiar] })),
      name: terms.map((t) => t.text[target]).join(' · '),
      other: terms.map((t) => t.text[familiar]).join(' · '),
    };
  }
  /**
   * A lesson's name: the chapter's own lesson has one, a lesson of the course is named by the words it teaches (in
   * the language taught), and the others wait for their content.
   */
  #stepName(id: string): Readonly<{ text: string; lang: Locale | null }> {
    const c = STEP_CONTENT[id],
      les = c?.kind === 'lesson' ? this.#lesson(c.lesson) : undefined,
      course = this.#course(id);
    if (course) return { text: course.name, lang: course.target };
    return {
      text: les ? labelText(les.title, this.lang()) : this.pt('stepPendingTitle'),
      lang: null,
    };
  }
  /** The sentences about a chapter's lessons: the prototype's where they are true (five lessons), else count-free. */
  #lessonsCopy(key: string): Readonly<{ lead: string; allDone: string; intro: string }> {
    const own = courseCopy[this.lang()];
    return stepCount(key) === COUNTED
      ? {
          lead: this.pt('catIntro'),
          allDone: this.pt('stepsAllDone'),
          intro: this.pt('chLessonsIntro'),
        }
      : { lead: own.lessonsLead, allDone: own.lessonsAllDone, intro: own.lessonsIntro };
  }
  /** The chapter's lessons as rows. */
  #rows(l: MapLesson, list: readonly StepInfo[]): readonly Row[] {
    const mint = allDone(this.rec(), this.progress().status, l.key);
    return list.map((s) => ({
      id: s.id,
      cls: `st-row is-${s.st}`,
      current: s.st === 'current' ? 'step' : null,
      art: stepArt(s.n, s.st, {
        cat: l.number,
        uid: `r${l.key}`,
        level: level(l.key, s.n),
        mint,
      }),
      title: `${String(s.n)} · ${this.#stepName(s.id).text}`,
      lang: this.#stepName(s.id).lang,
      state: this.t(s.st),
    }));
  }
  #other(): Locale {
    return otherLocale(this.lang());
  }
  /** The chapter's kicker: "1. fejezet · 2/5 lecke". */
  #chapterKicker(l: MapLesson, done: number, total: number): string {
    return `${this.pt('chapterN', l.number)} · ${this.pt('stepsOf', done, total)}`;
  }

  /** A chapter still locked: its sheet with its lessons (lesson-steps.js catSheet()). */
  protected readonly cat = computed(() => {
    const st = this.state();
    if (st?.overlay.type !== 'cat') return null;
    const l = this.#lesson(st.overlay.id);
    if (!l) return null;
    const status = this.progress().status,
      rec = this.rec(),
      cs = status[l.key] ?? 'locked',
      pr = PATH.progress(rec, status, l.key),
      list = PATH.steps(rec, status, l.key),
      nx = list.find((s) => s.st === 'current');
    const head: Head = {
      artCls: `sheet-art cp cp-${cs === 'current' ? 'open' : cs}`,
      artInner: 'cp-art',
      art: this.#checkpoint(l),
      kicker: this.#chapterKicker(l, pr.done, pr.total),
      title: contentLabel(l.title, this.lang()).text,
      titleLang: contentLabel(l.title, this.lang()).lang,
      other: l.title[this.#other()],
      otherLang: this.#other(),
    };
    const foot: ChapterFoot =
      cs === 'locked'
        ? { kind: 'locked' }
        : nx
          ? { kind: 'go', id: nx.id, label: this.pt('stepGo', nx.n) }
          : { kind: 'done' };
    return {
      enter: st.enter,
      cls: `pod-sheet sheet-${cs} st-sheet`,
      head,
      copy: this.#lessonsCopy(l.key),
      rows: this.#rows(l, list),
      foot,
    };
  });

  /** A lesson's sheet (lesson-steps.js stepSheet()). */
  protected readonly step = computed(() => {
    const st = this.state();
    if (st?.overlay.type !== 'step') return null;
    const id = st.overlay.id,
      p = PATH.parse(id),
      l = p ? this.#lesson(p.cat) : undefined;
    if (!p || !l) return null;
    const status = this.progress().status,
      rec = this.rec(),
      s: StepState = PATH.stepState(rec, status, id),
      content = STEP_CONTENT[id] ?? { kind: 'pending' },
      les = content.kind === 'lesson' ? this.#lesson(content.lesson) : undefined,
      course = this.#course(id),
      name = this.#stepName(id);
    const head: Head = {
      artCls: `sheet-art st st-${s}`,
      artInner: 'st-art',
      art: stepArt(p.n, s, {
        cat: l.number,
        uid: 's',
        level: level(p.cat, p.n),
        mint: allDone(rec, status, p.cat),
      }),
      // shown as 1–5 within the chapter; the ids stay l1.1 … l1.5
      kicker: `${this.pt('stepLbl', p.n)} · ${this.t(s)}`,
      title: name.text,
      titleLang: course ? course.target : les ? contentLabel(les.title, this.lang()).lang : null,
      other: course ? course.other : les ? les.title[this.#other()] : '',
      otherLang: course ? course.familiar : this.#other(),
    };
    return {
      enter: st.enter,
      id,
      cls: `pod-sheet sheet-${s} st-sheet`,
      head,
      // revision: the chapter's teaching content stays one tap away from each of its lessons
      chapter: hasPage(p.cat) && PATH.chapterState(rec, status, p.cat) !== 'locked' ? p.cat : null,
      lesson: les
        ? {
            id: les.key,
            words: les.words,
            minutes: this.t('minutes', les.minutes),
            reward: this.t('reward', s === 'done' ? 5 : 30),
            start: s === 'done' ? this.t('replay') : this.t('start'),
          }
        : null,
      // A lesson of the course: what it teaches and how long it takes. Only a chapter's closing lesson has a
      // reward, the chapter's own (30 XP the first time, 5 for a replay); the lessons before it have none.
      course: course
        ? {
            intro: courseCopy[this.lang()].sheetIntro,
            closing: course.closes ? this.pt('stepCoreIntro') : null,
            target: course.target,
            familiar: course.familiar,
            words: course.words,
            minutes: course.minutes === null ? null : this.t('minutes', course.minutes),
            reward: course.closes ? this.t('reward', s === 'done' ? 5 : 30) : null,
            start: s === 'done' ? this.t('replay') : this.t('start'),
          }
        : null,
      state: s,
      lockHint: waits(rec, status, p.cat)
        ? this.pt('chStepLocked')
        : status[p.cat] === 'locked' || p.n === 1
          ? this.t('lockedHint')
          : this.pt('stepLockedHint', p.n - 1),
    };
  });

  /** A chapter's teaching page (lesson-steps.js chapterSheet(), chapter-page.js html()). */
  protected readonly chapter = computed(() => {
    const st = this.state();
    if (st?.overlay.type !== 'chapter') return null;
    const l = this.#lesson(st.overlay.id);
    if (!l) return null;
    const lang = this.lang(),
      status = this.progress().status,
      rec = this.rec(),
      cs = status[l.key] ?? 'locked',
      pr = PATH.progress(rec, status, l.key),
      list = PATH.steps(rec, status, l.key),
      state = PATH.chapterState(rec, status, l.key),
      nx = list.find((s) => s.st === 'current'),
      view = chapterView(this.content()[l.key]),
      teach = (st.overlay.tab ?? (state === 'open' ? 'teach' : 'lessons')) !== 'lessons';
    // Podi speaks to the chapter's real state (first visit, under way, finished), and says so when the material is not
    // there yet
    const phase = cs === 'done' ? 'done' : pr.done > 0 ? 'progress' : 'first';
    const head: Head = {
      artCls: `sheet-art cp cp-${state === 'open' ? 'current' : cs === 'current' ? 'open' : cs}`,
      artInner: 'cp-art',
      art: this.#checkpoint(l),
      kicker: this.#chapterKicker(l, pr.done, pr.total),
      title: contentLabel(l.title, lang).text,
      titleLang: contentLabel(l.title, lang).lang,
      other: l.title[this.#other()],
      otherLang: this.#other(),
    };
    const foot: ChapterFoot =
      state === 'open'
        ? { kind: 'start', id: l.key }
        : nx
          ? { kind: 'go', id: nx.id, label: this.pt('stepGo', nx.n) }
          : { kind: 'done' };
    const tab = (k: ChapterTab, on: boolean) =>
      ({ selected: on ? 'true' : 'false', tabindex: on ? '0' : '-1', k }) as const;
    return {
      enter: st.enter,
      id: l.key,
      cls: `pod-sheet st-sheet ch-sheet sheet-${state}`,
      head,
      teach,
      tabTeach: tab('teach', teach),
      tabLessons: tab('lessons', !teach),
      count: `${String(pr.done)}/${String(pr.total)}`,
      preview: view.approved
        ? null
        : this.pt('chPreviewNote', view.counts.ready, view.counts.total),
      podiCls: `ch-podi is-${phase}`,
      podi: renderDragon({
        stage: this.podiStage(),
        size: 66,
        anim: phase === 'done' ? 'celebrate' : 'wave',
        mood: 'happy',
      }),
      podiSay: this.pt(PHASE_KEY[phase][view.counts.ready ? 0 : 1], pr.done, pr.total),
      goals: {
        ready: view.objectives.ready,
        cls: `ch-card ch-goals${view.objectives.ready ? '' : ' is-pending'}`,
        items: view.objectives.items.map((it) => this.#loc(it)),
        slots: count(view.objectives.slots),
      },
      sections: view.sections.map((s, i) => this.#section(s, i)),
      copy: this.#lessonsCopy(l.key),
      rows: this.#rows(l, list),
      foot,
    };
  });

  /** The text in the content's language (Hungarian, then Romanian, when one is missing). */
  #loc(o: Bilingual | undefined): string {
    return o ? o[contentLocale(this.lang())] || o.hu || o.ro : '';
  }
  #say(key: string, it: ChapterItem | null): Say {
    return it?.audio
      ? { key, src: it.audio, label: this.pt('chSay', it.ro) }
      : { key, src: null, label: this.pt('chSayPending') };
  }
  #words(s: SectionView & { type: 'vocab' | 'examples' }, at: number): readonly Word[] {
    if (!s.ready) return [];
    return (s.items ?? []).map((it, i) => ({
      ro: it.ro,
      hu: it.hu,
      note: it.note ? this.#loc(it.note) : null,
      img: it.img ?? null,
      alt: this.#loc(it.alt),
      say: this.#say(`${String(at)}.${String(i)}`, it),
    }));
  }
  /** One section of the teaching content, ready to draw; what is not approved carries only its placeholder's size. */
  #section(s: SectionView, at: number): Section {
    const lang = contentLocale(this.lang()),
      { ready } = s;
    switch (s.type) {
      case 'video': {
        const duration = s.duration ?? 0;
        return {
          type: 'video',
          ready,
          id: `ch-vid-${s.id}`,
          poster: s.poster ?? null,
          mp4: s.src?.mp4 ?? '',
          webm: s.src?.webm ?? null,
          tracks: (['hu', 'ro'] as const).map((k) => ({
            lang: k,
            label: k === 'hu' ? 'Magyar' : 'Română',
            src: s.captions?.[k] ?? '',
            def: k === lang ? '' : null,
          })),
          meta:
            this.pt('chCaptions') +
            (duration
              ? ` · ${String(Math.floor(duration / 60))}:${String(Math.round(duration % 60)).padStart(2, '0')}`
              : ''),
          ro: s.transcript?.ro ?? '',
          hu: s.transcript?.hu ?? '',
        };
      }
      case 'text':
        return {
          type: 'text',
          ready,
          id: s.id,
          title: ready && s.title ? this.#loc(s.title) : null,
          paras: ready ? (s.body?.[lang] ?? s.body?.hu ?? []) : [],
          bars: count(s.slots * 2).map(
            (i) => `width:${String(BAR_WIDTHS[i % BAR_WIDTHS.length] ?? 96)}%`,
          ),
        };
      case 'figure':
        return {
          type: 'figure',
          ready,
          id: s.id,
          src: s.src ?? '',
          alt: this.#loc(s.alt),
          caption: s.caption ? this.#loc(s.caption) : null,
        };
      case 'vocab':
      case 'examples':
        return {
          type: s.type,
          ready,
          id: s.id,
          items: this.#words(s, at),
          slots: count(s.slots),
          off: this.#say('', null),
        };
    }
  }

  /** A press on the backdrop around a sheet closes it (Escape does the same from the keyboard). */
  protected onClick(e: MouseEvent): void {
    if (e.target instanceof Element && e.target.classList.contains('pod-backdrop'))
      this.act.emit({ action: 'close' });
  }

  /** A tab was chosen: the other panel shows; leaving the teaching content pauses its video and its recording. */
  protected tab(v: ChapterTab): void {
    const sheet = this.#host.ownerDocument.querySelector<HTMLElement>('#pod-overlay .ch-sheet');
    if (v !== 'teach')
      sheet?.querySelectorAll('video').forEach((video) => {
        video.pause();
      });
    this.act.emit({ action: 'chtab', v });
    if (sheet) sheet.scrollTop = 0;
  }

  /** A pronunciation button: the page's video pauses, and the recording plays (or stops, pressed again). */
  protected say(s: Say): void {
    if (!s.src) return;
    this.#host.ownerDocument
      .querySelectorAll<HTMLVideoElement>('#pod-overlay .ch-sheet video')
      .forEach((video) => {
        video.pause();
      });
    this.act.emit({ action: 'chsay', key: s.key, src: s.src });
  }

  /** The video goes full screen (where the browser allows it). */
  protected full(id: string): void {
    type Fullscreen = HTMLVideoElement & {
      webkitRequestFullscreen?: () => Promise<void> | undefined;
      webkitEnterFullscreen?: () => void;
    };
    const video = this.#host.ownerDocument.getElementById(id) as Fullscreen | null;
    if (!video) return;
    try {
      if (typeof video.requestFullscreen === 'function')
        video.requestFullscreen().catch(() => undefined);
      else if (video.webkitRequestFullscreen)
        video.webkitRequestFullscreen()?.catch(() => undefined);
      else video.webkitEnterFullscreen?.();
    } catch {
      /* not allowed here */
    }
  }

  /** Tabs: the arrow keys move between them (the tab pattern); Tab then goes into the panel. */
  protected onKey(e: KeyboardEvent): void {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const tab = e.target instanceof Element ? e.target.closest<HTMLElement>('.ch-tab') : null,
      c = this.chapter();
    if (!tab || !c) return;
    const other: ChapterTab = c.teach ? 'lessons' : 'teach';
    e.preventDefault();
    this.tab(other);
    tab.parentElement?.querySelector<HTMLElement>(`.ch-tab[data-v="${other}"]`)?.focus();
  }
}
