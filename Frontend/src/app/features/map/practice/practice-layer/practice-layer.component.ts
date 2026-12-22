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
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import type { AccountLocale } from '../../../../core/domain/locale';
import { firstLetter, scrisPair } from '../../../../core/domain/practice/games/scris';
import { ROUNDS_PER_SET, type PracticeSession } from '../../../../core/domain/practice/session';
import {
  fill,
  type PracticeGameId,
  type PracticeLang,
  type PracticeLangs,
} from '../../../../core/domain/practice/types';
import { gameCoreIcon } from '../../art/core-icons';
import { ArtDirective } from '../../directives/art.directive';
import { PracticeSceneComponent } from '../art/practice-scene.component';
import { CuloriGameComponent } from '../games/culori-game.component';
import { FireGameComponent } from '../games/fire-game.component';
import { MesajGameComponent } from '../games/mesaj-game.component';
import { PiataGameComponent } from '../games/piata-game.component';
import { PisicaGameComponent } from '../games/pisica-game.component';
import { RadioGameComponent } from '../games/radio-game.component';
import { ScrisGameComponent } from '../games/scris-game.component';
import { SilabeGameComponent } from '../games/silabe-game.component';
import { TraseuGameComponent } from '../games/traseu-game.component';
import { PracticePodiComponent, type PodiMood } from '../podi/practice-podi.component';
import { PRACTICE_VOICE } from '../practice-content';
import { PracticeSessionService } from '../practice-session.service';
import { practiceCopy, type PracticeCopy } from '../practice.i18n';

/** The sound a step asks for. The page plays it: Practice itself reaches no map service. */
export type PracticeSound = 'correct' | 'retry';

/**
 * A mini game, full screen over the map (Phase 9, D-044): the round in play, its feedback, the way on and, after ten
 * rounds, a neutral summary. It owns one session (PracticeSessionService) that begins when the layer opens and is
 * forgotten when it closes. It shows no XP, streak or reward and has none to give.
 *
 * Unencapsulated like the page it lies on: it is drawn with the map's own lesson classes, and its `pg-` classes are
 * shared with the nine game components.
 */
@Component({
  selector: 'pod-practice-layer',
  imports: [
    ArtDirective,
    CuloriGameComponent,
    FireGameComponent,
    MesajGameComponent,
    PiataGameComponent,
    PisicaGameComponent,
    PracticePodiComponent,
    PracticeSceneComponent,
    RadioGameComponent,
    ScrisGameComponent,
    SilabeGameComponent,
    TraseuGameComponent,
  ],
  templateUrl: './practice-layer.component.html',
  // In this order: the last one holds the rules for screen sizes, calm mode and reduced motion.
  styleUrls: [
    './practice-layer.component.css',
    './practice-parts.css',
    './practice-summary.css',
    './practice-adapt.css',
  ],
  encapsulation: ViewEncapsulation.None,
  providers: [PracticeSessionService],
  host: { style: 'display: contents', '(document:keydown.escape)': 'escape($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PracticeLayerComponent {
  readonly game = input.required<PracticeGameId>();
  /** The interface language. */
  readonly lang = input.required<AccountLocale>();
  /** What is practised and from which language: the world's, whatever the interface language. */
  readonly langs = input.required<PracticeLangs>();
  /** Podi as the learner has seen it (the route game's marker). */
  readonly podiStage = input(0);
  /** Something of the map's lies over the game: the game takes no input until it is gone. */
  readonly suspended = input(false);
  readonly closed = output();
  readonly sound = output<PracticeSound>();

  protected readonly practice = inject(PracticeSessionService);
  readonly #voice = inject(PRACTICE_VOICE);
  readonly #injector = inject(Injector);
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly title = viewChild<ElementRef<HTMLElement>>('title');
  private readonly next = viewChild<ElementRef<HTMLElement>>('next');
  private readonly said = viewChild<ElementRef<HTMLElement>>('said');
  #focused = '';

  protected readonly perSet = ROUNDS_PER_SET;
  protected readonly closeIcon = gameCoreIcon('x');
  /** The mark before a feedback line, so that its kind is not told by colour alone: a tick, a turn back, a dot. */
  protected readonly toneIcon = {
    ok: 'M7 12.5l3.500 3.500L17 9',
    retry: 'M8 9.500h6a3 3 0 0 1 0 6H9.500M10.500 7 8 9.500l2.500 2.500',
    note: 'M12 7v6.500M12 17v.010',
  } as const;
  protected readonly copy = computed((): PracticeCopy => practiceCopy[this.lang()]);
  protected readonly name = computed(() => this.copy().games[this.game()].name);
  protected readonly ask = computed(() =>
    fill(this.copy().games[this.game()].ask, this.copy().inLang[this.langs().target]),
  );
  /** Rounds of the set that are finished, the one just solved included. */
  protected readonly doneInSet = computed(() => {
    const session = this.practice.session();
    if (!session) return 0;
    return Math.min(ROUNDS_PER_SET, session.inSet + (session.phase === 'solved' ? 1 : 0));
  });
  /** The ten stepping stones of the set: crossed, the one underfoot, still ahead. */
  protected readonly steps = computed(() => {
    const done = this.doneInSet();
    const solved = this.practice.session()?.phase === 'solved' || !!this.practice.summary();
    return Array.from({ length: ROUNDS_PER_SET }, (_, index) =>
      index < done ? 'done' : index === done && !solved ? 'now' : 'ahead',
    );
  });
  /** Podi guides from beside the task, except where Podi is in the game's own picture. */
  protected readonly guide = computed(() => this.game() !== 'traseu' && this.game() !== 'radio');
  /** What Podi does: thinks along, cheers a right step, nods kindly after a slip. It never gives the answer away. */
  protected readonly mood = computed((): PodiMood => {
    const session = this.practice.session();
    if (!session) return 'idle';
    switch (this.practice.feedback()?.event) {
      case 'mistake':
        return 'oops';
      case 'progress':
      case 'solved':
        return 'cheer';
      default:
        return session.phase === 'solved' ? 'cheer' : 'think';
    }
  });
  protected readonly beat = computed(() => this.practice.feedback()?.serial ?? 0);
  protected readonly count = computed(() => {
    const session = this.practice.session();
    const at = session ? Math.min(ROUNDS_PER_SET, session.inSet + 1) : 1;
    return fill(this.copy().round, at, ROUNDS_PER_SET);
  });
  protected readonly level = computed(() =>
    fill(this.copy().level, this.practice.session()?.difficulty.level ?? 1),
  );
  protected readonly facts = computed(() => {
    const summary = this.practice.summary();
    const copy = this.copy();
    if (!summary) return [];
    return [
      fill(copy.summaryRounds, summary.rounds),
      fill(copy.summaryClean, summary.clean),
      fill(copy.summaryLevel, summary.level),
    ];
  });
  /** The feedback line: one entry, new with every action, so that a repeated message is announced again. */
  protected readonly lines = computed(() => {
    const feedback = this.practice.feedback();
    const session = this.practice.session();
    if (!feedback || !session) return [];
    const copy = this.copy();
    const template =
      feedback.event === 'solved'
        ? copy.solved
        : copy.feedback[`${session.game}.${feedback.event}.${feedback.reason ?? ''}`];
    if (!template) return [];
    const tone: 'ok' | 'retry' | 'note' =
      feedback.event === 'mistake' ? 'retry' : feedback.event === 'none' ? 'note' : 'ok';
    return [{ serial: feedback.serial, text: fill(template, ...this.#values(session)), tone }];
  });
  protected readonly tone = computed(() => this.lines()[0]?.tone ?? null);

  constructor() {
    const html = inject(DOCUMENT).documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    inject(DestroyRef).onDestroy(() => {
      html.style.overflow = overflow;
      this.#voice.stop();
      this.practice.close();
    });
    effect(() => {
      const game = this.game();
      const langs = this.langs();
      untracked(() => {
        this.practice.open(game, langs);
      });
    });
    // Focus follows the game: the task when a round or the summary appears, the way on when a round is solved.
    effect(() => {
      const session = this.practice.session();
      const key = session
        ? `${session.phase}:${String(session.completed)}:${session.run.round.id}`
        : this.practice.status();
      const solved = session?.phase === 'solved';
      untracked(() => {
        if (key === this.#focused) return;
        this.#focused = key;
        afterNextRender(
          () => {
            const target = (solved ? this.next() : this.title()) ?? this.box();
            target.nativeElement.focus({ preventScroll: true });
          },
          { injector: this.#injector },
        );
      });
    });
    // What the game answers is brought into sight: in a tall game the line lies below the fold.
    effect(() => {
      const serial = this.practice.feedback()?.serial;
      untracked(() => {
        if (serial === undefined) return;
        afterNextRender(
          () => {
            const line = this.said()?.nativeElement;
            if (typeof line?.scrollIntoView === 'function')
              line.scrollIntoView({ block: 'nearest' });
          },
          { injector: this.#injector },
        );
      });
    });
    effect(() => {
      const event = this.practice.feedback()?.event;
      untracked(() => {
        if (event === 'mistake') this.sound.emit('retry');
        else if (event === 'progress' || event === 'solved') this.sound.emit('correct');
      });
    });
  }

  protected escape(event: Event): void {
    if (this.suspended()) return;
    event.preventDefault();
    this.closed.emit();
  }

  protected retry(): void {
    this.practice.open(this.game(), this.langs());
  }

  /** What a feedback sentence names: the colour that was mixed, the place in the list, the word's first letter. */
  #values(session: PracticeSession): (string | number)[] {
    const run = session.run;
    switch (run.game) {
      case 'culori': {
        const made = run.state.made;
        const lexicon = this.practice.lexicon();
        // Named as the pots on the page are under an English interface: in the language being learnt.
        return made && lexicon ? [lexicon.paints[made][this.#paintLang()]] : [];
      }
      case 'radio':
        return [run.state.at + 1];
      case 'scris': {
        const pair = scrisPair(run.round, run.state);
        const target = this.langs().target;
        return pair ? [firstLetter(pair[target], target)] : [];
      }
      default:
        return [];
    }
  }

  /** The language a mixed colour is named in: the interface's where the content has it, else as the pots are labelled. */
  #paintLang(): PracticeLang {
    const lang = this.lang();
    return lang === 'en' ? this.langs().target : lang;
  }
}
