import { parse } from "csv-parse/sync";
import { z } from "zod";
import { LessonSchema, type Lesson } from "@/domain/model";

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
  audio_asset_id: z.string(),
}).passthrough();

const ExerciseRowSchema = z.object({
  exercise_id: id,
  ...base,
  lesson_id: id,
  exercise_type: z.enum(["single_choice", "typed_answer"]),
  instruction_ro: z.string().min(1), instruction_hu: z.string().min(1),
  prompt_ro: z.string().min(1), prompt_hu: z.string().min(1),
  choice_ids: z.string(), choice_texts_ro: z.string(), choice_texts_hu: z.string(),
  correct_choice_ids: z.string(), accepted_answer_group_id: z.string(),
  evaluation_rule: z.enum(["selected_ids", "exact_normalized"]),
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
  answer_text: z.string().min(1),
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

export type ImportedContent = Rows & { developmentLesson: Lesson };

export class ContentValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Content validation failed:\n${issues.join("\n")}`);
  }
}

function list(value: string): string[] {
  return value ? value.split("|").filter(Boolean) : [];
}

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
  const answerGroups = new Set(rows.accepted_answers.map((row) => row.answer_group_id));

  for (const row of rows.lessons) {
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
    if (row.audio_asset_id && !audio.has(row.audio_asset_id)) issues.push(`vocabulary ${row.vocabulary_id}: missing audio`);
  }
  for (const row of rows.exercises) {
    if (!lessons.has(row.lesson_id)) issues.push(`exercise ${row.exercise_id}: missing lesson`);
    const ids = list(row.choice_ids); const ro = list(row.choice_texts_ro); const hu = list(row.choice_texts_hu);
    if (ids.length !== ro.length || ids.length !== hu.length) issues.push(`exercise ${row.exercise_id}: choices misaligned`);
    for (const correctId of list(row.correct_choice_ids)) if (!ids.includes(correctId)) issues.push(`exercise ${row.exercise_id}: unknown correct choice`);
    if (row.exercise_type === "typed_answer" && !answerGroups.has(row.accepted_answer_group_id)) issues.push(`exercise ${row.exercise_id}: missing answer group`);
    if (row.audio_asset_id && !audio.has(row.audio_asset_id)) issues.push(`exercise ${row.exercise_id}: missing audio`);
  }
  for (const row of rows.accepted_answers) {
    const targetExists = row.target_type === "exercise" ? exercises.has(row.target_id) : steps.has(row.target_id);
    if (!targetExists) issues.push(`accepted answer ${row.accepted_answer_id}: missing target`);
  }
  const groupedAnswers = new Map<string, typeof rows.accepted_answers>();
  for (const row of rows.accepted_answers) {
    const key = `${row.answer_group_id}:${row.locale}`;
    groupedAnswers.set(key, [...(groupedAnswers.get(key) ?? []), row]);
  }
  for (const [key, group] of groupedAnswers) {
    if (group.filter((row) => row.is_primary === "true").length !== 1) issues.push(`answer group ${key}: requires one primary`);
  }

  for (const row of rows.conversations) {
    const initial = steps.get(row.initial_step_id);
    if (!initial || initial.conversation_id !== row.conversation_id) issues.push(`conversation ${row.conversation_id}: invalid initial step`);
    if (row.age_max !== "" && row.age_min > row.age_max) issues.push(`conversation ${row.conversation_id}: invalid age range`);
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
    if (row.accepted_answer_group_id && !answerGroups.has(row.accepted_answer_group_id)) issues.push(`step ${row.conversation_step_id}: missing answer group`);
    if (row.audio_asset_id && !audio.has(row.audio_asset_id)) issues.push(`step ${row.conversation_step_id}: missing audio`);
  }
  for (const conversation of rows.conversations) {
    const seen = new Set<string>(); const queue = [conversation.initial_step_id]; let completion = false;
    while (queue.length) {
      const stepId = queue.shift(); if (!stepId || seen.has(stepId)) continue; seen.add(stepId);
      const step = steps.get(stepId); if (!step) continue;
      if (step.step_type === "completion") completion = true;
      queue.push(...list(step.choice_next_step_ids), step.next_step_id, step.incorrect_next_step_id);
    }
    const owned = rows.conversation_steps.filter((step) => step.conversation_id === conversation.conversation_id);
    if (!completion) issues.push(`conversation ${conversation.conversation_id}: no reachable completion`);
    for (const step of owned) if (!seen.has(step.conversation_step_id)) issues.push(`conversation ${conversation.conversation_id}: unreachable step ${step.conversation_step_id}`);
  }

  const contentIndexes: Record<string, Set<string>> = {
    lesson: new Set(lessons.keys()), vocabulary: new Set(vocabulary.keys()), exercise: new Set(exercises.keys()),
    conversation_step: new Set(steps.keys()), ui: new Set(),
  };
  for (const row of rows.audio_recording_manifest) {
    if (row.content_type !== "ui" && !contentIndexes[row.content_type]?.has(row.content_id)) issues.push(`audio ${row.audio_asset_id}: missing content target`);
    if (row.review_status === "approved" && (row.rights_status !== "cleared" || row.pronunciation_review_status !== "passed" || row.technical_review_status !== "passed")) {
      issues.push(`audio ${row.audio_asset_id}: approved audio requires cleared rights and passed reviews`);
    }
  }

  if (issues.length) throw new ContentValidationError(issues);

  const sourceLesson = rows.lessons[0];
  if (!sourceLesson) throw new ContentValidationError(["at least one illustrative lesson is required"]);
  if (sourceLesson.is_example !== "true") {
    throw new ContentValidationError(["development lesson must be explicitly marked is_example=true"]);
  }
  const lessonExercises = rows.exercises.filter((row) => row.lesson_id === sourceLesson.lesson_id).map((row) => {
    if (row.is_example !== "true") {
      throw new ContentValidationError([`development exercise ${row.exercise_id} must be illustrative`]);
    }
    const common = {
      id: row.exercise_id, lessonId: row.lesson_id,
      instruction: { ro: row.instruction_ro, hu: row.instruction_hu },
      prompt: { ro: row.prompt_ro, hu: row.prompt_hu },
      feedbackCorrect: { ro: row.feedback_correct_ro, hu: row.feedback_correct_hu },
      feedbackIncorrect: { ro: row.feedback_incorrect_ro, hu: row.feedback_incorrect_hu },
    };
    if (row.exercise_type === "single_choice") {
      const ids = list(row.choice_ids); const ro = list(row.choice_texts_ro); const hu = list(row.choice_texts_hu);
      return { ...common, type: "single_choice" as const, options: ids.map((optionId, index) => ({ id: optionId, text: { ro: ro[index] ?? "", hu: hu[index] ?? "" } })), correctChoiceIds: list(row.correct_choice_ids) };
    }
    const accepted = rows.accepted_answers.filter((answer) => answer.answer_group_id === row.accepted_answer_group_id && answer.locale === "ro");
    return { ...common, type: "typed_answer" as const, acceptedAnswerGroupId: row.accepted_answer_group_id, acceptedAnswers: accepted.map((answer) => answer.answer_text), normalizationRule: "unicode_casefold_trim_punctuation" as const };
  });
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
  return { ...rows, developmentLesson };
}
