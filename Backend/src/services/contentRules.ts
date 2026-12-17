import {
  ContentValidationError,
  EVOLUTION_STAGES,
  type AcceptedAnswerRow,
  type AudioRow,
  type ConversationRow,
  type ConversationStepRow,
  type ExerciseRow,
  type LessonRow,
  type TemplateRows,
  type VocabularyRow,
  type WorldStructure,
} from '../validators/content.validator.ts';

// Cross-row content rules, ported from the former importer (src/content/importer.ts) together with the domain
// schemas it applied (ExerciseSchema in src/domain/model.ts, ConversationSchema in src/domain/conversation.ts and
// defineCompanionJourney in src/domain/companion-evolution.ts). Pure: validated rows in, a ContentBundle or a
// ContentValidationError out. Issue messages keep the former wording where the former importer had one.

export type Difficulty = 'foundation' | 'practice' | 'challenge';
export type Punctuation = 'exact' | 'ignore_terminal';
export type OptionSide = 'choice' | 'right';
export type Option = Readonly<{ key: string; textRo: string; textHu: string }>;

export type BundleExercise = ExerciseRow &
  Readonly<{
    /** Choices, tokens or left-hand items; empty for text exercises, whose choice cells are ignored. */
    choices: readonly Option[];
    /** Right-hand items of a matching exercise; empty otherwise. */
    right: readonly Option[];
    /** The correct choices, the expected token order, or the right-hand key for each left-hand item. */
    correct: readonly { side: OptionSide; key: string }[];
    vocabularyKeys: readonly string[];
    caseSensitive: boolean;
    punctuation: Punctuation;
    /** CSV row order: breaks sequence_no ties as the former stable sort did. */
    sortOrder: number;
  }>;

export type BundleConversation = ConversationRow &
  Readonly<{
    worldKey: string;
    resolvedCategory: string;
    resolvedMinDifficulty: Difficulty;
    resolvedMaxDifficulty: Difficulty;
    outfitTags: readonly string[];
    sortOrder: number;
  }>;

export type BundleStep = ConversationStepRow &
  Readonly<{
    /** Only choice steps keep their choices; other step types ignore the choice cells. */
    choices: readonly (Option & { nextStepKey: string })[];
    vocabularyKeys: readonly string[];
    resolvedAnswerLocale: 'ro' | 'hu';
    caseSensitive: boolean;
    punctuation: Punctuation;
    sortOrder: number;
  }>;

export type ContentBundle = Readonly<{
  structure: WorldStructure;
  developmentLessonKey: string;
  audioAssets: readonly AudioRow[];
  lessons: readonly (LessonRow & { prerequisiteKeys: readonly string[]; sortOrder: number })[];
  vocabulary: readonly (VocabularyRow & { sortOrder: number })[];
  exercises: readonly BundleExercise[];
  conversations: readonly BundleConversation[];
  steps: readonly BundleStep[];
  acceptedAnswers: readonly (AcceptedAnswerRow & { sortOrder: number })[];
}>;

const TEXT_TYPES: ReadonlySet<string> = new Set([
  'typed_answer',
  'translation_hu_ro',
  'translation_ro_hu',
  'missing_words',
]);
const CHOICE_TYPES: ReadonlySet<string> = new Set([
  'single_choice',
  'multiple_choice',
  'vocabulary_recognition',
  'listening_comprehension',
  'contextual_dialogue',
]);
const LEVELS: readonly Difficulty[] = ['foundation', 'practice', 'challenge'];
const CONTENT_KEY = /^[a-z][a-z0-9_]*$/;

/** Splits a `|`-separated cell; an empty cell is an empty list. */
export function list(value: string): string[] {
  return value ? value.split('|').map((part) => part.trim()) : [];
}

export type TextExerciseType =
  'typed_answer' | 'translation_hu_ro' | 'translation_ro_hu' | 'missing_words';
export const isTextExercise = (type: string): type is TextExerciseType => TEXT_TYPES.has(type);
export const exerciseAnswerLocale = (type: string): 'ro' | 'hu' =>
  type === 'translation_ro_hu' ? 'hu' : 'ro';

/** The answer policy the former importer derived from the optional cells. */
export function answerPolicy(row: {
  case_sensitive: boolean | null;
  punctuation_handling: Punctuation | null;
}): { caseSensitive: boolean; punctuation: Punctuation } {
  return {
    caseSensitive: row.case_sensitive === true,
    punctuation: row.punctuation_handling === 'exact' ? 'exact' : 'ignore_terminal',
  };
}

/** Aligned id/text lists; misaligned lists give no options, as before. */
function options(ids: string, ro: string, hu: string): Option[] {
  const keys = list(ids);
  const roValues = list(ro);
  const huValues = list(hu);
  if (keys.length !== roValues.length || roValues.length !== huValues.length) return [];
  return keys.map((key, index) => ({
    key,
    textRo: roValues[index] ?? '',
    textHu: huValues[index] ?? '',
  }));
}

const blank = (value: string) => !value.trim();
const isUnique = (values: readonly string[]) => new Set(values).size === values.length;
const isSubset = (values: readonly string[], allowed: readonly string[]) =>
  isUnique(values) && isUnique(allowed) && values.every((value) => allowed.includes(value));

function repeated(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const twice = new Set<string>();
  for (const value of values) (seen.has(value) ? twice : seen).add(value);
  return [...twice];
}

function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

export function buildContentBundle(rows: TemplateRows, structure: WorldStructure): ContentBundle {
  const issues: string[] = [];
  const issue = (message: string) => {
    issues.push(message);
  };

  const unique = (values: readonly string[], label: string) => {
    for (const value of repeated(values)) issue(`${label}: duplicate ${value}`);
  };
  unique(
    rows.lessons.map((row) => row.lesson_id),
    'lessons',
  );
  unique(
    rows.vocabulary.map((row) => row.vocabulary_id),
    'vocabulary',
  );
  unique(
    rows.exercises.map((row) => row.exercise_id),
    'exercises',
  );
  unique(
    rows.accepted_answers.map((row) => row.accepted_answer_id),
    'accepted answers',
  );
  unique(
    rows.conversations.map((row) => row.conversation_id),
    'conversations',
  );
  unique(
    rows.conversation_steps.map((row) => row.conversation_step_id),
    'conversation steps',
  );
  unique(
    rows.audio_recording_manifest.map((row) => row.audio_asset_id),
    'audio',
  );

  for (const [name, table] of Object.entries(rows)) {
    for (const row of table as readonly { is_example: boolean; review_status: string }[]) {
      if (row.is_example && row.review_status === 'approved') {
        issue(`${name}: illustrative row cannot be approved`);
      }
    }
  }

  const lessons = new Map(rows.lessons.map((row) => [row.lesson_id, row]));
  const vocabulary = new Map(rows.vocabulary.map((row) => [row.vocabulary_id, row]));
  const exercises = new Map(rows.exercises.map((row) => [row.exercise_id, row]));
  const conversations = new Map(rows.conversations.map((row) => [row.conversation_id, row]));
  const steps = new Map(rows.conversation_steps.map((row) => [row.conversation_step_id, row]));
  const audio = new Map(rows.audio_recording_manifest.map((row) => [row.audio_asset_id, row]));

  const answersFor = (
    type: 'exercise' | 'conversation_step',
    targetId: string,
    groupId: string,
    locale: 'ro' | 'hu',
  ) =>
    rows.accepted_answers.filter(
      (row) =>
        row.target_type === type &&
        row.target_id === targetId &&
        row.answer_group_id === groupId &&
        row.locale === locale,
    );
  const checkAudio = (assetId: string, type: string, targetId: string, approved: boolean) => {
    if (!assetId) return;
    const item = audio.get(assetId);
    if (
      item?.content_type !== type ||
      item.content_id !== targetId ||
      (approved && item.review_status !== 'approved')
    ) {
      issue(`${targetId}: wrong or unapproved audio reference ${assetId}`);
    }
  };

  // Lessons.
  for (const row of rows.lessons) {
    if (row.review_status === 'approved' && row.rights_status !== 'cleared') {
      issue(`lesson ${row.lesson_id}: rights not cleared`);
    }
    for (const prerequisite of list(row.prerequisite_lesson_ids)) {
      if (!lessons.has(prerequisite))
        issue(`lesson ${row.lesson_id}: missing prerequisite ${prerequisite}`);
    }
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (lessonId: string): void => {
    if (visiting.has(lessonId)) {
      issue(`lesson prerequisite cycle at ${lessonId}`);
      return;
    }
    if (visited.has(lessonId)) return;
    visiting.add(lessonId);
    const row = lessons.get(lessonId);
    if (row) for (const prerequisite of list(row.prerequisite_lesson_ids)) visit(prerequisite);
    visiting.delete(lessonId);
    visited.add(lessonId);
  };
  for (const lessonId of lessons.keys()) visit(lessonId);

  // Vocabulary.
  for (const row of rows.vocabulary) {
    if (!lessons.has(row.lesson_id)) issue(`vocabulary ${row.vocabulary_id}: missing lesson`);
    checkAudio(
      row.audio_asset_id,
      'vocabulary',
      row.vocabulary_id,
      row.review_status === 'approved',
    );
  }

  // Exercises.
  const exerciseBundles: BundleExercise[] = [];
  for (const [sortOrder, row] of rows.exercises.entries()) {
    const label = `exercise ${row.exercise_id}`;
    const type = row.exercise_type;
    if (!lessons.has(row.lesson_id)) issue(`${label}: missing lesson`);
    const ids = list(row.choice_ids);
    if (
      ids.length !== list(row.choice_texts_ro).length ||
      ids.length !== list(row.choice_texts_hu).length
    ) {
      issue(`${label}: choices misaligned`);
    }
    const expectedRule = isTextExercise(type)
      ? 'exact_normalized'
      : type === 'ordering'
        ? 'ordered_ids'
        : type === 'matching'
          ? 'matched_pairs'
          : 'selected_ids';
    if (row.evaluation_rule !== expectedRule) issue(`${label}: mismatched evaluation rule`);
    const answers = answersFor(
      'exercise',
      row.exercise_id,
      row.accepted_answer_group_id,
      exerciseAnswerLocale(type),
    );
    if (
      isTextExercise(type) &&
      (!answers.length ||
        (row.review_status === 'approved' &&
          answers.some((answer) => answer.review_status !== 'approved')))
    ) {
      issue(`${label}: missing or unapproved answers`);
    }
    const vocabularyKeys = list(row.vocabulary_ids);
    for (const vocabularyId of vocabularyKeys) {
      if (!vocabulary.has(vocabularyId)) issue(`${label}: unknown vocabulary ${vocabularyId}`);
    }
    checkAudio(row.audio_asset_id, 'exercise', row.exercise_id, row.review_status === 'approved');

    const choices = options(row.choice_ids, row.choice_texts_ro, row.choice_texts_hu);
    const right = options(row.right_ids, row.right_texts_ro, row.right_texts_hu);
    const correct = list(row.correct_choice_ids);
    if (type === 'matching' && correct.length !== choices.length)
      issue(`${label}: mismatched pairs`);
    const shape = exerciseShapeIssues(row, choices, right, correct, vocabularyKeys);
    if (shape.length) issue(`${label}: ${shape.join(', ')}`);

    const text = isTextExercise(type);
    exerciseBundles.push({
      ...row,
      choices: text ? [] : choices,
      right: type === 'matching' ? right : [],
      correct: text
        ? []
        : correct.map((key) => ({ side: type === 'matching' ? 'right' : 'choice', key })),
      vocabularyKeys,
      ...answerPolicy(row),
      sortOrder,
    });
  }

  // Accepted answers.
  for (const row of rows.accepted_answers) {
    const target =
      row.target_type === 'exercise' ? exercises.get(row.target_id) : steps.get(row.target_id);
    if (target?.accepted_answer_group_id !== row.answer_group_id) {
      issue(`accepted answer ${row.accepted_answer_id}: wrong target or answer group`);
    }
  }
  for (const [key, group] of groupBy(
    rows.accepted_answers,
    (row) => `${row.target_type}:${row.target_id}:${row.answer_group_id}:${row.locale}`,
  )) {
    if (group.filter((row) => row.is_primary).length !== 1)
      issue(`answer group ${key}: requires one primary`);
  }

  // Conversations and their steps.
  const worldKeys: ReadonlySet<string> = new Set(structure.worlds.map((world) => world.key));
  const conversationBundles: BundleConversation[] = [];
  rows.conversations.forEach((row, sortOrder) => {
    const label = `conversation ${row.conversation_id}`;
    if (steps.get(row.initial_step_id)?.conversation_id !== row.conversation_id) {
      issue(`${label}: invalid initial step`);
    }
    if (row.age_max !== null && row.age_min > row.age_max) issue(`${label}: invalid age range`);
    if (row.review_status === 'approved' && row.rights_status !== 'cleared')
      issue(`${label}: rights not cleared`);
    const worldKey =
      row.world_id ?? (row.track_id === 'example_track_professions' ? 'job' : 'ro_zero');
    if (!worldKeys.has(worldKey)) issue(`${label}: unknown world ${worldKey}`);
    conversationBundles.push({
      ...row,
      worldKey,
      resolvedCategory: row.category ?? (row.activity_id || 'general'),
      resolvedMinDifficulty: row.min_difficulty ?? 'foundation',
      resolvedMaxDifficulty: row.max_difficulty ?? 'challenge',
      outfitTags: list(row.outfit_context_tags),
      sortOrder,
    });
  });
  const stepBundles: BundleStep[] = [];
  rows.conversation_steps.forEach((row, sortOrder) => {
    const label = `step ${row.conversation_step_id}`;
    if (!conversations.has(row.conversation_id)) issue(`${label}: missing conversation`);
    const links = [
      ...list(row.choice_next_step_ids),
      row.next_step_id,
      row.incorrect_next_step_id,
    ].filter(Boolean);
    for (const link of links) {
      if (steps.get(link)?.conversation_id !== row.conversation_id)
        issue(`${label}: invalid branch ${link}`);
    }
    const ids = list(row.choice_ids);
    const next = list(row.choice_next_step_ids);
    if (
      ids.length !== list(row.choice_texts_ro).length ||
      ids.length !== list(row.choice_texts_hu).length ||
      ids.length !== next.length
    ) {
      issue(`${label}: choices misaligned`);
    }
    const vocabularyKeys = list(row.vocabulary_ids);
    for (const vocabularyId of vocabularyKeys) {
      if (!vocabulary.has(vocabularyId)) issue(`${label}: missing vocabulary`);
    }
    const answerLocale = row.answer_locale ?? 'ro';
    const answers = answersFor(
      'conversation_step',
      row.conversation_step_id,
      row.accepted_answer_group_id,
      answerLocale,
    );
    if (
      row.step_type === 'typed_answer' &&
      (!answers.length ||
        (row.review_status === 'approved' &&
          answers.some((answer) => answer.review_status !== 'approved')))
    ) {
      issue(`${label}: missing or unapproved answers`);
    }
    if (row.step_type === 'completion' && links.length) issue(`${label}: completion cannot branch`);
    if (Boolean(row.grammar_note_ro.trim()) !== Boolean(row.grammar_note_hu.trim())) {
      issue(`${label}: incomplete explanation translation`);
    }
    checkAudio(
      row.audio_asset_id,
      'conversation_step',
      row.conversation_step_id,
      row.review_status === 'approved',
    );
    const choices =
      row.step_type === 'choice'
        ? options(row.choice_ids, row.choice_texts_ro, row.choice_texts_hu).map(
            (option, index) => ({
              ...option,
              nextStepKey: next[index] ?? '',
            }),
          )
        : [];
    stepBundles.push({
      ...row,
      choices,
      vocabularyKeys,
      resolvedAnswerLocale: answerLocale,
      ...answerPolicy(row),
      sortOrder,
    });
  });
  for (const conversation of conversationBundles) {
    const owned = stepBundles.filter(
      (step) => step.conversation_id === conversation.conversation_id,
    );
    const approved =
      conversation.review_status === 'approved' &&
      conversation.rights_status === 'cleared' &&
      owned.every((step) => step.review_status === 'approved');
    const label = `conversation ${conversation.conversation_id}`;
    if (conversation.review_status === 'approved' && !approved) issue(`${label}: unapproved steps`);
    if (approved && conversation.audio_required && !owned.some((step) => step.audio_asset_id)) {
      issue(`${label}: required audio missing`);
    }
    const shape = conversationShapeIssues(conversation, owned);
    if (shape.length) issue(`${label}: ${shape.join(', ')}`);
  }

  // Audio manifest.
  const contentIndexes: Readonly<Record<string, ReadonlySet<string> | undefined>> = {
    lesson: new Set(lessons.keys()),
    vocabulary: new Set(vocabulary.keys()),
    exercise: new Set(exercises.keys()),
    conversation_step: new Set(steps.keys()),
  };
  for (const row of rows.audio_recording_manifest) {
    if (row.content_type !== 'ui' && !contentIndexes[row.content_type]?.has(row.content_id)) {
      issue(`audio ${row.audio_asset_id}: missing content target`);
    }
    if (
      row.review_status === 'approved' &&
      (row.rights_status !== 'cleared' ||
        !row.release_id.trim() ||
        row.pronunciation_review_status !== 'passed' ||
        row.technical_review_status !== 'passed')
    ) {
      issue(
        `audio ${row.audio_asset_id}: approved audio requires cleared rights and passed reviews`,
      );
    }
  }

  for (const message of structureIssues(structure, lessons)) issue(message);

  if (issues.length) throw new ContentValidationError(issues);

  // The development lesson: the first illustrative lesson with exercises, entirely illustrative.
  const developmentLesson = rows.lessons.find(
    (row) =>
      row.is_example && rows.exercises.some((exercise) => exercise.lesson_id === row.lesson_id),
  );
  if (!developmentLesson) {
    throw new ContentValidationError([
      'at least one illustrative lesson with exercises is required',
    ]);
  }
  const notIllustrative = rows.exercises.some(
    (row) =>
      row.lesson_id === developmentLesson.lesson_id &&
      (!row.is_example ||
        (isTextExercise(row.exercise_type) &&
          answersFor(
            'exercise',
            row.exercise_id,
            row.accepted_answer_group_id,
            exerciseAnswerLocale(row.exercise_type),
          ).some((answer) => !answer.is_example))),
  );
  if (notIllustrative) {
    throw new ContentValidationError([
      'development lesson and its answers must be explicitly illustrative',
    ]);
  }
  // LessonSchema applied to the development lesson only: its title and summary need real text.
  if (
    [
      developmentLesson.title_ro,
      developmentLesson.title_hu,
      developmentLesson.summary_ro,
      developmentLesson.summary_hu,
    ].some(blank)
  ) {
    throw new ContentValidationError([
      `lesson ${developmentLesson.lesson_id}: the development lesson needs a title and summary in both languages`,
    ]);
  }
  if (
    !structure.lessonPlacements.some(
      (placement) => placement.lessonKey === developmentLesson.lesson_id,
    )
  ) {
    throw new ContentValidationError([
      `lesson ${developmentLesson.lesson_id}: the development lesson needs a placement in world-structure.json`,
    ]);
  }

  return {
    structure,
    developmentLessonKey: developmentLesson.lesson_id,
    audioAssets: rows.audio_recording_manifest,
    lessons: rows.lessons.map((row, sortOrder) => ({
      ...row,
      prerequisiteKeys: list(row.prerequisite_lesson_ids),
      sortOrder,
    })),
    vocabulary: rows.vocabulary.map((row, sortOrder) => ({ ...row, sortOrder })),
    exercises: exerciseBundles,
    conversations: conversationBundles,
    steps: stepBundles,
    acceptedAnswers: rows.accepted_answers.map((row, sortOrder) => ({ ...row, sortOrder })),
  };
}

/** The rules ExerciseSchema enforced, with its messages. */
function exerciseShapeIssues(
  row: ExerciseRow,
  choices: readonly Option[],
  right: readonly Option[],
  correct: readonly string[],
  vocabularyKeys: readonly string[],
): string[] {
  const problems: string[] = [];
  const type = row.exercise_type;
  const keys = choices.map(({ key }) => key);
  const localized = [
    row.instruction_ro,
    row.instruction_hu,
    row.prompt_ro,
    row.prompt_hu,
    row.feedback_correct_ro,
    row.feedback_correct_hu,
    row.feedback_incorrect_ro,
    row.feedback_incorrect_hu,
  ];
  if (localized.some(blank)) problems.push('Bilingual text cannot be blank');
  if (vocabularyKeys.some((key) => !CONTENT_KEY.test(key))) problems.push('Invalid vocabulary IDs');

  const checkOptions = (items: readonly Option[]) => {
    if (items.length < 2) problems.push('Expected at least 2 options');
    if (items.some(({ key }) => !CONTENT_KEY.test(key))) problems.push('Invalid option IDs');
    if (items.some(({ textRo, textHu }) => blank(textRo) || blank(textHu))) {
      problems.push('Option text cannot be blank');
    }
  };

  if (CHOICE_TYPES.has(type)) {
    checkOptions(choices);
    if (!correct.length || correct.some((key) => !CONTENT_KEY.test(key))) {
      problems.push('Invalid correct choice IDs');
    }
    if (!isSubset(correct, keys)) problems.push('Invalid choice IDs');
    if (type !== 'multiple_choice' && correct.length !== 1)
      problems.push('Expected one correct choice');
    if (type === 'listening_comprehension' && !CONTENT_KEY.test(row.audio_asset_id)) {
      problems.push('Listening needs an audio asset ID');
    }
    if (type === 'vocabulary_recognition' && !vocabularyKeys.length) {
      problems.push('Vocabulary reference required');
    }
  } else if (type === 'ordering') {
    checkOptions(choices);
    if (correct.length < 2 || correct.some((key) => !CONTENT_KEY.test(key))) {
      problems.push('Invalid token order IDs');
    }
    if (correct.length !== choices.length || !isSubset(correct, keys)) {
      problems.push('Expected a complete token order');
    }
  } else if (type === 'matching') {
    checkOptions(choices);
    checkOptions(right);
    if (correct.some((key) => !CONTENT_KEY.test(key))) problems.push('Invalid pair IDs');
    const rightKeys = right.map(({ key }) => key);
    if (
      correct.length < 2 ||
      correct.length !== choices.length ||
      correct.length !== right.length ||
      !isSubset(keys, keys) ||
      !isSubset(correct, rightKeys)
    ) {
      problems.push('Expected distinct one-to-one pairs for all match items');
    }
  } else if (!row.accepted_answer_group_id) {
    problems.push('Accepted answer group required');
  }
  return problems;
}

/** The rules ConversationSchema enforced: entry point, branches, reachability and a route to completion. */
function conversationShapeIssues(
  conversation: BundleConversation,
  owned: readonly BundleStep[],
): string[] {
  const problems: string[] = [];
  if (
    LEVELS.indexOf(conversation.resolvedMinDifficulty) >
    LEVELS.indexOf(conversation.resolvedMaxDifficulty)
  ) {
    problems.push('Invalid proficiency range');
  }
  if (!owned.length) problems.push('Expected at least one step');
  const byId = new Map(owned.map((step) => [step.conversation_step_id, step]));
  if (!byId.has(conversation.initial_step_id)) problems.push('Invalid step IDs or entry point');

  const branches = (step: BundleStep): string[] => {
    switch (step.step_type) {
      case 'choice':
        return step.choices.map(({ nextStepKey }) => nextStepKey);
      case 'completion':
        return [];
      case 'typed_answer':
        return [step.next_step_id, step.incorrect_next_step_id || step.conversation_step_id];
      default:
        return [step.next_step_id];
    }
  };
  for (const step of owned) {
    const id = step.conversation_step_id;
    if (blank(step.text_ro) || blank(step.text_hu))
      problems.push(`Step ${id} text cannot be blank`);
    // A Romanian grammar note makes a bilingual hint, which needs real text in both languages.
    if (step.grammar_note_ro && (blank(step.grammar_note_ro) || blank(step.grammar_note_hu))) {
      problems.push(`Step ${id} hint cannot be blank`);
    }
    if (step.step_type !== 'choice' && step.step_type !== 'completion' && !step.next_step_id) {
      problems.push(`Step ${id} needs a next step`);
    }
    if (step.step_type === 'choice') {
      if (step.choices.length < 2) problems.push(`Step ${id} needs at least two choices`);
      if (
        step.choices.some(({ key, textRo, textHu }) => blank(key) || blank(textRo) || blank(textHu))
      ) {
        problems.push(`Step ${id} choices cannot be blank`);
      }
      if (!isUnique(step.choices.map(({ key }) => key)))
        problems.push(`Duplicate choices in ${id}`);
    }
  }
  const reverse = new Map<string, string[]>();
  for (const step of owned) {
    for (const next of branches(step)) {
      if (!next) continue;
      if (!byId.has(next)) problems.push(`Unknown branch ${next}`);
      reverse.set(next, [...(reverse.get(next) ?? []), step.conversation_step_id]);
    }
  }
  const traverse = (start: readonly string[], adjacent: (id: string) => readonly string[]) => {
    const seen = new Set<string>();
    const queue = [...start];
    // The array iterator is live, so steps pushed during the walk are visited too.
    for (const id of queue) {
      if (seen.has(id)) continue;
      seen.add(id);
      queue.push(...adjacent(id));
    }
    return seen;
  };
  const reachable = traverse([conversation.initial_step_id], (id) => {
    const step = byId.get(id);
    return step ? branches(step).filter(Boolean) : [];
  });
  const canComplete = traverse(
    owned
      .filter((step) => step.step_type === 'completion')
      .map((step) => step.conversation_step_id),
    (id) => reverse.get(id) ?? [],
  );
  for (const id of byId.keys()) {
    if (!reachable.has(id)) problems.push(`Unreachable step ${id}`);
    if (!canComplete.has(id)) problems.push(`No recovery path from ${id}`);
  }
  return problems;
}

/** Worlds, regions, companion journeys (defineCompanionJourney) and lesson placements. */
function structureIssues(
  structure: WorldStructure,
  lessons: ReadonlyMap<string, LessonRow>,
): string[] {
  const problems: string[] = [];
  const worldKeys: ReadonlySet<string> = new Set(structure.worlds.map((world) => world.key));
  const regionWorld = new Map<string, string>();
  for (const world of structure.worlds) {
    for (const region of world.regions) regionWorld.set(region.key, world.key);
  }
  for (const key of repeated(structure.worlds.map((world) => world.key)))
    problems.push(`worlds: duplicate ${key}`);
  for (const key of repeated(
    structure.worlds.flatMap((world) => world.regions.map((region) => region.key)),
  )) {
    problems.push(`regions: duplicate ${key}`);
  }

  for (const key of repeated(structure.companionJourneys.map((journey) => journey.key))) {
    problems.push(`companion journeys: duplicate ${key}`);
  }
  for (const journey of structure.companionJourneys) {
    const label = `companion journey ${journey.key}`;
    if (!worldKeys.has(journey.worldKey))
      problems.push(`${label}: unknown world ${journey.worldKey}`);
    const bound = journey.checkpoints.flatMap(({ lessonKey }) => (lessonKey ? [lessonKey] : []));
    if (
      journey.checkpoints.some(({ stage }, index) => stage !== EVOLUTION_STAGES[index]) ||
      !isUnique(journey.checkpoints.map(({ key }) => key)) ||
      !isUnique(bound)
    ) {
      problems.push(
        `${label}: Companion journeys require ordered stages, unique checkpoints and unique lesson bindings`,
      );
    }
    for (const lessonKey of bound) {
      if (!lessons.has(lessonKey)) problems.push(`${label}: binds unknown lesson ${lessonKey}`);
    }
  }

  for (const key of repeated(structure.lessonPlacements.map((placement) => placement.lessonKey))) {
    problems.push(`lesson placements: duplicate ${key}`);
  }
  for (const placement of structure.lessonPlacements) {
    const label = `lesson placement ${placement.lessonKey}`;
    if (!lessons.has(placement.lessonKey)) problems.push(`${label}: unknown lesson`);
    if (regionWorld.get(placement.regionKey) !== placement.worldKey) {
      problems.push(
        `${label}: region ${placement.regionKey} is not in world ${placement.worldKey}`,
      );
    }
  }
  return problems;
}
