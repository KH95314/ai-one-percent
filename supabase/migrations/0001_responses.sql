-- Anonymous answers for calibrating the percentile.
-- The browser can only insert (no read, update or delete); the calibration script reads
-- with the service-role key, which never ships to the browser.
create table if not exists public.responses (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  version text not null check (version ~ '^[0-9]{4}\.[0-9]{2}$'),
  answers text not null check (answers ~ '^[0-4]{22}$'),
  lang text not null check (lang in ('zh', 'en'))
);

create index if not exists responses_version_idx on public.responses (version);

alter table public.responses enable row level security;

revoke all on public.responses from anon, authenticated;
grant insert (version, answers, lang) on public.responses to anon;
-- The calibration script reads with the service-role key. Granted here so it does not depend on project defaults.
grant select on public.responses to service_role;

drop policy if exists "anonymous insert" on public.responses;
create policy "anonymous insert" on public.responses
  for insert to anon
  with check (true);
