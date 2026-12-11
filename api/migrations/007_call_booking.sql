-- Call booking from the contact form.
--
-- After saving an enquiry, the visitor may pick a 30-minute call slot. The
-- team confirms it by email with a Google Meet link, so this only records
-- the request. All columns are nullable: a lead without a call is normal.
--
-- call_at is UTC. The unique index is what stops two visitors taking the same
-- slot at the same moment (MySQL allows any number of NULLs in it).
--
-- Guarded, so running it twice is harmless.

SET @has := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'leads' AND COLUMN_NAME = 'call_at');
SET @sql := IF(@has = 0,
  'ALTER TABLE leads
     ADD COLUMN call_at DATETIME NULL AFTER message,
     ADD COLUMN call_tz VARCHAR(64) NULL AFTER call_at,
     ADD COLUMN call_region VARCHAR(10) NULL AFTER call_tz,
     ADD COLUMN call_requested_at TIMESTAMP NULL AFTER call_region,
     ADD COLUMN call_mail_status VARCHAR(20) NULL AFTER call_requested_at,
     ADD COLUMN call_mail_error TEXT NULL AFTER call_mail_status,
     ADD UNIQUE INDEX uniq_call_at (call_at)',
  'SELECT 1');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
