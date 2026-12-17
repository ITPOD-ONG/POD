-- Match the former importer exactly (owner direction 2026-12-17: everything works as before).
--
-- 1. sequence_no was never required to be unique: drop both unique keys. Exercises keep their CSV row order
--    (sort_order) so ties order as the former stable sort did.
-- 2. Lesson titles/summaries and audio delivery filenames only had to be non-empty.
-- 3. level_id was free text.
-- 4. A list cell could repeat an ID (for example vocabulary_ids "a|a"): link tables are keyed by position.

ALTER TABLE lessons DROP CONSTRAINT lessons_level_sequence_key;
ALTER TABLE exercises DROP CONSTRAINT exercises_lesson_sequence_key;

ALTER TABLE exercises ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0);
ALTER TABLE exercises ALTER COLUMN sort_order DROP DEFAULT;
DROP INDEX exercises_lesson_idx;
CREATE INDEX exercises_lesson_idx ON exercises (lesson_id, sequence_no, sort_order);

ALTER TABLE lessons
  ALTER COLUMN level_key TYPE TEXT,
  ALTER COLUMN title_ro TYPE TEXT,
  ALTER COLUMN title_hu TYPE TEXT,
  ALTER COLUMN summary_ro TYPE TEXT,
  ALTER COLUMN summary_hu TYPE TEXT,
  ADD CONSTRAINT lessons_text_not_empty
    CHECK (title_ro <> '' AND title_hu <> '' AND summary_ro <> '' AND summary_hu <> '');

ALTER TABLE audio_assets
  ALTER COLUMN delivery_filename TYPE TEXT,
  ADD CONSTRAINT audio_assets_delivery_filename_not_empty CHECK (delivery_filename <> '');

ALTER TABLE lesson_prerequisites DROP CONSTRAINT lesson_prerequisites_pkey;
ALTER TABLE lesson_prerequisites DROP CONSTRAINT lesson_prerequisites_position_key;
ALTER TABLE lesson_prerequisites ADD PRIMARY KEY (lesson_id, position);

ALTER TABLE exercise_vocabulary DROP CONSTRAINT exercise_vocabulary_pkey;
ALTER TABLE exercise_vocabulary DROP CONSTRAINT exercise_vocabulary_position_key;
ALTER TABLE exercise_vocabulary ADD PRIMARY KEY (exercise_id, position);

ALTER TABLE conversation_step_vocabulary DROP CONSTRAINT conversation_step_vocabulary_pkey;
ALTER TABLE conversation_step_vocabulary DROP CONSTRAINT conversation_step_vocabulary_position_key;
ALTER TABLE conversation_step_vocabulary ADD PRIMARY KEY (step_id, position);
