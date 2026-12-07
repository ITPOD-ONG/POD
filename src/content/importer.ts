import { parse } from "csv-parse/sync";
import { z } from "zod";
import {
  DifficultySchema, ExerciseSchema, LessonSchema, WorldIdSchema, type AudioMetadata, type Exercise, type Lesson,
} from "@/domain/model";
import { ConversationSchema, type Conversation } from "@/domain/conversation";

export const templateNames = [
  "lessons",
  "vocabulary",
  "exercises",
  "accepted_answers",
  "conversations",
  "conversation_steps",
  "audio_recording_manifest",
] as const;

export type TemplateName = (typeof templateNames)[number];
export type TemplateSources = Record<TemplateName, string>;

const id = z.string().regex(/^[a-z][a-z0-9_]*$/);
const version = z.string().regex(/^\d+\.\d+\.\d+$/);
const reviewStatus = z.enum(["draft", "in_review", "approved", "rejected"]);
const boolText = z.enum(["true", "false"]);
const base = { content_version: version, review_status: reviewStatus, is_example: boolText };
const text = z.string().trim().min(1);
const policyFields = {
  case_sensitive: z.union([z.literal(""), boolText]).optional(),
  punctuation_handling: z.enum(["", "exact", "ignore_terminal"]).optional(),
};

const LessonRowSchema = z.object({
  lesson_id: id,
  ...base,
  track_id: id,
  title_ro: z.string().min(1),
  title_hu: z.string().min(1),
  summary_ro: z.string().min(1),
  summary_hu: z.string().min(1),
  prerequisite_lesson_ids: z.string(),
  rights_status: z.enum(["pending", "cleared", "restricted"]),
}).passthrough();

const VocabularyRowSchema = z.object({
  vocabulary_id: id,
  ...base,
  lesson_id: id,
  term_ro: text, term_hu: text,
  audio_asset_id: z.string(),
}).passthrough();

const ExerciseRowSchema = z.object({
  exercise_id: id,
  ...base,
  lesson_id: id,
  exercise_type: z.enum(["single_choice", "typed_answer", "multiple_choice", "translation_hu_ro", "translation_ro_hu",
    "missing_words", "ordering", "matching", "vocabulary_recognition", "listening_comprehension", "contextual_dialogue"]),
  sequence_no: z.coerce.number().int().positive(),
  instruction_ro: z.string().min(1), instruction_hu: z.string().min(1),
  prompt_ro: z.string().min(1), prompt_hu: z.string().min(1),
  choice_ids: z.string(), choice_texts_ro: z.string(), choice_texts_hu: z.string(),
  correct_choice_ids: z.string(), accepted_answer_group_id: z.string(),
  evaluation_rule: z.enum(["selected_ids", "exact_normalized", "ordered_ids", "matched_pairs"]),
  vocabulary_ids: z.string().optional(), difficulty: z.union([z.literal(""), DifficultySchema]).optional(),
  right_ids: z.string().optional(), right_texts_ro: z.string().optional(), right_texts_hu: z.string().optional(),
  ...policyFields,
  feedback_correct_ro: z.string().min(1), feedback_correct_hu: z.string().min(1),
  feedback_incorrect_ro: z.string().min(1), feedback_incorrect_hu: z.string().min(1),
  audio_asset_id: z.string(),
}).passthrough();

const AcceptedAnswerRowSchema = z.object({
  accepted_answer_id: id,
  ...base,
  target_type: z.enum(["exercise", "conversation_step"]),
  target_id: id,
  answer_group_id: id,
  locale: z.enum(["ro", "hu"]),
  answer_text: text,
  normalization_rule: z.literal("unicode_casefold_trim_punctuation"),
  is_primary: boolText,
}).passthrough();

const ConversationRowSchema = z.object({
  conversation_id: id,
  ...base,
  audience_group: z.enum(["child", "teen", "adult"]),
  age_min: z.coerce.number().int().nonnegative(),
  age_max: z.union([z.literal(""), z.coerce.number().int().nonnegative()]),
  initial_step_id: id,
  audio_required: boolText,
  title_ro: text, title_hu: text, track_id: id, activity_id: z.string(),
  rights_status: z.enum(["pending", "cleared", "restricted"]),
  world_id: z.union([z.literal(""), WorldIdSchema]).optional(), category: z.string().optional(),
  min_difficulty: z.union([z.literal(""), DifficultySchema]).optional(),
  max_difficulty: z.union([z.literal(""), DifficultySchema]).optional(),
}).passthrough();

const ConversationStepRowSchema = z.object({
  conversation_step_id: id,
  ...base,
  conversation_id: id,
  step_type: z.enum(["dialogue", "choice", "typed_answer", "explanation", "completion"]),
  text_ro: z.string().min(1), text_hu: z.string().min(1),
  choice_ids: z.string(), choice_texts_ro: z.string(), choice_texts_hu: z.string(),
  choice_next_step_ids: z.string(), next_step_id: z.string(), incorrect_next_step_id: z.string(),
  accepted_answer_group_id: z.string(), vocabulary_ids: z.string(), audio_asset_id: z.string(),
  speaker_id: id, hungarian_help: z.string(), grammar_note_ro: z.string(), grammar_note_hu: z.string(),
  answer_locale: z.enum(["", "ro", "hu"]).optional(),
  ...policyFields,
}).passthrough();

const AudioRowSchema = z.object({
  audio_asset_id: id,
  ...base,
  content_type: z.enum(["lesson", "vocabulary", "exercise", "conversation_step", "ui"]),
  content_id: id,
  locale: z.enum(["ro", "hu"]),
  delivery_filename: z.string().min(1),
  rights_status: z.enum(["pending", "cleared", "restricted"]),
  pronunciation_review_status: z.enum(["pending", "passed", "failed"]),
  technical_review_status: z.enum(["pending", "passed", "failed"]),
  release_id: z.string(),
}).passthrough();

const schemas = {
  lessons: LessonRowSchema,
  vocabulary: VocabularyRowSchema,
  exercises: ExerciseRowSchema,
  accepted_answers: AcceptedAnswerRowSchema,
  conversations: ConversationRowSchema,
  conversation_steps: ConversationStepRowSchema,
  audio_recording_manifest: AudioRowSchema,
};

type Rows = { [K in TemplateName]: z.infer<(typeof schemas)[K]>[] };

export type ImportedContent = Rows & {
  developmentLesson: Lesson;
  exercisesByLesson: Record<string, Exercise[]>;
  scenarios: Conversation[];
  playableAudio: AudioMetadata[];
};

export class ContentValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Content validation failed:\n${issues.join("\n")}`);
  }
}

function list(value: string): string[] {
  return value ? value.split("|").map((part) => part.trim()) : [];
}

function options(ids: string, ro: string, hu: string) {
  const roValues = list(ro);
  const huValues = list(hu);
  if (list(ids).length !== roValues.length || roValues.length !== huValues.length) return [];
  return list(ids).map((id, index) => ({ id, text: { ro: roValues[index] ?? "", hu: huValues[index] ?? "" } }));
}

function answerPolicy(row: { case_sensitive?: string | undefined; punctuation_handling?: string | undefined }) {
  return { caseSensitive: row.case_sensitive === "true", punctuation: row.punctuation_handling === "exact" ? "exact" as const : "ignore_terminal" as const };
}

const isTextExercise = (type: string) =>
  ["typed_answer", "translation_hu_ro", "translation_ro_hu", "missing_words"].includes(type);

function parseRows<K extends TemplateName>(name: K, source: string): Rows[K] {
  const raw = parse(source, { columns: true, skip_empty_lines: true, bom: true, trim: false }) as unknown[];
  return z.array(schemas[name]).parse(raw) as Rows[K];
}

function indexBy<T extends Record<string, unknown>>(rows: T[], key: keyof T): Map<string, T> {
  return new Map(rows.map((row) => [String(row[key]), row]));
}

function validateUnique<T extends Record<string, unknown>>(
  rows: T[], key: keyof T, label: string, issues: string[],
): void {
  const seen = new Set<string>();
  for (const row of rows) {
    const value = String(row[key]);
    if (seen.has(value)) issues.push(`${label}: duplicate ${value}`);
    seen.add(value);
  }
}

export function importContentTemplates(sources: TemplateSources): ImportedContent {
  const rows = Object.fromEntries(
    templateNames.map((name) => [name, parseRows(name, sources[name])]),
  ) as Rows;
  const issues: string[] = [];

  validateUnique(rows.lessons, "lesson_id", "lessons", issues);
  validateUnique(rows.vocabulary, "vocabulary_id", "vocabulary", issues);
  validateUnique(rows.exercises, "exercise_id", "exercises", issues);
  validateUnique(rows.accepted_answers, "accepted_answer_id", "accepted answers", issues);
  validateUnique(rows.conversations, "conversation_id", "conversations", issues);
  validateUnique(rows.conversation_steps, "conversation_step_id", "conversation steps", issues);
  validateUnique(rows.audio_recording_manifest, "audio_asset_id", "audio", issues);

  for (const [name, table] of Object.entries(rows)) {
    for (const row of table) {
      if (row.is_example === "true" && row.review_status === "approved") {
        issues.push(`${name}: illustrative row cannot be approved`);
      }
    }
  }

  const lessons = indexBy(rows.lessons, "lesson_id");
  const vocabulary = indexBy(rows.vocabulary, "vocabulary_id");
  const exercises = indexBy(rows.exercises, "exercise_id");
  const conversations = indexBy(rows.conversations, "conversation_id");
  const steps = indexBy(rows.conversation_steps, "conversation_step_id");
  const audio = indexBy(rows.audio_recording_manifest, "audio_asset_id");
  const answersFor = (type: "exercise" | "conversation_step", targetId: string, groupId: string, locale: "ro" | "hu") =>
    rows.accepted_answers.filter((row) => row.target_type === type && row.target_id === targetId &&
      row.answer_group_id === groupId && row.locale === locale);
  function checkAudio(assetId: string, type: string, targetId: string, approved: boolean) {
    if (!assetId) return;
    const item = audio.get(assetId);
    if (!item || item.content_type !== type || item.content_id !== targetId ||
      (approved && item.review_status !== "approved")) issues.push(`${targetId}: wrong or unapproved audio reference ${assetId}`);
  }

  for (const row of rows.lessons) {
    if (row.review_status === "approved" && row.rights_status !== "cleared") issues.push(`lesson ${row.lesson_id}: rights not cleared`);
    for (const prerequisite of list(row.prerequisite_lesson_ids)) {
      if (!lessons.has(prerequisite)) issues.push(`lesson ${row.lesson_id}: missing prerequisite ${prerequisite}`);
    }
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (lessonId: string): void => {
    if (visiting.has(lessonId)) { issues.push(`lesson prerequisite cycle at ${lessonId}`); return; }
    if (visited.has(lessonId)) return;
    visiting.add(lessonId);
    const row = lessons.get(lessonId);
    if (row) for (const prerequisite of list(row.prerequisite_lesson_ids)) visit(prerequisite);
    visiting.delete(lessonId); visited.add(lessonId);
  };
  for (const lessonId of lessons.keys()) visit(lessonId);

  for (const row of rows.vocabulary) {
    if (!lessons.has(row.lesson_id)) issues.push(`vocabulary ${row.vocabulary_id}: missing lesson`);
    checkAudio(row.audio_asset_id, "vocabulary", row.vocabulary_id, row.review_status === "approved");
  }
  for (const row of rows.exercises) {
    if (!lessons.has(row.lesson_id)) issues.push(`exercise ${row.exercise_id}: missing lesson`);
    const ids = list(row.choice_ids); const ro = list(row.choice_texts_ro); const hu = list(row.choice_texts_hu);
    if (ids.length !== ro.length || ids.length !== hu.length) issues.push(`exercise ${row.exercise_id}: choices misaligned`);
    const type = row.exercise_type;
    const expectedRule = isTextExercise(type) ? "exact_normalized" : type === "ordering" ? "ordered_ids"
      : type === "matching" ? "matched_pairs" : "selected_ids";
    if (row.evaluation_rule !== expectedRule) issues.push(`exercise ${row.exercise_id}: mismatched evaluation rule`);
    const answers = answersFor("exercise", row.exercise_id, row.accepted_answer_group_id, type === "translation_ro_hu" ? "hu" : "ro");
    if (isTextExercise(type) && (!answers.length || (row.review_status === "approved" &&
      answers.some((answer) => answer.review_status !== "approved")))) issues.push(`exercise ${row.exercise_id}: missing or unapproved answers`);
    for (const vocabularyId of list(row.vocabulary_ids ?? "")) if (!vocabulary.has(vocabularyId)) issues.push(`exercise ${row.exercise_id}: unknown vocabulary ${vocabularyId}`);
    checkAudio(row.audio_asset_id, "exercise", row.exercise_id, row.review_status === "approved");
  }
  for (const row of rows.accepted_answers) {
    const target = row.target_type === "exercise" ? exercises.get(row.target_id) : steps.get(row.target_id);
    if (!target || target.accepted_answer_group_id !== row.answer_group_id) {
      issues.push(`accepted answer ${row.accepted_answer_id}: wrong target or answer group`);
    }
  }
  const groupedAnswers = new Map<string, typeof rows.accepted_answers>();
  for (const row of rows.accepted_answers) {
    const key = `${row.target_type}:${row.target_id}:${row.answer_group_id}:${row.locale}`;
    groupedAnswers.set(key, [...(groupedAnswers.get(key) ?? []), row]);
  }
  for (const [key, group] of groupedAnswers) {
    if (group.filter((row) => row.is_primary === "true").length !== 1) issues.push(`answer group ${key}: requires one primary`);
  }

  for (const row of rows.conversations) {
    const initial = steps.get(row.initial_step_id);
    if (!initial || initial.conversation_id !== row.conversation_id) issues.push(`conversation ${row.conversation_id}: invalid initial step`);
    if (row.age_max !== "" && row.age_min > row.age_max) issues.push(`conversation ${row.conversation_id}: invalid age range`);
    if (row.review_status === "approved" && row.rights_status !== "cleared") issues.push(`conversation ${row.conversation_id}: rights not cleared`);
  }
  for (const row of rows.conversation_steps) {
    if (!conversations.has(row.conversation_id)) issues.push(`step ${row.conversation_step_id}: missing conversation`);
    const links = [...list(row.choice_next_step_ids), row.next_step_id, row.incorrect_next_step_id].filter(Boolean);
    for (const link of links) {
      const target = steps.get(link);
      if (!target || target.conversation_id !== row.conversation_id) issues.push(`step ${row.conversation_step_id}: invalid branch ${link}`);
    }
    const ids = list(row.choice_ids); const ro = list(row.choice_texts_ro); const hu = list(row.choice_texts_hu); const next = list(row.choice_next_step_ids);
    if (ids.length !== ro.length || ids.length !== hu.length || ids.length !== next.length) issues.push(`step ${row.conversation_step_id}: choices misaligned`);
    for (const vocabularyId of list(row.vocabulary_ids)) if (!vocabulary.has(vocabularyId)) issues.push(`step ${row.conversation_step_id}: missing vocabulary`);
    const answers = answersFor("conversation_step", row.conversation_step_id, row.accepted_answer_group_id, row.answer_locale || "ro");
    if (row.step_type === "typed_answer" && (!answers.length || (row.review_status === "approved" &&
      answers.some((answer) => answer.review_status !== "approved")))) issues.push(`step ${row.conversation_step_id}: missing or unapproved answers`);
    if (row.step_type === "completion" && links.length) issues.push(`step ${row.conversation_step_id}: completion cannot branch`);
    if (Boolean(row.grammar_note_ro.trim()) !== Boolean(row.grammar_note_hu.trim())) issues.push(`step ${row.conversation_step_id}: incomplete explanation translation`);
    checkAudio(row.audio_asset_id, "conversation_step", row.conversation_step_id, row.review_status === "approved");
  }

  const contentIndexes: Record<string, Set<string>> = {
    lesson: new Set(lessons.keys()), vocabulary: new Set(vocabulary.keys()), exercise: new Set(exercises.keys()),
    conversation_step: new Set(steps.keys()), ui: new Set(),
  };
  for (const row of rows.audio_recording_manifest) {
    if (row.content_type !== "ui" && !contentIndexes[row.content_type]?.has(row.content_id)) issues.push(`audio ${row.audio_asset_id}: missing content target`);
    if (row.review_status === "approved" && (row.rights_status !== "cleared" || !row.release_id.trim() ||
      row.pronunciation_review_status !== "passed" || row.technical_review_status !== "passed")) {
      issues.push(`audio ${row.audio_asset_id}: approved audio requires cleared rights and passed reviews`);
    }
  }

  const exercisesByLesson: Record<string, Exercise[]> = Object.create(null);
  for (const row of [...rows.exercises].sort((a, b) => a.sequence_no - b.sequence_no)) {
    const type = row.exercise_type;
    const common = {
      id: row.exercise_id, lessonId: row.lesson_id, type,
      instruction: { ro: row.instruction_ro, hu: row.instruction_hu },
      prompt: { ro: row.prompt_ro, hu: row.prompt_hu },
      feedbackCorrect: { ro: row.feedback_correct_ro, hu: row.feedback_correct_hu },
      feedbackIncorrect: { ro: row.feedback_incorrect_ro, hu: row.feedback_incorrect_hu },
      vocabularyIds: list(row.vocabulary_ids ?? ""),
      difficulty: row.difficulty || undefined,
    };
    const choices = options(row.choice_ids, row.choice_texts_ro, row.choice_texts_hu);
    const correctIds = list(row.correct_choice_ids);
    const answerLocale = type === "translation_ro_hu" ? "hu" : "ro";
    const response = isTextExercise(type) ? {
      acceptedAnswerGroupId: row.accepted_answer_group_id,
      acceptedAnswers: answersFor("exercise", row.exercise_id, row.accepted_answer_group_id, answerLocale).map((item) => item.answer_text),
      normalizationRule: "unicode_casefold_trim_punctuation",
      answerPolicy: answerPolicy(row),
    } : type === "ordering" ? { tokens: choices, correctOrder: correctIds }
      : type === "matching" ? {
        left: choices, right: options(row.right_ids ?? "", row.right_texts_ro ?? "", row.right_texts_hu ?? ""),
        pairs: choices.map(({ id }, index) => ({ leftId: id, rightId: correctIds[index] })),
      } : { options: choices, correctChoiceIds: correctIds, audioAssetId: row.audio_asset_id };
    if (type === "matching" && correctIds.length !== choices.length) issues.push(`exercise ${row.exercise_id}: mismatched pairs`);
    const parsed = ExerciseSchema.safeParse({ ...common, ...response });
    if (!parsed.success) issues.push(`exercise ${row.exercise_id}: ${parsed.error.issues.map(({ message }) => message).join(", ")}`);
    else {
      if (!Object.hasOwn(exercisesByLesson, row.lesson_id)) exercisesByLesson[row.lesson_id] = [];
      exercisesByLesson[row.lesson_id]?.push(parsed.data);
    }
  }

  const scenarios: Conversation[] = [];
  for (const row of rows.conversations) {
    const owned = rows.conversation_steps.filter((step) => step.conversation_id === row.conversation_id);
    const approved = row.review_status === "approved" && row.rights_status === "cleared"
      && owned.every((step) => step.review_status === "approved");
    if (row.review_status === "approved" && !approved) issues.push(`conversation ${row.conversation_id}: unapproved steps`);
    if (approved && row.audio_required === "true" && !owned.some((step) => step.audio_asset_id)) {
      issues.push(`conversation ${row.conversation_id}: required audio missing`);
    }
    const parsed = ConversationSchema.safeParse({
      id: row.conversation_id, version: row.content_version, title: { ro: row.title_ro, hu: row.title_hu },
      worldId: row.world_id || (row.track_id === "example_track_professions" ? "job" : "ro_zero"),
      category: row.category || row.activity_id || "general",
      audience: row.audience_group, minDifficulty: row.min_difficulty || "foundation",
      maxDifficulty: row.max_difficulty || "challenge",
      initialStepId: row.initial_step_id, audioRequired: row.audio_required === "true",
      availability: approved ? "approved" : row.is_example === "true" && owned.every((step) => step.is_example === "true")
        ? "illustrative" : "unavailable",
      steps: owned.map((step) => ({
        id: step.conversation_step_id, type: step.step_type, speakerId: step.speaker_id,
        text: { ro: step.text_ro, hu: step.text_hu }, hungarianHelp: step.hungarian_help || undefined,
        hint: step.grammar_note_ro ? { ro: step.grammar_note_ro, hu: step.grammar_note_hu } : undefined,
        audioAssetId: step.audio_asset_id || undefined,
        choices: options(step.choice_ids, step.choice_texts_ro, step.choice_texts_hu)
          .map((option, index) => ({ ...option, next: list(step.choice_next_step_ids)[index] })),
        next: step.next_step_id, retry: step.incorrect_next_step_id || step.conversation_step_id,
        answerLocale: step.answer_locale || "ro", answerPolicy: answerPolicy(step),
        acceptedAnswers: answersFor("conversation_step", step.conversation_step_id, step.accepted_answer_group_id,
          step.answer_locale || "ro").map((item) => item.answer_text),
      })),
    });
    if (parsed.success) scenarios.push(parsed.data);
    else issues.push(`conversation ${row.conversation_id}: ${parsed.error.issues.map(({ message }) => message).join(", ")}`);
  }

  const playableAudio = rows.audio_recording_manifest.filter((row) => row.review_status === "approved").map((row) => ({
    audioAssetId: row.audio_asset_id, contentId: row.content_id, contentType: row.content_type, locale: row.locale,
    deliveryFilename: row.delivery_filename, rightsStatus: row.rights_status,
    pronunciationReviewStatus: row.pronunciation_review_status, technicalReviewStatus: row.technical_review_status,
  }));
  if (issues.length) throw new ContentValidationError(issues);

  const sourceLesson = rows.lessons.find((row) => row.is_example === "true" && exercisesByLesson[row.lesson_id]?.length);
  if (!sourceLesson) throw new ContentValidationError(["at least one illustrative lesson with exercises is required"]);
  const lessonExercises = exercisesByLesson[sourceLesson.lesson_id];
  if (rows.exercises.some((row) => row.lesson_id === sourceLesson.lesson_id && (row.is_example !== "true" ||
    (isTextExercise(row.exercise_type) && answersFor("exercise", row.exercise_id, row.accepted_answer_group_id,
      row.exercise_type === "translation_ro_hu" ? "hu" : "ro").some((answer) => answer.is_example !== "true"))))) {
    throw new ContentValidationError(["development lesson and its answers must be explicitly illustrative"]);
  }
  const developmentLesson = LessonSchema.parse({
    id: sourceLesson.lesson_id,
    version: sourceLesson.content_version,
    worldId: "ro_zero",
    regionId: "ro_zero_village",
    title: { ro: sourceLesson.title_ro, hu: sourceLesson.title_hu },
    summary: { ro: sourceLesson.summary_ro, hu: sourceLesson.summary_hu },
    xpReward: 100,
    bridgeUnits: 1,
    prerequisiteLessonIds: list(sourceLesson.prerequisite_lesson_ids),
    exercises: lessonExercises,
    illustrative: true,
  });
  return { ...rows, developmentLesson, scenarios, exercisesByLesson, playableAudio };
}
