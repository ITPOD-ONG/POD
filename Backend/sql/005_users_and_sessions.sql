-- Accounts (D-038): learners sign in with an email address and a password, and everything they earn is kept per
-- account, so it follows them to any device.
--
-- users          one row per account. The email is stored lowercase and is unique. The password is never stored:
--                password_hash is a salted scrypt hash with its parameters ("scrypt$17$8$1$salt$hash").
-- user_sessions  one row per signed-in browser. Only the SHA-256 of the session token is stored, so a copy of this
--                table cannot be used to sign in. Deleting a user deletes their sessions.
-- user_progress  what the learner earned, one JSON document per area of the app (scope): the learning map, the
--                development lesson and the roleplay. The documents are the app's own versioned formats; the app
--                validates them again when it reads them. Deleting a user deletes their progress.

CREATE TABLE users (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT          NOT NULL CHECK (email = lower(email) AND char_length(email) BETWEEN 3 AND 254),
  password_hash TEXT          NOT NULL CHECK (password_hash LIKE 'scrypt$%'),
  name          nonblank_text NOT NULL CHECK (char_length(name) <= 80),
  -- Optional, in international form: + and 7 to 15 digits.
  phone         TEXT          CHECK (phone ~ '^\+[1-9][0-9]{6,14}$'),
  locale        locale_code   NOT NULL DEFAULT 'hu',
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
  CONSTRAINT users_email_key UNIQUE (email)
);

CREATE TABLE user_sessions (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash TEXT        NOT NULL CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT user_sessions_token_hash_key UNIQUE (token_hash)
);

-- The foreign key (sessions of a user, and the cascade), and the clean-up of expired sessions.
CREATE INDEX user_sessions_user_id_idx ON user_sessions (user_id);
CREATE INDEX user_sessions_expires_at_idx ON user_sessions (expires_at);

CREATE TABLE user_progress (
  user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  scope      TEXT        NOT NULL CHECK (scope IN ('map', 'lesson', 'roleplay')),
  state      JSONB       NOT NULL CHECK (jsonb_typeof(state) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, scope)
);

CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER user_progress_set_updated_at BEFORE UPDATE ON user_progress
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
