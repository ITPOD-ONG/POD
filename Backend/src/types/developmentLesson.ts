// The payload of GET /api/v1/development-lesson: the lesson and worlds exactly as the former app handed them to
// the lesson page (src/domain/model.ts Lesson and LearningWorld). The page grades answers locally, so text
// exercises carry their accepted answers, as before.

export type LocalizedText = Readonly<{ ro: string; hu: string }>;
export type ExerciseOption = Readonly<{ id: string; text: LocalizedText }>;

type ExerciseBase = Readonly<{
  id: string;
  lessonId: string;
  instruction: LocalizedText;
  prompt: LocalizedText;
  feedbackCorrect: LocalizedText;
  feedbackIncorrect: LocalizedText;
  vocabularyIds: readonly string[];
  difficulty?: 'foundation' | 'practice' | 'challenge';
}>;

export type ChoiceType =
  'single_choice' | 'multiple_choice' | 'vocabulary_recognition' | 'contextual_dialogue';
type TextType = 'typed_answer' | 'translation_hu_ro' | 'translation_ro_hu' | 'missing_words';

export type Exercise = ExerciseBase &
  (
    | Readonly<{
        type: ChoiceType;
        options: readonly ExerciseOption[];
        correctChoiceIds: readonly string[];
      }>
    | Readonly<{
        type: 'listening_comprehension';
        options: readonly ExerciseOption[];
        correctChoiceIds: readonly string[];
        audioAssetId: string;
      }>
    | Readonly<{
        type: TextType;
        acceptedAnswerGroupId: string;
        acceptedAnswers: readonly string[];
        normalizationRule: 'unicode_casefold_trim_punctuation';
        answerPolicy: Readonly<{
          caseSensitive: boolean;
          punctuation: 'exact' | 'ignore_terminal';
        }>;
      }>
    | Readonly<{
        type: 'ordering';
        tokens: readonly ExerciseOption[];
        correctOrder: readonly string[];
      }>
    | Readonly<{
        type: 'matching';
        left: readonly ExerciseOption[];
        right: readonly ExerciseOption[];
        pairs: readonly Readonly<{ leftId: string; rightId: string }>[];
      }>
  );

export type Lesson = Readonly<{
  id: string;
  version: string;
  worldId: string;
  regionId: string;
  title: LocalizedText;
  summary: LocalizedText;
  xpReward: number;
  bridgeUnits: number;
  prerequisiteLessonIds: readonly string[];
  exercises: readonly Exercise[];
  illustrative: true;
}>;

export type Region = Readonly<{
  id: string;
  worldId: string;
  name: LocalizedText;
  unlockXp: number;
}>;
export type LearningWorld = Readonly<{
  id: string;
  name: LocalizedText;
  available: boolean;
  regions: readonly Region[];
}>;

export type DevelopmentContent = Readonly<{ lesson: Lesson; worlds: readonly LearningWorld[] }>;
