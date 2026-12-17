import type { Queryable } from '../db.ts';

export type OptionRecord = Readonly<{ key: string; textRo: string; textHu: string }>;
export type AnswerRecord = Readonly<{ groupKey: string; locale: 'ro' | 'hu'; text: string }>;

export type ExerciseRecord = Readonly<{
  key: string;
  type: string;
  instructionRo: string;
  instructionHu: string;
  promptRo: string;
  promptHu: string;
  feedbackCorrectRo: string;
  feedbackCorrectHu: string;
  feedbackIncorrectRo: string;
  feedbackIncorrectHu: string;
  difficulty: 'foundation' | 'practice' | 'challenge' | null;
  caseSensitive: boolean;
  punctuation: 'exact' | 'ignore_terminal';
  answerGroupKey: string | null;
  audioKey: string | null;
  /** Side "choice" in position order: options, tokens or left-hand items. */
  choices: readonly OptionRecord[];
  /** Side "right" in position order (matching only). */
  right: readonly OptionRecord[];
  /** Option keys of exercise_correct_options in position order. */
  correctKeys: readonly string[];
  vocabularyKeys: readonly string[];
  /** Accepted answers of the exercise in accepted_answers.csv order. */
  answers: readonly AnswerRecord[];
}>;

export type DevelopmentLessonRecord = Readonly<{
  key: string;
  contentVersion: string;
  titleRo: string;
  titleHu: string;
  summaryRo: string;
  summaryHu: string;
  /** Null when the lesson has no placement (the import refuses that, so it means unexpected data). */
  placement: Readonly<{
    worldKey: string;
    regionKey: string;
    xpReward: number;
    bridgeUnits: number;
  }> | null;
  prerequisiteKeys: readonly string[];
  /** In sequence_no order, ties in lessons.csv row order. */
  exercises: readonly ExerciseRecord[];
}>;

export type RegionRecord = Readonly<{
  key: string;
  nameRo: string;
  nameHu: string;
  unlockXp: number;
}>;
export type WorldRecord = Readonly<{
  key: string;
  nameRo: string;
  nameHu: string;
  available: boolean;
  regions: readonly RegionRecord[];
}>;

export type DevelopmentContentRecord = Readonly<{
  lesson: DevelopmentLessonRecord | null;
  worlds: readonly WorldRecord[];
}>;

const options = (side: 'choice' | 'right') => `COALESCE((
        SELECT json_agg(json_build_object('key', o.key, 'textRo', o.text_ro, 'textHu', o.text_hu)
                        ORDER BY o.position)
          FROM exercise_options o
         WHERE o.exercise_id = e.id AND o.side = '${side}'), '[]')`;

// One statement, so the lesson and the worlds come from one snapshot even while an import commits.
const DEVELOPMENT_CONTENT_SQL = `
WITH development AS (
  SELECT l.id, l.key, l.content_version, l.title_ro, l.title_hu, l.summary_ro, l.summary_hu
    FROM lessons l
   WHERE l.is_example AND EXISTS (SELECT 1 FROM exercises e WHERE e.lesson_id = l.id)
   ORDER BY l.sort_order
   LIMIT 1
)
SELECT
  (SELECT json_build_object(
      'key', d.key,
      'contentVersion', d.content_version,
      'titleRo', d.title_ro, 'titleHu', d.title_hu,
      'summaryRo', d.summary_ro, 'summaryHu', d.summary_hu,
      'placement', (
        SELECT json_build_object('worldKey', w.key, 'regionKey', r.key,
                                 'xpReward', p.xp_reward, 'bridgeUnits', p.bridge_units)
          FROM lesson_placements p
          JOIN worlds w ON w.id = p.world_id
          JOIN regions r ON r.id = p.region_id
         WHERE p.lesson_id = d.id),
      'prerequisiteKeys', COALESCE((
        SELECT json_agg(pl.key ORDER BY lp.position)
          FROM lesson_prerequisites lp
          JOIN lessons pl ON pl.id = lp.prerequisite_id
         WHERE lp.lesson_id = d.id), '[]'),
      'exercises', COALESCE((
        SELECT json_agg(json_build_object(
                 'key', e.key,
                 'type', e.exercise_type,
                 'instructionRo', e.instruction_ro, 'instructionHu', e.instruction_hu,
                 'promptRo', e.prompt_ro, 'promptHu', e.prompt_hu,
                 'feedbackCorrectRo', e.feedback_correct_ro, 'feedbackCorrectHu', e.feedback_correct_hu,
                 'feedbackIncorrectRo', e.feedback_incorrect_ro, 'feedbackIncorrectHu', e.feedback_incorrect_hu,
                 'difficulty', e.difficulty,
                 'caseSensitive', e.case_sensitive,
                 'punctuation', e.punctuation_handling,
                 'answerGroupKey', e.accepted_answer_group_key,
                 'audioKey', a.key,
                 'choices', ${options('choice')},
                 'right', ${options('right')},
                 'correctKeys', COALESCE((
                   SELECT json_agg(o.key ORDER BY c.position)
                     FROM exercise_correct_options c
                     JOIN exercise_options o ON o.id = c.option_id
                    WHERE c.exercise_id = e.id), '[]'),
                 'vocabularyKeys', COALESCE((
                   SELECT json_agg(v.key ORDER BY ev.position)
                     FROM exercise_vocabulary ev
                     JOIN vocabulary v ON v.id = ev.vocabulary_id
                    WHERE ev.exercise_id = e.id), '[]'),
                 'answers', COALESCE((
                   SELECT json_agg(json_build_object('groupKey', aa.answer_group_key,
                                                     'locale', aa.locale, 'text', aa.answer_text)
                                   ORDER BY aa.sort_order)
                     FROM accepted_answers aa
                    WHERE aa.exercise_id = e.id), '[]'))
               ORDER BY e.sequence_no, e.sort_order)
          FROM exercises e
          LEFT JOIN audio_assets a ON a.id = e.audio_asset_id
         WHERE e.lesson_id = d.id), '[]'))
     FROM development d) AS lesson,
  COALESCE((
    SELECT json_agg(json_build_object(
             'key', w.key, 'nameRo', w.name_ro, 'nameHu', w.name_hu, 'available', w.available,
             'regions', COALESCE((
               SELECT json_agg(json_build_object('key', r.key, 'nameRo', r.name_ro, 'nameHu', r.name_hu,
                                                 'unlockXp', r.unlock_xp)
                               ORDER BY r.sort_order)
                 FROM regions r
                WHERE r.world_id = w.id), '[]'))
           ORDER BY w.sort_order)
      FROM worlds w), '[]') AS worlds`;

export class LessonRepository {
  readonly #db: Queryable;

  constructor(db: Queryable) {
    this.#db = db;
  }

  /** The development lesson (the first illustrative lesson with exercises) and every world with its regions. */
  async findDevelopmentContent(client: Queryable = this.#db): Promise<DevelopmentContentRecord> {
    const result = await client.query<DevelopmentContentRecord>(DEVELOPMENT_CONTENT_SQL);
    const row = result.rows[0];
    return { lesson: row?.lesson ?? null, worlds: row?.worlds ?? [] };
  }
}
