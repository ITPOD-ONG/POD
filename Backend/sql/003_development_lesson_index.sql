-- The development lesson is the first illustrative lesson in lessons.csv order (the former importer's rule).
-- GET /api/v1/development-lesson looks it up on every page load.
CREATE INDEX lessons_example_order_idx ON lessons (sort_order) WHERE is_example;
