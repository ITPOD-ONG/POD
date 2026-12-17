import type {
  DevelopmentContentRecord,
  ExerciseRecord,
  LessonRepository,
  OptionRecord,
  WorldRecord,
} from '../repositories/LessonRepository.ts';
import type {
  ChoiceType,
  DevelopmentContent,
  Exercise,
  ExerciseOption,
  LearningWorld,
  LocalizedText,
} from '../types/developmentLesson.ts';
import { HttpError } from '../utils/httpError.ts';
import { exerciseAnswerLocale, isTextExercise } from './contentRules.ts';

export const LESSON_UNAVAILABLE_MESSAGE = 'The development lesson is not available';

// The former LocalizedTextSchema and acceptedAnswers schema trimmed their strings; the payload does the same.
const localized = (ro: string, hu: string): LocalizedText => ({ ro: ro.trim(), hu: hu.trim() });
const option = ({ key, textRo, textHu }: OptionRecord): ExerciseOption => ({
  id: key,
  text: localized(textRo, textHu),
});

/** One stored exercise in the shape the former importer produced for its type. */
export function toExercise(record: ExerciseRecord, lessonKey: string): Exercise {
  const base = {
    id: record.key,
    lessonId: lessonKey,
    instruction: localized(record.instructionRo, record.instructionHu),
    prompt: localized(record.promptRo, record.promptHu),
    feedbackCorrect: localized(record.feedbackCorrectRo, record.feedbackCorrectHu),
    feedbackIncorrect: localized(record.feedbackIncorrectRo, record.feedbackIncorrectHu),
    vocabularyIds: record.vocabularyKeys,
    ...(record.difficulty ? { difficulty: record.difficulty } : {}),
  };
  const choices = record.choices.map(option);
  const type = record.type;
  if (isTextExercise(type)) {
    const group = record.answerGroupKey ?? '';
    const locale = exerciseAnswerLocale(type);
    return {
      ...base,
      type,
      acceptedAnswerGroupId: group,
      acceptedAnswers: record.answers
        .filter((answer) => answer.groupKey === group && answer.locale === locale)
        .map(({ text }) => text.trim()),
      normalizationRule: 'unicode_casefold_trim_punctuation',
      answerPolicy: { caseSensitive: record.caseSensitive, punctuation: record.punctuation },
    };
  }
  if (type === 'ordering')
    return { ...base, type, tokens: choices, correctOrder: record.correctKeys };
  if (type === 'matching') {
    return {
      ...base,
      type,
      left: choices,
      right: record.right.map(option),
      pairs: choices.map(({ id }, index) => ({
        leftId: id,
        rightId: record.correctKeys[index] ?? '',
      })),
    };
  }
  if (type === 'listening_comprehension') {
    return {
      ...base,
      type,
      options: choices,
      correctChoiceIds: record.correctKeys,
      audioAssetId: record.audioKey ?? '',
    };
  }
  // The exercises_type CHECK leaves only the four plain choice types here.
  return {
    ...base,
    type: type as ChoiceType,
    options: choices,
    correctChoiceIds: record.correctKeys,
  };
}

function toWorld({ key, nameRo, nameHu, available, regions }: WorldRecord): LearningWorld {
  return {
    id: key,
    name: localized(nameRo, nameHu),
    available,
    regions: regions.map((region) => ({
      id: region.key,
      worldId: key,
      name: localized(region.nameRo, region.nameHu),
      unlockXp: region.unlockXp,
    })),
  };
}

/** Builds the payload, or throws 404 when no development lesson has been imported. */
export function toDevelopmentContent({
  lesson,
  worlds,
}: DevelopmentContentRecord): DevelopmentContent {
  if (!lesson?.placement) throw new HttpError(404, LESSON_UNAVAILABLE_MESSAGE);
  return {
    lesson: {
      id: lesson.key,
      version: lesson.contentVersion,
      worldId: lesson.placement.worldKey,
      regionId: lesson.placement.regionKey,
      title: localized(lesson.titleRo, lesson.titleHu),
      summary: localized(lesson.summaryRo, lesson.summaryHu),
      xpReward: lesson.placement.xpReward,
      bridgeUnits: lesson.placement.bridgeUnits,
      prerequisiteLessonIds: lesson.prerequisiteKeys,
      exercises: lesson.exercises.map((exercise) => toExercise(exercise, lesson.key)),
      illustrative: true,
    },
    worlds: worlds.map(toWorld),
  };
}

export class DevelopmentLessonService {
  readonly #repository: Pick<LessonRepository, 'findDevelopmentContent'>;

  constructor(repository: Pick<LessonRepository, 'findDevelopmentContent'>) {
    this.#repository = repository;
  }

  /** The lesson the development page plays, with the worlds its progression rules need. */
  async get(): Promise<DevelopmentContent> {
    return toDevelopmentContent(await this.#repository.findDevelopmentContent());
  }
}
