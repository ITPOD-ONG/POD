-- Saved progress, second step (D-040): each saved document counts its saves, so a device that still holds an older
-- copy of the progress cannot replace what another device saved after it.
--
-- revision  1 for the first save of a document and one more with every later save. A device sends the revision its
--           copy was read at; when the account's document has moved on since, the save is refused and the device
--           reads the account's document again.
--
-- Existing rows: every document saved before this migration is at revision 1.

ALTER TABLE user_progress
  ADD COLUMN revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0);
