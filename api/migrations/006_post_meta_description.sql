-- The search-result description for an article, when it should differ from
-- the excerpt. The excerpt doubles as the on-page standfirst and is written
-- for readers, so it often runs past the ~160 characters Google shows.
-- Falls back to `excerpt` when blank.
--
-- Production never received 004's meta_title, so it is added here too,
-- guarded so the migration is safe on databases that already have it.

SET @has_meta_title := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'meta_title');
SET @sql := IF(@has_meta_title = 0, 'ALTER TABLE posts ADD COLUMN meta_title TEXT NULL AFTER title', 'SELECT 1');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @has_meta_desc := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'meta_description');
SET @sql := IF(@has_meta_desc = 0, 'ALTER TABLE posts ADD COLUMN meta_description TEXT NULL AFTER excerpt', 'SELECT 1');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
