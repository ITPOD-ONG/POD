import type { PathCopyKey } from './lesson-path.i18n';

/**
 * The learning path's interface text in English. Not the prototype's, which had Hungarian and Romanian only. Like
 * theirs, it says chapter and lesson, never step.
 */
export const en: Readonly<Record<PathCopyKey, string>> = {
  chapterN: 'Chapter {0}',
  stepLbl: 'Lesson {0}',
  stepsOf: '{0}/{1} lessons',
  stepsList: 'The lessons of the chapter',
  catIntro:
    'Five short lessons lead to the next stop. Take them in order: the next lesson always opens.',
  stepGo: 'Continue: lesson {0}',
  stepsAllDone: 'All five lessons are done.',
  stepPendingTitle: 'Lesson in preparation',
  stepPending: 'The content of this lesson is still being prepared.',
  stepPendingNote:
    'The final exercises will be added once the curriculum is approved. This prototype only shows the path and the order.',
  stepMark: 'Mark as done (prototype)',
  stepMarkNote: 'For the demonstration only: it gives no XP, planks or other rewards.',
  stepDoneNote: 'You have already completed this lesson.',
  stepCoreIntro:
    'This is the closing lesson of the chapter. Once you complete it, the next stop opens.',
  stepLockedHint: 'Unlocks after lesson {0}.',
  stepLockedToast: 'This lesson is still locked. Take them in order!',
  chTabTeach: 'Material',
  chTabLessons: 'Lessons',
  chPending: 'In preparation',
  chPreview: 'Preview',
  chPreviewNote: 'The material is prepared by the teaching team. Approved: {0}/{1} parts.',
  chPodiFirst:
    'Hi! A new chapter begins. Let’s look at the material together first, then comes the first lesson.',
  chPodiFirstPending:
    'A new chapter! Its material is still being prepared, but you can already start the first lesson.',
  chPodiProgress:
    'You are doing well: {0}/{1} lessons done. If you get stuck, you can review the material here.',
  chPodiProgressPending:
    'You are doing well: {0}/{1} lessons done. The material is still being prepared; once it is ready, you can review it here.',
  chPodiDone: 'You finished this chapter! The material stays here, you can review it any time.',
  chPodiDonePending:
    'You finished this chapter! Its material is still being prepared; once it is ready, you will find it here.',
  chGoals: 'In this chapter you will learn',
  chGoalsPending: 'The learning goals will be here soon.',
  chVideo: 'Introductory video',
  chVideoPending: 'The video is being prepared',
  chCaptions: 'Hungarian and Romanian captions',
  chFull: 'Full screen',
  chTranscript: 'Transcript',
  chExplain: 'Explanation',
  chTextPending: 'The text of the explanation is being prepared.',
  chFigurePending: 'The illustration is being prepared',
  chVocab: 'Vocabulary',
  chVocabPending: 'The word cards will come with a picture and a recording.',
  chExamples: 'Example sentences',
  chExamplesPending: 'The example sentences will come with a recording.',
  chSay: 'Listen to the pronunciation: {0}',
  chSayPending: 'The recording is being prepared',
  chSoundOff: 'Turn on the sound in the settings to hear the pronunciation.',
  chSayFailed: 'The recording could not be played just now.',
  chLessonsIntro:
    'Five practice lessons built on the chapter’s material, each a little harder. Take them in order!',
  chStart: 'Let’s begin: lesson 1',
  chStartNote: 'The material stays available here at any time.',
  chRevise: 'The chapter’s material',
  chStepLocked: 'Opens after you start the chapter’s material.',
};
