-- Accounts, second step (D-038): the first name and the last name are stored separately, and an account's interface
-- language may also be English (the sign-in and registration pages offer English, Romanian and Hungarian).
--
-- Existing rows: accounts created before this migration had one name. Its last word becomes the last name and
-- everything before it the first name; a name of one word is used for both, so neither column is ever blank. Their
-- language stays what it was. New accounts give both names themselves.

ALTER TABLE users
  ADD COLUMN first_name TEXT,
  ADD COLUMN last_name TEXT;

UPDATE users
SET first_name = CASE
      WHEN btrim(name) ~ '\s' THEN btrim(regexp_replace(btrim(name), '\s+\S+$', ''))
      ELSE btrim(name)
    END,
    last_name = (regexp_match(btrim(name), '(\S+)$'))[1];

ALTER TABLE users
  ALTER COLUMN first_name SET NOT NULL,
  ALTER COLUMN last_name SET NOT NULL,
  ADD CONSTRAINT users_first_name_check CHECK (btrim(first_name) <> '' AND char_length(first_name) <= 60),
  ADD CONSTRAINT users_last_name_check CHECK (btrim(last_name) <> '' AND char_length(last_name) <= 60),
  DROP COLUMN name;

-- locale_code (ro, hu) is the content's language pair; an account's interface language is its own list.
ALTER TABLE users
  ALTER COLUMN locale DROP DEFAULT,
  ALTER COLUMN locale TYPE TEXT,
  ALTER COLUMN locale SET DEFAULT 'en',
  ADD CONSTRAINT users_locale_check CHECK (locale IN ('en', 'hu', 'ro'));
