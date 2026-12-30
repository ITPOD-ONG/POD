import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  output,
  type Signal,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import {
  DIACRITIC_KEYS,
  gapped,
  isPhrase,
  type Gapped,
} from '../../../../core/domain/course/answers';
import { markOf, type StepOrigin } from '../../../../core/domain/course/session';
import type { ExerciseKind, Sentence, Term } from '../../../../core/domain/course/types';
import type { AccountLocale } from '../../../../core/domain/locale';
import { gameCoreIcon } from '../../art/core-icons';
import { ArtDirective } from '../../directives/art.directive';
import { PracticePodiComponent, type PodiMood } from '../../practice/podi/practice-podi.component';
import { CourseSessionService } from '../course-session.service';
import { CourseVoiceService, OWN_TAKE, type VoiceProblem } from '../course-voice';
import { artName, courseCopy, fillCopy, IN_LANG, type CourseCopy } from '../course.i18n';
import { BuildWordComponent, type BuildResult } from '../exercises/build-word.component';
import {
  artOf,
  CourseListenComponent,
  CourseSceneComponent,
  CourseWordComponent,
  type ExerciseContext,
  type StepArt,
} from '../exercises/course-parts';
import { FitsComponent } from '../exercises/fits.component';
import { IntroCardComponent } from '../exercises/intro-card.component';
import { MatchPairsComponent, type PairResult } from '../exercises/match-pairs.component';
import { MissingLetterComponent, type LetterResult } from '../exercises/missing-letter.component';
import { PickImageComponent } from '../exercises/pick-image.component';
import { CourseSentenceComponent, PickWordComponent } from '../exercises/pick-word.component';
import { PronounceComponent } from '../exercises/pronounce.component';
import { StoryComponent, type StoryAnswer } from '../exercises/story.component';
import { WriteWordComponent, type WriteResult } from '../exercises/write-word.component';

/** The sound an answer asks for. The page plays it, with the map's own answer sounds. */
export type CourseSound = 'correct' | 'retry';
/** What a finished lesson hands over: its baseline answers and how many were right at the first attempt. */
export type CourseResult = Readonly<{ first: number; total: number }>;

type Tone = 'ok' | 'retry' | 'note';
/** What kind of step this is beside the answers counted: said on a small label, never added to the counter. */
type Chip = Readonly<{
  kind: 'new' | 'review' | 'guided' | 'speak' | 'extra' | 'recall';
  text: string;
}>;
/** What the lesson says about an answer; `term`: the expression it shows as the answer, with its listen button. */
type Feedback = Readonly<{ serial: number; tone: Tone; text: string; term: Term | null }>;
/** An exercise with something to check: the lesson's footer holds its Check button. */
type Checker = Readonly<{ canCheck: Signal<boolean>; over: Signal<boolean>; check: () => void }>;
/** Everything one step shows, read from that one step: nothing of another step can be among it. */
type StepView = Readonly<{
  uid: number;
  kind: ExerciseKind;
  origin: StepOrigin;
  stage: number;
  /** The term asked about (a match and a story ask about several: null). */
  term: Term | null;
  /** The terms offered, in display order (a match: its words). */
  options: readonly Term[];
  /** A match's illustrations in their own order; a story's situations in the order they happen. */
  pictures: readonly Term[];
  /** The letters offered: a missing letter's keys, a built word's tiles. */
  keys: readonly string[];
  gap: Gapped | null;
  sentence: Sentence | null;
  /** The word a substitution starts from. */
  from: Term | null;
  /** The answer already given for the term (a lesson taken up again), else undefined. */
  mark: boolean | undefined;
  /** The situation each term is shown in, in this step. */
  art: StepArt;
  /** The one situation the step shows large. */
  scene: string;
  /** A card's further situations. */
  also: readonly string[];
  /** "Does it fit?": whether the word belongs in the situation shown, and what is said there. */
  fits: boolean;
  said: Term | null;
  ask: string;
  chip: Chip | null;
  /** What Podi says on a card, if anything. */
  line: string;
}>;

/** The share of right first answers from which the summary says "excellent" and "well done". */
const BAND_HIGH = 90,
  BAND_MID = 60;

/**
 * A lesson of the course, full screen over the map (Phase 10, D-061; its look and flow redone in Phase 10.1). It
 * draws whichever step the session is at with the exercise component of that step's kind, says what the learner's
 * answer was, and ends with the lesson's score. It is the same for every chapter: it reads a pack and knows no word
 * of any.
 *
 * The session and its rules are CourseSessionService's (core/domain/course/); the recordings CourseVoiceService's.
 * The layer gives no reward: when the lesson is finished it hands the score to the page, and the map decides.
 *
 * Sound (Phase 10.1). The layer starts a recording in exactly one place: when a card or a listening exercise
 * appears, through `voice.auto()`, which lets each exercise have that once. Every other recording is one the
 * learner asked for with a listen button. An answer starts no recording, right or wrong: the answer is shown with a
 * listen button instead. Whatever sounds is stopped when the step changes, when an answer is given, when the
 * microphone opens, when the sound is switched off, and when the lesson closes or is left.
 *
 * The counter (Phase 10.1) is the session's: baseline answers given out of the lesson's baseline answers, so its
 * second number never moves. Cards, speaking practice and reviews are named by a label on the step.
 *
 * Unencapsulated like the page it lies on: it is drawn with the map's own lesson classes, and its `cl-` classes are
 * shared with the exercise components.
 */
@Component({
  selector: 'pod-course-layer',
  imports: [
    ArtDirective,
    BuildWordComponent,
    CourseListenComponent,
    CourseSceneComponent,
    CourseSentenceComponent,
    CourseWordComponent,
    FitsComponent,
    IntroCardComponent,
    MatchPairsComponent,
    MissingLetterComponent,
    PickImageComponent,
    PickWordComponent,
    PracticePodiComponent,
    PronounceComponent,
    StoryComponent,
    WriteWordComponent,
  ],
  templateUrl: './course-layer.component.html',
  // In this order: the last one holds the rules for screen sizes, calm mode and reduced motion.
  styleUrls: [
    './course-layer.component.css',
    './course-parts.css',
    './course-scene.css',
    './course-exercises.css',
    './course-spell.css',
    './course-board.css',
    './course-speak.css',
    './course-summary.css',
    './course-adapt.css',
  ],
  encapsulation: ViewEncapsulation.None,
  providers: [CourseVoiceService],
  host: { style: 'display: contents', '(document:keydown.escape)': 'escape($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseLayerComponent {
  /** The lesson to play, by its id in the course pack. */
  readonly lesson = input.required<string>();
  /** The interface language. What is taught and what it means follow the pack, never this. */
  readonly lang = input.required<AccountLocale>();
  /** Podi as the learner has seen it. */
  readonly podiStage = input(0);
  /** Something of the map's lies over the lesson: it takes no input until that is gone. */
  readonly suspended = input(false);
  readonly closed = output();
  /** The lesson was played to its end and the learner went on from its summary. Once. */
  readonly finished = output<CourseResult>();
  readonly sound = output<CourseSound>();

  protected readonly course = inject(CourseSessionService);
  protected readonly voice = inject(CourseVoiceService);
  readonly #injector = inject(Injector);
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly title = viewChild<ElementRef<HTMLElement>>('title');
  private readonly onward = viewChild<ElementRef<HTMLElement>>('onward');
  /** The exercise shown, when it is one with something to check. */
  private readonly checker = viewChild<Checker>('checker');

  protected readonly closeIcon = gameCoreIcon('x');
  protected readonly toneIcon = {
    ok: 'M7 12.500l3.500 3.500L17 9',
    retry: 'M8 9.500h6a3 3 0 0 1 0 6H9.500M10.500 7 8 9.500l2.500 2.500',
    note: 'M12 7v6.500M12 17v.010',
  } as const;

  protected readonly copy = computed((): CourseCopy => courseCopy[this.lang()]);
  protected readonly ctx = computed((): ExerciseContext | null => {
    const pack = this.course.pack(),
      lang = this.lang();
    return pack
      ? {
          target: pack.langs.target,
          familiar: pack.langs.familiar,
          copy: this.copy(),
          artName: (art) => artName(lang, art),
          podi: this.podiStage(),
        }
      : null;
  });
  /** The lesson's terms: its name on the page, and the summary's list. */
  protected readonly terms = computed((): readonly Term[] =>
    (this.course.lesson()?.terms ?? []).flatMap((id) => this.course.term(id) ?? []),
  );
  protected readonly name = computed(() => {
    const target = this.course.pack()?.langs.target;
    return target
      ? this.terms()
          .map((t) => t.text[target])
          .join(' · ')
      : '';
  });

  /** The step shown has finished its own interaction (pairs all made, the word whole, the story told, …). */
  readonly #settled = signal<number | null>(null);
  readonly #feedback = signal<Feedback | null>(null);
  /** The listening step whose word the learner asked to see, because its recording cannot be heard. */
  readonly #wordShown = signal<number | null>(null);
  readonly #mood = signal<PodiMood>('think');
  /** The note that the lesson was taken up again, until the learner goes on. */
  protected readonly resumedNote = signal(false);
  #serial = 0;
  #shown: number | null | undefined;
  #handed = false;
  /** The term whose recording the learner last asked for. */
  #asked: Term | null = null;

  protected readonly view = computed((): StepView | null => {
    const step = this.course.step(),
      session = this.course.session(),
      pack = this.course.pack(),
      lesson = this.course.lesson();
    if (!step || !session || !pack || !lesson) return null;
    const spec = step.spec,
      copy = this.copy(),
      term = (id: string): Term | null => this.course.term(id) ?? null,
      terms = (ids: readonly string[]): Term[] => ids.flatMap((id) => term(id) ?? []),
      several = spec.kind === 'match' || spec.kind === 'story',
      asked = several ? null : term(spec.term),
      // "Does it fit?" shows a situation of `scene`, which may be another term's.
      shown = spec.kind === 'fits' ? term(spec.scene) : asked,
      target = pack.langs.target,
      inLang = IN_LANG[this.lang()][target];
    const ask: Record<ExerciseKind, string> = {
      intro: step.origin === 'guided' ? copy.introGuided : fillCopy(copy.intro, inLang),
      'listen-image': copy.listenImage,
      'read-image': copy.readImage,
      'image-word': copy.imageWord,
      match: copy.match,
      'missing-letter': copy.missingLetter,
      'write-word': fillCopy(copy.writeWord, inLang),
      'missing-word': copy.missingWord,
      substitute: copy.substitute,
      pronounce: copy.pronounce,
      fits: copy.fits,
      'build-word': asked && isPhrase(asked.text[target]) ? copy.buildPhrase : copy.buildWord,
      dialogue: copy.dialogue,
      story: copy.story,
    };
    const chip: Chip | null =
      step.origin === 'review'
        ? { kind: 'review', text: copy.review }
        : step.origin === 'guided'
          ? { kind: 'guided', text: copy.guided }
          : spec.kind === 'intro'
            ? { kind: 'new', text: copy.chipNew }
            : spec.kind === 'pronounce'
              ? { kind: 'speak', text: copy.chipSpeak }
              : step.baseline
                ? null
                : // a term of an earlier lesson, brought back before the new ones: practice, outside the score
                  asked && !lesson.terms.includes(asked.id)
                  ? { kind: 'recall', text: copy.chipRecall }
                  : { kind: 'extra', text: copy.extra };
    return {
      uid: step.uid,
      kind: spec.kind,
      origin: step.origin,
      stage: spec.stage,
      term: asked,
      options: terms(step.options),
      pictures: spec.kind === 'match' ? terms(step.second) : several ? terms(spec.terms) : [],
      keys: spec.kind === 'missing-letter' || spec.kind === 'build-word' ? step.second : [],
      gap: spec.kind === 'missing-letter' && asked ? gapped(asked.text[target], spec.at) : null,
      sentence:
        spec.kind === 'missing-word' || spec.kind === 'substitute'
          ? (lesson.sentences?.find((s) => s.id === spec.sentence) ?? null)
          : null,
      from: spec.kind === 'substitute' ? term(spec.from) : null,
      mark: asked ? markOf(session, step, asked.id) : undefined,
      art: step.art,
      scene: shown ? artOf(step.art, shown) : '',
      also: step.also,
      fits: spec.kind === 'fits' && spec.scene === spec.term,
      said: shown,
      ask: ask[spec.kind],
      chip,
      line:
        spec.kind !== 'intro'
          ? ''
          : step.origin === 'guided'
            ? copy.guidedLine
            : // the lesson's first card, whatever was brought back before it
              session.steps.find((x) => x.origin === 'plan' && x.spec.kind === 'intro')?.uid ===
                step.uid
              ? fillCopy(copy.welcome, lesson.terms.length)
              : '',
    };
  });
  /** The step as a one-item list keyed by its number: a new step builds its exercise afresh, with no state kept. */
  protected readonly views = computed(() => {
    const v = this.view();
    return v ? [v] : [];
  });

  /** The speaking stage the learner has done (a take, or the word said aloud), by its step. */
  readonly #spoken = signal<number | null>(null);
  protected readonly canGoOn = computed(() => {
    const v = this.view();
    if (!v) return false;
    switch (v.kind) {
      case 'intro':
        return true;
      case 'pronounce':
        return this.#spoken() === v.uid;
      case 'match':
      case 'story':
      case 'missing-letter':
      case 'build-word':
      case 'write-word':
        return this.#settled() === v.uid && this.course.answered();
      default:
        return this.course.answered();
    }
  });
  /** The exercise's Check, while it has something left to check: the footer shows it in place of the way on. */
  protected readonly checking = computed((): Checker | null => {
    const checker = this.checker();
    return checker && !checker.over() ? checker : null;
  });
  /** Why the way on is closed, said under it, for the one step that is not an answer: the speaking stage. */
  protected readonly waitNote = computed(() =>
    this.view()?.kind === 'pronounce' && !this.canGoOn() ? this.copy().sayFirst : '',
  );
  protected readonly wordShown = computed(() => this.#wordShown() === this.view()?.uid);
  /** The recording of the step's term sounds now. */
  protected readonly playing = computed(() => {
    const term = this.view()?.term;
    return !!term && this.voice.playing() === term.id;
  });
  protected readonly takePlaying = computed(() => this.voice.playing() === OWN_TAKE);
  /** A listening exercise whose recording cannot be heard offers the written word instead (D-012). */
  protected readonly offerWord = computed(() => {
    const v = this.view();
    return (
      v?.kind === 'listen-image' &&
      v.mark === undefined &&
      !this.wordShown() &&
      (this.voice.off() || this.voice.problem() !== null)
    );
  });
  /**
   * Why the recording is not heard, said where it matters: when a step begins with its recording, or when the
   * learner asked for one. A learner who keeps the sound off is not told so again after every answer.
   */
  protected readonly voiceNote = computed(() => {
    const copy = this.copy();
    switch (this.voice.problem()) {
      case 'off':
        return this.voice.off() ? copy.soundOff : '';
      case 'failed':
        return copy.soundFailed;
      case 'missing':
        return copy.soundMissing;
      default:
        return '';
    }
  });
  /** What the listen buttons show: a recording that cannot be heard is never drawn as one that can. */
  protected readonly heard = computed(
    (): VoiceProblem | null => this.voice.problem() ?? (this.voice.off() ? 'off' : null),
  );
  protected readonly lines = computed(() => {
    const f = this.#feedback();
    return f ? [f] : [];
  });
  protected readonly tone = computed(() => this.#feedback()?.tone ?? null);
  protected readonly mood = computed(() => this.#mood());
  protected readonly count = computed(() => {
    const p = this.course.progress();
    return fillCopy(this.copy().answersOf, p.done, p.total);
  });
  protected readonly percent = computed(() => {
    const p = this.course.progress();
    return p.total ? Math.round((100 * p.done) / p.total) : 0;
  });
  protected readonly summary = computed(() => {
    if (!this.course.complete()) return null;
    const s = this.course.score(),
      copy = this.copy();
    return {
      ...s,
      line: fillCopy(copy.scoreLine, s.first, s.total),
      label: fillCopy(copy.scoreLabel, s.percent),
      band:
        s.percent >= BAND_HIGH
          ? copy.bandHigh
          : s.percent >= BAND_MID
            ? copy.bandMid
            : copy.bandLow,
    };
  });

  constructor() {
    const html = inject(DOCUMENT).documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    inject(DestroyRef).onDestroy(() => {
      html.style.overflow = overflow;
      this.voice.stop();
    });
    effect(() => {
      const lesson = this.lesson();
      untracked(() => {
        this.#handed = false;
        // Another lesson numbers its steps from the start again: each has its own first hearing.
        this.voice.reset();
        this.course.open(lesson);
        this.resumedNote.set(this.course.resumed());
      });
    });
    // A new step: nothing of the last one stays (its recording, its feedback), and its own begins.
    effect(() => {
      const uid = this.course.status() === 'ready' ? (this.course.step()?.uid ?? null) : undefined;
      untracked(() => {
        if (uid === this.#shown) return;
        this.#shown = uid;
        this.voice.clear();
        this.#feedback.set(null);
        this.#settled.set(null);
        this.#spoken.set(null);
        this.#wordShown.set(null);
        this.#mood.set(uid === null ? 'party' : 'think');
        const v = this.view(),
          target = this.course.pack()?.langs.target;
        // A card and a listening exercise begin with the recording, once; nothing else ever starts one by itself.
        if (
          v?.term &&
          target &&
          (v.kind === 'intro' || (v.kind === 'listen-image' && v.mark === undefined))
        )
          this.voice.auto(v.uid, v.term, target);
        // The question takes focus, so a screen reader reads it. A step that is typed gives focus to its field
        // itself (the question is the field's own description there), and the keyboard opens at once.
        if (v?.kind !== 'write-word')
          afterNextRender(
            () => {
              (this.title() ?? this.box()).nativeElement.focus({ preventScroll: true });
            },
            { injector: this.#injector },
          );
      });
    });
    // The sound was switched off while a recording played: it stops at once.
    effect(() => {
      if (this.voice.off())
        untracked(() => {
          this.voice.stop();
        });
    });
    // Once an answered step can be left, the way on takes focus: Enter goes on, and nothing is left focused on a
    // dead control. A card and the speaking stage keep the focus where the learner put it.
    effect(() => {
      const ready = this.canGoOn(),
        kind = this.view()?.kind;
      untracked(() => {
        if (!ready || kind === 'intro' || kind === 'pronounce') return;
        afterNextRender(
          () => {
            this.onward()?.nativeElement.focus({ preventScroll: true });
          },
          { injector: this.#injector },
        );
      });
    });
  }

  /**
   * What the lesson says about an answer. With `term`, the expression is shown as the answer, with a listen button:
   * the learner may hear it; it is never played for them. Whatever recording was sounding stops, so that the
   * answer's own sound is never heard over a voice.
   */
  #say(tone: Tone, text: string, term: Term | null = null): void {
    if (tone !== 'note') this.voice.stop();
    this.#feedback.set({ serial: ++this.#serial, tone, text, term });
    this.#mood.set(tone === 'ok' ? 'cheer' : tone === 'retry' ? 'oops' : 'think');
    if (tone !== 'note') this.sound.emit(tone === 'ok' ? 'correct' : 'retry');
  }

  /** A listen button: the learner asked for the recording. Taps while it sounds change nothing. */
  protected listen(term: Term | null): void {
    const target = this.course.pack()?.langs.target;
    if (!term || !target) return;
    this.#asked = term;
    this.voice.play(term, target);
  }

  /**
   * "Turn the sound on": the learner asked, in this click. Then the recording they wanted plays: the step's own, or
   * on the summary the one whose button they pressed.
   */
  protected soundOn(): void {
    const term = this.view()?.term ?? this.#asked;
    this.voice.enable(() => {
      this.voice.clear();
      this.listen(term);
    });
  }

  protected showWord(): void {
    const uid = this.view()?.uid;
    if (uid !== undefined) this.#wordShown.set(uid);
  }

  /** An option was chosen in an exercise with one answer: judged by the term's id. */
  protected picked(id: string): void {
    const v = this.view();
    if (!v?.term || v.mark !== undefined) return;
    const correct = id === v.term.id;
    this.course.answer(v.term.id, correct);
    this.#say(correct ? 'ok' : 'retry', correct ? this.copy().right : this.copy().wrong, v.term);
  }

  /** "Does it fit?" was answered with yes or no. */
  protected fitted(yes: boolean): void {
    const v = this.view();
    if (v?.kind !== 'fits' || !v.term || v.mark !== undefined) return;
    const correct = yes === v.fits,
      copy = this.copy();
    this.course.answer(v.term.id, correct);
    // What is said in the situation is shown either way: the word asked about, or the one that belongs there.
    const lead = correct ? copy.fitsRight : yes ? copy.fitsWrongYes : copy.fitsWrongNo;
    this.#say(correct ? 'ok' : 'retry', v.fits ? lead : `${lead} ${copy.hereSay}`, v.said);
  }

  protected paired(result: PairResult): void {
    const v = this.view();
    if (v?.kind !== 'match') return;
    this.course.answer(result.term, result.correct);
    const copy = this.copy();
    if (!result.correct) {
      this.#say('retry', copy.wrongPair);
      return;
    }
    if (result.last) this.#settled.set(v.uid);
    this.#say(
      'ok',
      result.last ? copy.allPairs : copy.pairOk,
      this.course.term(result.term) ?? null,
    );
  }

  protected letterChecked(result: LetterResult): void {
    const v = this.view();
    if (v?.kind !== 'missing-letter' || !v.term) return;
    this.course.answer(v.term.id, result.correct);
    if (!result.correct) {
      this.#say('retry', this.copy().wrongLetter);
      return;
    }
    this.#settled.set(v.uid);
    this.#say('ok', this.copy().letterOk, v.term);
  }

  protected built(result: BuildResult): void {
    const v = this.view();
    if (v?.kind !== 'build-word' || !v.term) return;
    this.course.answer(v.term.id, result.correct);
    const copy = this.copy();
    if (!result.last) {
      this.#say('retry', copy.buildWrong);
      return;
    }
    this.#settled.set(v.uid);
    this.#say(
      result.correct ? 'ok' : 'retry',
      result.correct ? copy.right : copy.buildReveal,
      v.term,
    );
  }

  protected written(result: WriteResult): void {
    const v = this.view(),
      ctx = this.ctx();
    if (v?.kind !== 'write-word' || !v.term || !ctx) return;
    this.course.answer(v.term.id, result.correct);
    const copy = this.copy();
    if (result.last) {
      this.#settled.set(v.uid);
      this.#say(
        result.correct ? 'ok' : 'retry',
        result.correct ? copy.right : copy.writeReveal,
        v.term,
      );
      return;
    }
    this.#say(
      'retry',
      result.marks ? fillCopy(copy.marks, DIACRITIC_KEYS[ctx.target].join(' ')) : copy.writeRetry,
    );
  }

  /** One situation of the story was answered. */
  protected told(result: StoryAnswer): void {
    const v = this.view();
    if (v?.kind !== 'story') return;
    const correct = result.picked === result.term,
      copy = this.copy(),
      term = this.course.term(result.term) ?? null;
    this.course.answer(result.term, correct);
    if (result.last) this.#settled.set(v.uid);
    this.#say(
      correct ? 'ok' : 'retry',
      correct ? (result.last ? copy.storyDone : copy.storyNext) : copy.wrong,
      correct ? null : term,
    );
  }

  /** The microphone opened: whatever sounds stops, so that the learner records their own voice only. */
  protected recording(): void {
    this.voice.stop();
  }

  /** The learner's own take, through the lesson's one voice: started, or stopped if it is the one sounding. */
  protected hearTake(src: string): void {
    this.voice.playTake(src);
  }

  /** The speaking stage is done: the way on opens. */
  protected spoke(): void {
    const v = this.view();
    if (v?.kind === 'pronounce') this.#spoken.set(v.uid);
  }

  /** The way on: the next step. Nothing happens while the step still waits for its answer. */
  protected next(): void {
    if (this.suspended() || !this.canGoOn()) return;
    this.resumedNote.set(false);
    this.course.next();
  }

  protected startOver(): void {
    this.resumedNote.set(false);
    this.#shown = undefined;
    this.voice.reset();
    this.course.restart();
  }

  /** The summary's way on: the lesson is handed over, once, however often the button is pressed. */
  protected finish(): void {
    if (this.#handed || !this.course.complete()) return;
    this.#handed = true;
    this.voice.stop();
    this.finished.emit({ first: this.course.score().first, total: this.course.score().total });
  }

  protected escape(event: Event): void {
    if (this.suspended()) return;
    event.preventDefault();
    this.close();
  }

  protected close(): void {
    this.voice.stop();
    this.closed.emit();
  }
}
