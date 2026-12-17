-- The lessons of the learning map (/map): the prototype's synthetic lessons, formerly hard-coded in
-- prototype/shared/core.js, loaded from content/map-lessons.json. Learner progress on the map is not stored (D-037).

CREATE TABLE map_lessons (
  id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  key        content_key   NOT NULL UNIQUE,
  number     INTEGER       NOT NULL CHECK (number > 0),
  kind       TEXT          NOT NULL CHECK (kind IN ('lesson', 'podium')),
  title_ro   nonblank_text NOT NULL,
  title_hu   nonblank_text NOT NULL,
  minutes    INTEGER       NOT NULL CHECK (minutes > 0),
  sort_order INTEGER       NOT NULL CHECK (sort_order >= 0),
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT map_lessons_sort_order_key UNIQUE (sort_order) DEFERRABLE INITIALLY DEFERRED
);

-- The words a lesson teaches, in order. A colour lesson shows a swatch for some of its words.
CREATE TABLE map_lesson_words (
  id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id  UUID          NOT NULL REFERENCES map_lessons (id) ON DELETE CASCADE,
  position   INTEGER       NOT NULL CHECK (position >= 0),
  ro         nonblank_text NOT NULL,
  hu         nonblank_text NOT NULL,
  swatch     TEXT          CHECK (swatch ~ '^#[0-9A-F]{6}$'),
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  -- Also the index for the foreign key: lesson_id leads.
  CONSTRAINT map_lesson_words_position_key UNIQUE (lesson_id, position) DEFERRABLE INITIALLY DEFERRED
);

CREATE TRIGGER map_lessons_set_updated_at BEFORE UPDATE ON map_lessons
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER map_lesson_words_set_updated_at BEFORE UPDATE ON map_lesson_words
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
