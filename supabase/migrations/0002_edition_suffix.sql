-- Editions can now carry a suffix for a second edition in the same month (2026.12.2).
alter table public.responses drop constraint if exists responses_version_check;
alter table public.responses add constraint responses_version_check
  check (version ~ '^[0-9]{4}\.[0-9]{2}(\.[0-9]+)?$');
