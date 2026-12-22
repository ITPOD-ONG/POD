import { actCulori, startCulori } from './games/culori';
import type { CuloriAction, CuloriState } from './games/culori';
import { actFire, startFire } from './games/fire';
import type { FireAction, FireState } from './games/fire';
import { actMesaj, startMesaj } from './games/mesaj';
import type { MesajAction, MesajState } from './games/mesaj';
import { actPiata, startPiata } from './games/piata';
import type { PiataAction, PiataState } from './games/piata';
import { actPisica, startPisica } from './games/pisica';
import type { PisicaAction, PisicaState } from './games/pisica';
import { actRadio, startRadio } from './games/radio';
import type { RadioAction, RadioState } from './games/radio';
import { actScris, startScris } from './games/scris';
import type { ScrisAction, ScrisState } from './games/scris';
import { actSilabe, startSilabe } from './games/silabe';
import type { SilabeAction, SilabeState } from './games/silabe';
import { actTraseu, startTraseu } from './games/traseu';
import type { TraseuAction, TraseuState } from './games/traseu';
import type {
  CuloriRound,
  FireRound,
  MesajRound,
  PiataRound,
  PisicaRound,
  PracticeContext,
  PracticeRound,
  RadioRound,
  ScrisRound,
  SilabeRound,
  Step,
  StepEvent,
  TraseuRound,
} from './types';

// One round being played: the round, its game and the game's state, kept together so that a state can never be
// handed to another game's rules. This is the only place where the nine games are told apart.

export type PracticeRun =
  | Readonly<{ game: 'pisica'; round: PisicaRound; state: PisicaState }>
  | Readonly<{ game: 'fire'; round: FireRound; state: FireState }>
  | Readonly<{ game: 'traseu'; round: TraseuRound; state: TraseuState }>
  | Readonly<{ game: 'piata'; round: PiataRound; state: PiataState }>
  | Readonly<{ game: 'silabe'; round: SilabeRound; state: SilabeState }>
  | Readonly<{ game: 'culori'; round: CuloriRound; state: CuloriState }>
  | Readonly<{ game: 'radio'; round: RadioRound; state: RadioState }>
  | Readonly<{ game: 'mesaj'; round: MesajRound; state: MesajState }>
  | Readonly<{ game: 'scris'; round: ScrisRound; state: ScrisState }>;

/** What a game component reports: which game it is and what the learner did. */
export type PracticeAction =
  | Readonly<{ game: 'pisica'; action: PisicaAction }>
  | Readonly<{ game: 'fire'; action: FireAction }>
  | Readonly<{ game: 'traseu'; action: TraseuAction }>
  | Readonly<{ game: 'piata'; action: PiataAction }>
  | Readonly<{ game: 'silabe'; action: SilabeAction }>
  | Readonly<{ game: 'culori'; action: CuloriAction }>
  | Readonly<{ game: 'radio'; action: RadioAction }>
  | Readonly<{ game: 'mesaj'; action: MesajAction }>
  | Readonly<{ game: 'scris'; action: ScrisAction }>;

export type RunStep = Readonly<{ run: PracticeRun; event: StepEvent; reason?: string }>;

export function startRun(round: PracticeRound, context: PracticeContext): PracticeRun {
  switch (round.game) {
    case 'pisica':
      return { game: 'pisica', round, state: startPisica(round, context) };
    case 'fire':
      return { game: 'fire', round, state: startFire(round, context) };
    case 'traseu':
      return { game: 'traseu', round, state: startTraseu(round) };
    case 'piata':
      return { game: 'piata', round, state: startPiata(round, context) };
    case 'silabe':
      return { game: 'silabe', round, state: startSilabe(round, context) };
    case 'culori':
      return { game: 'culori', round, state: startCulori(round, context) };
    case 'radio':
      return { game: 'radio', round, state: startRadio(round, context) };
    case 'mesaj':
      return { game: 'mesaj', round, state: startMesaj(round, context) };
    case 'scris':
      return { game: 'scris', round, state: startScris(round, context) };
  }
}

const out = <S>(result: Step<S>, wrap: (state: S) => PracticeRun): RunStep =>
  result.reason === undefined
    ? { run: wrap(result.state), event: result.event }
    : { run: wrap(result.state), event: result.event, reason: result.reason };

/** Applies an action to the round. An action meant for another game changes nothing. */
export function actRun(
  run: PracticeRun,
  input: PracticeAction,
  context: Pick<PracticeContext, 'langs' | 'lexicon'>,
): RunStep {
  const none: RunStep = { run, event: 'none' };
  switch (run.game) {
    case 'pisica':
      if (input.game !== 'pisica') return none;
      return out(actPisica(run.round, run.state, input.action), (state) => ({ ...run, state }));
    case 'fire':
      if (input.game !== 'fire') return none;
      return out(actFire(run.round, run.state, input.action), (state) => ({ ...run, state }));
    case 'traseu':
      if (input.game !== 'traseu') return none;
      return out(actTraseu(run.round, run.state, input.action), (state) => ({ ...run, state }));
    case 'piata':
      if (input.game !== 'piata') return none;
      return out(actPiata(run.round, run.state, input.action), (state) => ({ ...run, state }));
    case 'silabe':
      if (input.game !== 'silabe') return none;
      return out(actSilabe(run.round, run.state, input.action, context), (state) => ({
        ...run,
        state,
      }));
    case 'culori':
      if (input.game !== 'culori') return none;
      return out(actCulori(run.round, run.state, input.action, context), (state) => ({
        ...run,
        state,
      }));
    case 'radio':
      if (input.game !== 'radio') return none;
      return out(actRadio(run.round, run.state, input.action), (state) => ({ ...run, state }));
    case 'mesaj':
      if (input.game !== 'mesaj') return none;
      return out(actMesaj(run.round, run.state, input.action, context), (state) => ({
        ...run,
        state,
      }));
    case 'scris':
      if (input.game !== 'scris') return none;
      return out(actScris(run.round, run.state, input.action, context), (state) => ({
        ...run,
        state,
      }));
  }
}
