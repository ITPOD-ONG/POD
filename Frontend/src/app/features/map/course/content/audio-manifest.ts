import type { CourseLang } from '../../../../core/domain/course/types';

/*
 * The course's recordings (Phase 10, D-061; D-012: human recordings, named by stable ids in a versioned manifest).
 * Content names a recording by its id (`<term id>.<language>`); only this file knows where its file is.
 *
 * The files are the ones committed under Frontend/src/assets, used where they are and as they are named. The build
 * copies that folder to /assets (angular.json), and the service worker keeps /assets for offline use.
 *
 *   src/assets/<Pnn_Chapter>/Lectia_<nn>/<nn>_<term>.mp3
 *
 * A later chapter adds its recordings in the same shape (P02_Numerele/Lectia_01/01_unu.mp3) and lists them here.
 *
 * The older content manifest (manifest.json) names Hungarian files (01_szia.mp3 …) with Hungarian durations. Those
 * are other recordings and are not in the repository; nothing here is taken from it. The six files here are Romanian
 * by their names. Nobody has confirmed by listening that each says its term, so each is `unreviewed` until a person
 * does: the review does not change how they play, it is recorded so that the report can say what is still owed.
 */
export type RecordingReview = 'unreviewed' | 'approved';
export type Recording = Readonly<{
  id: string;
  term: string;
  /** The language spoken in the recording. A recording is only ever offered as this language. */
  lang: CourseLang;
  /** Below the assets folder, with the file's exact capitals. */
  file: string;
  review: RecordingReview;
}>;

export const AUDIO_MANIFEST_VERSION = 1;
/** Where the build puts Frontend/src/assets, relative to the app's base address. */
export const AUDIO_ROOT = 'assets/';

const P01 = 'P01_Saluturile';
const recording = (term: string, lang: CourseLang, file: string): Recording => ({
  id: `${term}.${lang}`,
  term,
  lang,
  file,
  review: 'unreviewed',
});

export const RECORDINGS: readonly Recording[] = [
  recording('P01L01T01', 'ro', `${P01}/Lectia_01/01_salut.mp3`),
  recording('P01L01T02', 'ro', `${P01}/Lectia_01/02_pa.mp3`),
  recording('P01L02T01', 'ro', `${P01}/Lectia_02/01_buna.mp3`),
  recording('P01L02T02', 'ro', `${P01}/Lectia_02/02_la_revedere.mp3`),
  recording('P01L03T01', 'ro', `${P01}/Lectia_03/01_buna_dimineata.mp3`),
  recording('P01L03T02', 'ro', `${P01}/Lectia_03/02_noapte_buna.mp3`),
];

export const recordingOf = (id: string | undefined): Recording | undefined =>
  id === undefined ? undefined : RECORDINGS.find((r) => r.id === id);
/** The recording's address relative to the app's base address; null when there is no such recording. */
export const recordingPath = (id: string | undefined): string | null => {
  const found = recordingOf(id);
  return found ? AUDIO_ROOT + found.file : null;
};
